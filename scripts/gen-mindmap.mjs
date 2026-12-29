import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rulesDir = join(root, '.ai', 'rules');
const docsDir = join(root, 'docs');
const svgFile = join(docsDir, 'mindmap.svg');
const htmlFile = join(docsDir, 'mindmap.html');

const GROUPS = [
  { name: '核心与事实', color: '#dc2626', max: 9 },
  { name: '架构与跨端', color: '#2563eb', max: 19 },
  { name: '接口与应用', color: '#0891b2', max: 29 },
  { name: '代码规范', color: '#7c3aed', max: 39 },
  { name: '流程与运维', color: '#d97706', max: 49 },
  { name: '语言专项', color: '#059669', max: 59 },
  { name: 'AI 协作', color: '#db2777', max: 99 },
];

const ASSET_GROUPS = [
  { key: 'templates', name: '模板（.ai/templates）', hint: '接入项目后按需复制或参照填写，不会自动加载', color: '#0ea5e9' },
  { key: 'agents', name: '子代理（.claude/agents）', hint: 'AI 助手自动调用的规则维护、测试验证、代码审查子代理', color: '#f97316' },
  { key: 'configs', name: '配置示例（code.*）', hint: '接入目标项目时改名或合并为真实配置，生效后删除示例', color: '#8b5cf6' },
  { key: 'tools', name: '工具与 CI（scripts 等）', hint: '本仓库自检、导图生成与 CI，不复制到目标项目', color: '#10b981' },
  { key: 'entries', name: '入口文档（CLAUDE 等）', hint: '规则索引与按需读取入口，供 AI 助手和 Cursor 使用', color: '#6366f1' },
  { key: 'license', name: '许可证与版权（LICENSE 等）', hint: '模板库自身的许可与归属声明', color: '#64748b' },
];

const STATIC_DESC = {
  'copyright.txt': '版权声明模板（年份 + 版权所有者）',
  'skill/SKILL.md': '项目 Skill 模板，复制到 .claude/skills/<name>/SKILL.md',
  'README.md': '模板说明、三步接入与配置示例清单',
  'CLAUDE.md': '规则索引与常驻规则入口',
  'AGENTS.md': 'Agent 入口，指向 CLAUDE.md',
};

const ROOT_LABEL = 'AI 通用项目开发规则模板';

const SVG = {
  root: { x: 24, w: 190, fs: 14 },
  group: { x: 250, w: 200, fs: 12 },
  nodeH: 26,
  gap: 12,
  pad: 24,
};

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function textWidth(s, fs) {
  let w = 0;
  for (const ch of s) w += ch.codePointAt(0) > 0x2e7f ? fs : fs * 0.58;
  return w;
}

function fit(s, fs, maxW) {
  if (textWidth(s, fs) <= maxW) return s;
  let out = '';
  for (const ch of s) {
    if (textWidth(out + ch + '…', fs) > maxW) break;
    out += ch;
  }
  return out + '…';
}

