import { readFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const rulesDir = join(root, '.ai', 'rules');
const cursorDir = join(root, '.cursor', 'rules');
const vaguePattern = /尽量|优雅(?!关闭)|合理|建议|必要时|适当|酌情/g;

function splitLines(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  if (normalized === '') return [];
  const lines = normalized.split('\n');
  if (lines.at(-1) === '') lines.pop();
  return lines;
}

async function readLines(path) {
  return splitLines(await readFile(path, 'utf8'));
}

async function checkRules() {
  const claude = await readFile(join(root, 'CLAUDE.md'), 'utf8');
  const entries = await readdir(rulesDir, { withFileTypes: true });
  const ruleFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name)
    .sort();
  const seenNumbers = new Map();

  for (const name of ruleFiles) {
    const relativePath = `.ai/rules/${name}`;
    const match = /^(\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.exec(name);
    if (!match) {
      errors.push(`${relativePath}: 文件名必须为 NN-kebab-case.md`);
      continue;
    }

    const number = match[1];
    if (seenNumbers.has(number)) {
      errors.push(`${relativePath}: 编号 ${number} 与 ${seenNumbers.get(number)} 重复`);
    } else {
      seenNumbers.set(number, relativePath);
    }

    const numberPattern = new RegExp(`(^|[^0-9])${number}([^0-9]|$)`);
    if (!numberPattern.test(claude)) {
      errors.push(`${relativePath}: 编号 ${number} 未出现在 CLAUDE.md 的规则索引中`);
    }

    const lines = await readLines(join(rulesDir, name));
    if (lines.length > 45) {
      errors.push(`${relativePath}: ${lines.length} 行，超过 45 行上限`);
    }

    if (name === '92-rules-maintenance.md') continue;

    lines.forEach((line, index) => {
      for (const found of line.matchAll(vaguePattern)) {
        errors.push(`${relativePath}:${index + 1}: 禁止模糊表述「${found[0]}」`);
      }
    });
  }

  return ruleFiles.length;
}

async function checkReadme() {
  try {
    const lines = await readLines(join(root, 'README.md'));
    if (lines.length > 120) {
      errors.push(`README.md: ${lines.length} 行，超过 120 行上限`);
    }
    return lines.length;
  } catch {
    errors.push('README.md: 文件不存在');
    return 0;
  }
}

async function checkCursorEntry() {
  let names;
  try {
    const entries = await readdir(cursorDir, { withFileTypes: true });
    names = entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
  } catch {
    errors.push('.cursor/rules: 目录不存在');
    return;
  }

  if (!names.includes('00-core.mdc')) {
    errors.push('.cursor/rules/00-core.mdc: 统一入口不存在');
  }
  for (const name of names) {
    if (name.endsWith('.mdc') && name !== '00-core.mdc') {
      errors.push(`.cursor/rules/${name}: 禁止新增逐规则适配器，规则由 00-core.mdc 按需读取`);
    }
  }
}

const ruleCount = await checkRules();
const readmeLines = await checkReadme();
await checkCursorEntry();

if (errors.length > 0) {
  console.error(`规则自检失败（${errors.length} 项）：`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`规则自检通过：${ruleCount} 条规则，README ${readmeLines} 行，Cursor 单一入口。`);
}
