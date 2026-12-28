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

const ROOT_LABEL = 'AI 通用项目开发规则模板';

const SVG = {
  root: { x: 24, w: 190, fs: 14 },
  group: { x: 250, w: 180, fs: 12 },
  nodeH: 26,
  gap: 14,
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

function buildData(rules) {
  const groups = new Map();
  for (const rule of rules) {
    const number = Number.parseInt(rule.name.slice(0, 2), 10);
    const def = GROUPS.find((g) => number <= g.max);
    if (!groups.has(def.name)) {
      groups.set(def.name, { name: def.name, color: def.color, numbers: [], rules: [] });
    }
    const group = groups.get(def.name);
    group.numbers.push(rule.name.slice(0, 2));
    group.rules.push({ number: rule.name.slice(0, 2), title: rule.title, points: rule.points });
  }
  return {
    root: ROOT_LABEL,
    groups: [...groups.values()].map((group) => {
      const numbers = group.numbers.sort();
      const range = numbers.length > 1 ? `${numbers[0]}-${numbers.at(-1)}` : numbers[0];
      return {
        name: group.name,
        color: group.color,
        label: `${group.name}（${range}）`,
        rules: group.rules,
      };
    }),
  };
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
.group-toggle { padding: 12px 14px; font-size: 15px; font-weight: 600; }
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
.hint { margin: 18px 0 0; font-size: 12px; color: #64748b; }
`.trim();

  const script = `
const DATA = ${json};
const tree = document.getElementById('tree');
const carets = [];

function makeToggle(className, label, color) {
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
  }
  const text = document.createElement('span');
  text.className = 'label';
  text.textContent = label;
  btn.append(text);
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

for (const group of DATA.groups) {
  const section = document.createElement('section');
  section.className = 'group';
  section.style.setProperty('--group-color', group.color);

  const { btn: groupBtn, caret: groupCaret } = makeToggle('group-toggle', group.label, group.color);
  const rulesPanel = document.createElement('div');
  rulesPanel.className = 'children rules';
  rulesPanel.hidden = true;
  bindToggle(groupBtn, groupCaret, rulesPanel);

  for (const rule of group.rules) {
    const row = document.createElement('div');
    row.className = 'rule';

    if (rule.points.length > 0) {
      const { btn: ruleBtn, caret: ruleCaret } = makeToggle('rule-toggle', rule.title, group.color);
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
    rulesPanel.append(row);
  }

  section.append(groupBtn, rulesPanel);
  tree.append(section);
}

const panels = [...tree.querySelectorAll('.children, .points')];
const toggles = [...tree.querySelectorAll('.toggle')];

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
<p class="hint">点击分组查看规则，点击规则查看要点。</p>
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

const data = buildData(rules);
await mkdir(docsDir, { recursive: true });
await writeFile(svgFile, renderSvg(data), 'utf8');
await writeFile(htmlFile, renderHtml(data), 'utf8');
console.log(`已生成 docs/mindmap.svg 与 docs/mindmap.html：${data.groups.length} 个分组，${rules.length} 条规则`);