function parseRule(name, text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const title = (lines[0] || name).replace(/^#\s*/, '').trim();
  const points = [];
  for (const line of lines.slice(1)) {
    const match = /^(?:-\s+|\d+\.\s+)(.+)$/.exec(line);
    if (!match) continue;
    const point = match[1]
      .replace(/`/g, '')
      .replace(/\*\*/g, '')
      .replace(/\s*[（(]见[^）)]*[）)]/g, '')
      .trim();
    if (point) points.push(point);
    if (points.length >= 2) break;
  }
  return { name, title, points };
}

function parseReadme(text) {
  const dirDesc = new Map();
  const codeTable = new Map();
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    let match = /^- `([^`]+)`：(.+)$/.exec(line);
    if (match) dirDesc.set(match[1], match[2].replace(/。$/, ''));
    match = /^\|\s*`(code\.[^`]+)`\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$/.exec(line);
    if (match) codeTable.set(match[1], `${match[2]}：${match[3]}`);
  }
  return { dirDesc, codeTable };
}

async function walk(dir, prefix = '', out = []) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const entry of entries) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) await walk(join(dir, entry.name), rel, out);
    else out.push(rel);
  }
  return out;
}

function mdSummary(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const title = (lines.find((line) => line.startsWith('# ')) || '').replace(/^#\s*/, '').trim();
  const quote = (lines.find((line) => line.startsWith('>')) || '').replace(/^>\s*/, '').trim();
  const firstSentence = quote.split('。')[0];
  return [title, firstSentence].filter(Boolean).join('：');
}

function parseAgent(text) {
  const fm = /^---\n([\s\S]*?)\n---/.exec(text.replace(/\r\n/g, '\n'));
  if (!fm) return { name: '', description: '' };
  const name = (/^name:\s*(.+)$/m.exec(fm[1]) || [])[1] || '';
  const description = (/^description:\s*(.+)$/m.exec(fm[1]) || [])[1] || '';
  return { name: name.trim(), description: description.trim() };
}

function buildRuleGroups(rules) {
  const groups = new Map();
  for (const rule of rules) {
    const number = Number.parseInt(rule.name.slice(0, 2), 10);
    const def = GROUPS.find((g) => number <= g.max);
    if (!groups.has(def.name)) {
      groups.set(def.name, { kind: 'rules', name: def.name, color: def.color, numbers: [], rules: [] });
    }
    const group = groups.get(def.name);
    group.numbers.push(rule.name.slice(0, 2));
    group.rules.push({ number: rule.name.slice(0, 2), title: rule.title, points: rule.points });
  }
  return [...groups.values()].map((group) => {
    const numbers = group.numbers.sort();
    const range = numbers.length > 1 ? `${numbers[0]}-${numbers.at(-1)}` : numbers[0];
    group.label = `${group.name}（${range}）`;
    delete group.numbers;
    return group;
  });
}

async function buildAssetGroups(readme) {
  const { dirDesc, codeTable } = readme;
  const read = async (rel) => {
    try {
      return await readFile(join(root, rel), 'utf8');
    } catch {
      return '';
    }
  };
  const descOf = (rel, fallback = '') => STATIC_DESC[rel] ?? dirDesc.get(rel) ?? fallback;

  const templateFiles = await walk(join(root, '.ai', 'templates'));
  const templates = [];
  for (const rel of templateFiles) {
    let desc = STATIC_DESC[rel];
    if (!desc && rel.endsWith('.md')) {
      desc = mdSummary(await read(join('.ai', 'templates', rel)));
    }
    templates.push({ name: rel, desc: desc || '' });
  }

  const agents = [];
  try {
    const agentFiles = (await readdir(join(root, '.claude', 'agents'))).filter((n) => n.endsWith('.md')).sort();
    for (const file of agentFiles) {
      const info = parseAgent(await read(join('.claude', 'agents', file)));
      agents.push({ name: info.name || file.replace(/\.md$/, ''), desc: info.description });
    }
  } catch {
    /* 无子代理目录时忽略 */
  }

  const configs = [];
  for (const name of (await readdir(root)).filter((n) => n.startsWith('code.')).sort()) {
    configs.push({ name, desc: codeTable.get(name) || '' });
  }

  const tools = [];
  for (const name of (await readdir(join(root, 'scripts'))).sort()) {
    const rel = `scripts/${name}`;
    tools.push({ name: rel, desc: descOf(rel) });
  }
  for (const rel of ['.github/workflows/rules-check.yml', 'docs/mindmap.svg', 'docs/mindmap.html']) {
    if (existsSync(join(root, rel))) tools.push({ name: rel, desc: descOf(rel) });
  }

  const entries = [];
  for (const rel of ['README.md', 'CLAUDE.md', 'AGENTS.md', '.cursor/rules/00-core.mdc']) {
    if (existsSync(join(root, rel))) entries.push({ name: rel, desc: descOf(rel) });
  }

  const license = [];
  for (const rel of ['LICENSE', 'NOTICE', 'COPYRIGHT']) {
    if (existsSync(join(root, rel))) license.push({ name: rel, desc: descOf(rel) });
  }

  const items = { templates, agents, configs, tools, entries, license };
  return ASSET_GROUPS.map((def) => ({
    kind: 'assets',
    name: def.name,
    label: def.name,
    hint: def.hint,
    color: def.color,
    items: items[def.key],
  }));
}

function renderSvg(data) {
  const width = SVG.group.x + SVG.group.w + SVG.pad;
  const count = data.groups.length;
  const groupsHeight = count * SVG.nodeH + (count - 1) * SVG.gap;
  const height = groupsHeight + SVG.pad * 2;
  const rootCy = SVG.pad + groupsHeight / 2;
  const rootTop = rootCy - SVG.nodeH / 2;
  const rootRight = SVG.root.x + SVG.root.w;
  const rootLabel = fit(data.root, SVG.root.fs, SVG.root.w - SVG.pad);

  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="system-ui, -apple-system, 'Segoe UI', 'Microsoft YaHei', sans-serif">`,
    `<title>${esc(data.root)} 思维导图</title>`,
    `<rect width="100%" height="100%" fill="#ffffff"/>`,
  ];

  data.groups.forEach((group, index) => {
    const cy = SVG.pad + index * (SVG.nodeH + SVG.gap) + SVG.nodeH / 2;
    const top = cy - SVG.nodeH / 2;
    const midX = (rootRight + SVG.group.x) / 2;
    parts.push(
      `<path d="M ${rootRight} ${rootCy} C ${midX} ${rootCy}, ${midX} ${cy}, ${SVG.group.x} ${cy}" fill="none" stroke="${group.color}" stroke-width="1.5" stroke-opacity="0.6"/>`,
    );
    parts.push(
      `<rect x="${SVG.group.x}" y="${top}" width="${SVG.group.w}" height="${SVG.nodeH}" rx="8" fill="${group.color}"/>`,
    );
    parts.push(
      `<text x="${SVG.group.x + 12}" y="${cy}" dominant-baseline="central" font-size="${SVG.group.fs}" font-weight="600" fill="#ffffff">${esc(fit(group.label, SVG.group.fs, SVG.group.w - SVG.pad))}</text>`,
    );
  });

  parts.push(
    `<rect x="${SVG.root.x}" y="${rootTop}" width="${SVG.root.w}" height="${SVG.nodeH}" rx="8" fill="#1f2937"/>`,
  );
  parts.push(
    `<text x="${SVG.root.x + SVG.root.w / 2}" y="${rootCy}" text-anchor="middle" dominant-baseline="central" font-size="${SVG.root.fs}" font-weight="700" fill="#ffffff">${esc(rootLabel)}</text>`,
  );
  parts.push('</svg>');
  return parts.join('\n') + '\n';
}

function renderHtml(data) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  const css = `
:root { color-scheme: light; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
body { margin: 0; background: #f8fafc; color: #1e293b; font-family: system-ui, -apple-system, 'Segoe UI', 'Microsoft YaHei', sans-serif; }
main { max-width: 960px; margin: 0 auto; padding: 28px 20px 48px; }
header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 20px; }
h1 { margin: 0; font-size: 22px; }
.actions { display: flex; gap: 8px; }
.actions button { border: 1px solid #cbd5e1; background: #fff; color: #334155; border-radius: 8px; padding: 6px 12px; font-size: 13px; cursor: pointer; }
.actions button:hover { background: #f1f5f9; }
.tree { display: flex; flex-direction: column; gap: 10px; }
.group { background: #fff; border-radius: 10px; border: 1px solid #e2e8f0; border-left: 4px solid var(--group-color); overflow: hidden; }
.toggle { width: 100%; display: flex; align-items: center; gap: 8px; border: 0; background: transparent; text-align: left; cursor: pointer; font: inherit; color: inherit; }
.toggle:hover { background: #f8fafc; }
.toggle:focus-visible { outline: 2px solid var(--group-color, #2563eb); outline-offset: -2px; }
.group-toggle { padding: 11px 14px; }
.group-text { display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; text-align: left; }
.group-label { font-size: 15px; font-weight: 600; }
.group-hint { font-size: 12px; font-weight: 400; color: #64748b; }
.rule-toggle { padding: 7px 12px; font-size: 13px; }
.caret { flex: none; width: 14px; color: #64748b; font-size: 12px; }
.dot { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--group-color); opacity: 0.75; }
.label { flex: 1; min-width: 0; }
.children { border-top: 1px solid #eef2f7; }
.rules { padding: 6px 8px 8px 26px; display: flex; flex-direction: column; gap: 2px; }
.rule { margin-left: 6px; border-left: 1px dashed #cbd5e1; padding-left: 6px; }
.rule-label { display: flex; align-items: center; gap: 6px; padding: 6px 8px; font-size: 13px; }
.points { margin: 0 0 4px 34px; padding: 0 0 0 14px; list-style: disc; color: #475569; font-size: 12.5px; line-height: 1.55; }
.points li { margin: 2px 0; }
.subgroups { padding: 6px 10px 10px 14px; display: flex; flex-direction: column; gap: 6px; }
.subgroup { border-left: 2px solid var(--group-color); border-radius: 6px; }
.subgroup .group-toggle { padding: 8px 10px; }
.subgroup .group-label { font-size: 13.5px; }
.items { padding: 8px 14px 10px 26px; display: flex; flex-direction: column; gap: 6px; }
.item { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; font-size: 13px; }
.item-name { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12.5px; color: #0f172a; }
.item-desc { color: #64748b; font-size: 12.5px; }
.hint { margin: 18px 0 0; font-size: 12px; color: #64748b; }
`.trim();

  const script = `
const DATA = ${json};
const tree = document.getElementById('tree');
const carets = [];

function makeToggle(className, label, color, hint) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'toggle ' + className;
  const caret = document.createElement('span');
  caret.className = 'caret';
  caret.textContent = '▸';
  btn.append(caret);
  if (className === 'group-toggle') {
    const dot = document.createElement('span');
    dot.className = 'dot';
    btn.append(dot);
    const text = document.createElement('span');
    text.className = 'group-text';
    const name = document.createElement('span');
    name.className = 'group-label';
    name.textContent = label;
    text.append(name);
    if (hint) {
      const hintEl = document.createElement('span');
      hintEl.className = 'group-hint';
      hintEl.textContent = hint;
      text.append(hintEl);
    }
    btn.append(text);
  } else {
    const text = document.createElement('span');
    text.className = 'label';
    text.textContent = label;
    btn.append(text);
  }
  btn.setAttribute('aria-expanded', 'false');
  if (color) btn.style.setProperty('--group-color', color);
  carets.push({ btn, caret });
  return { btn, caret };
}

function bindToggle(btn, caret, panel) {
  btn.addEventListener('click', () => {
    const expanded = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', String(!expanded));
    caret.textContent = expanded ? '▸' : '▾';
    panel.hidden = expanded;
  });
}

function appendRule(panel, rule, color) {
  const row = document.createElement('div');
  row.className = 'rule';
  if (rule.points.length > 0) {
    const { btn: ruleBtn, caret: ruleCaret } = makeToggle('rule-toggle', rule.title, color);
    const points = document.createElement('ul');
    points.className = 'points';
    points.hidden = true;
    for (const point of rule.points) {
      const li = document.createElement('li');
      li.textContent = point;
      points.append(li);
    }
    bindToggle(ruleBtn, ruleCaret, points);
    row.append(ruleBtn, points);
  } else {
    const label = document.createElement('div');
    label.className = 'rule-label';
    label.textContent = rule.title;
    row.append(label);
  }
  panel.append(row);
}

for (const group of DATA.groups) {
  const section = document.createElement('section');
  section.className = 'group';
  section.style.setProperty('--group-color', group.color);

  const { btn: groupBtn, caret: groupCaret } = makeToggle('group-toggle', group.name, group.color, group.hint);
  const panel = document.createElement('div');
  panel.className = 'children ' + (group.kind === 'rules' ? 'subgroups' : 'items');
  panel.hidden = true;
  bindToggle(groupBtn, groupCaret, panel);

  if (group.kind === 'rules') {
    for (const sub of group.children) {
      const subSection = document.createElement('section');
      subSection.className = 'subgroup';
      subSection.style.setProperty('--group-color', sub.color);
      const { btn: subBtn, caret: subCaret } = makeToggle('group-toggle', sub.name, sub.color, sub.hint);
      const subPanel = document.createElement('div');
      subPanel.className = 'children rules';
      subPanel.hidden = true;
      bindToggle(subBtn, subCaret, subPanel);
      for (const rule of sub.rules) appendRule(subPanel, rule, sub.color);
      subSection.append(subBtn, subPanel);
      panel.append(subSection);
    }
  } else {
    for (const item of group.items) {
      const row = document.createElement('div');
      row.className = 'item';
      const name = document.createElement('span');
      name.className = 'item-name';
      name.textContent = item.name;
      const desc = document.createElement('span');
      desc.className = 'item-desc';
      desc.textContent = item.desc || '（暂无说明）';
      row.append(name, desc);
      panel.append(row);
    }
  }

  section.append(groupBtn, panel);
  tree.append(section);
}

const panels = [...tree.querySelectorAll('.children, .points')];

function setAll(expanded) {
  for (const panel of panels) panel.hidden = !expanded;
  for (const { btn, caret } of carets) {
    btn.setAttribute('aria-expanded', String(expanded));
    caret.textContent = expanded ? '▾' : '▸';
  }
}

document.getElementById('expand-all').addEventListener('click', () => setAll(true));
document.getElementById('collapse-all').addEventListener('click', () => setAll(false));
`.trim();

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(data.root)} 思维导图</title>
<style>
${css}
</style>
</head>
<body>
<main>
<header>
<h1>${esc(data.root)}</h1>
<div class="actions">
<button type="button" id="expand-all">全部展开</button>
<button type="button" id="collapse-all">全部收起</button>
</div>
</header>
<div id="tree" class="tree"></div>
<p class="hint">点击分组查看规则/资产条目，点击规则查看要点。</p>
</main>
<script>
${script}
</script>
</body>
</html>
`;
}

const entries = (await readdir(rulesDir, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && /^\d{2}-[a-z0-9-]+\.md$/.test(entry.name))
  .map((entry) => entry.name)
  .sort();

const rules = [];
for (const name of entries) {
  rules.push(parseRule(name, await readFile(join(rulesDir, name), 'utf8')));
}

const readmeText = await readFile(join(root, 'README.md'), 'utf8');
const readme = parseReadme(readmeText);
const ruleGroups = buildRuleGroups(rules);
const assetGroups = await buildAssetGroups(readme);
const ruleBranch = {
  kind: 'rules',
  name: '规则（.ai/rules）',
  label: '规则（.ai/rules）',
  hint: `${rules.length} 条规则，按主题分为 ${ruleGroups.length} 组，按需读取`,
  color: '#475569',
  children: ruleGroups,
};
const data = { root: ROOT_LABEL, groups: [ruleBranch, ...assetGroups] };

await mkdir(docsDir, { recursive: true });
await writeFile(svgFile, renderSvg(data), 'utf8');
await writeFile(htmlFile, renderHtml(data), 'utf8');
console.log(
  `已生成 docs/mindmap.svg 与 docs/mindmap.html：1 个规则分支（${ruleGroups.length} 组），${assetGroups.length} 个资产分组，${rules.length} 条规则`,
);
