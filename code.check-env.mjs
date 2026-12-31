#!/usr/bin/env node
// check-env.mjs 示例：改名为 scripts/check-env.mjs 后按 01-project.md 调整检查项。
// 用途：校验 Node 版本满足 package.json 的 engines.node，且 .env.example 与 .env 存在、键集合一致。
// 对应 package.json 的 "env:check": "node scripts/check-env.mjs"；只使用 Node 标准库。
// 仓库根由脚本位置解析（scripts/ 的上一级），不写死绝对路径。
// engines.node 支持写法（node-semver 常见语义）：
//   通配：* / x / X；
//   部分版本：22、22.1、22.1.2（22 等价 >=22.0.0 <23.0.0，22.1 等价 >=22.1.0 <22.2.0）；
//   比较符：>= > <= < =（>22 等价 >=23.0.0，<=22 等价 <23.0.0，<=22.1 等价 <22.2.0）；
//   波浪号：~22 为 >=22.0.0 <23.0.0，~22.1 为 >=22.1.0 <22.2.0，~22.1.2 为 >=22.1.2 <22.2.0；
//   插入号：^22 为 >=22.0.0 <23.0.0，^0 为 <1.0.0，^0.0 为 <0.1.0，^0.2 为 >=0.2.0 <0.3.0，^0.0.3 为 >=0.0.3 <0.0.4；
//   组合：空格为交集（>=22 <24），|| 为并集。

import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];

function parseVersion(text) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)/.exec(text.trim());
  if (!match) throw new Error(`无法解析版本号「${text}」`);
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

function parsePartial(text) {
  const trimmed = text.trim();
  if (trimmed === '' || trimmed === '*' || /^[xX]$/.test(trimmed)) {
    return { major: null, minor: null, patch: null };
  }
  const match = /^v?(\d+|[xX*])(?:\.(\d+|[xX*]))?(?:\.(\d+|[xX*]))?$/.exec(trimmed);
  if (!match) throw new Error(`无法解析版本号「${text}」`);
  const toNumber = (part) => {
    if (part === undefined || part === '*' || /^[xX]$/.test(part)) return null;
    return Number(part);
  };
  const major = toNumber(match[1]);
  if (major === null) return { major: null, minor: null, patch: null };
  const minor = toNumber(match[2]);
  const patch = minor === null ? null : toNumber(match[3]);
  return { major, minor, patch };
}

function version(major, minor, patch) {
  return { major, minor, patch };
}

function compare(a, b) {
  return a.major - b.major || a.minor - b.minor || a.patch - b.patch;
}

function expandToken(token) {
  const match = /^(>=|<=|>|<|=|\^|~)?\s*(.+)$/.exec(token);
  if (!match) throw new Error(`无法解析条件「${token}」`);
  const op = match[1] || '=';
  const { major, minor, patch } = parsePartial(match[2]);

  if (major === null) {
    // * / x / X：任意版本满足；与 < / > 组合时无版本满足
    return op === '<' || op === '>' ? [{ op: '<', version: version(0, 0, 0) }] : [];
  }

  const lower = (maj, min, pat) => ({ op: '>=', version: version(maj, min, pat) });
  const upper = (maj, min, pat) => ({ op: '<', version: version(maj, min, pat) });
  const full = version(major, minor ?? 0, patch ?? 0);

  if (op === '=') {
    if (minor === null) return [lower(major, 0, 0), upper(major + 1, 0, 0)];
    if (patch === null) return [lower(major, minor, 0), upper(major, minor + 1, 0)];
    return [{ op: '=', version: full }];
  }
  if (op === '>') {
    if (minor === null) return [lower(major + 1, 0, 0)];
    if (patch === null) return [lower(major, minor + 1, 0)];
    return [{ op: '>', version: full }];
  }
  if (op === '>=') {
    if (minor === null) return [lower(major, 0, 0)];
    if (patch === null) return [lower(major, minor, 0)];
    return [{ op: '>=', version: full }];
  }
  if (op === '<') {
    if (minor === null) return [upper(major, 0, 0)];
    if (patch === null) return [upper(major, minor, 0)];
    return [{ op: '<', version: full }];
  }
  if (op === '<=') {
    if (minor === null) return [upper(major + 1, 0, 0)];
    if (patch === null) return [upper(major, minor + 1, 0)];
    return [{ op: '<=', version: full }];
  }
  if (op === '~') {
    if (minor === null) return [lower(major, 0, 0), upper(major + 1, 0, 0)];
    return [lower(major, minor, patch ?? 0), upper(major, minor + 1, 0)];
  }
  // op === '^'
  if (major > 0) return [lower(major, minor ?? 0, patch ?? 0), upper(major + 1, 0, 0)];
  if (minor === null) return [lower(0, 0, 0), upper(1, 0, 0)];
  if (minor > 0) return [lower(0, minor, patch ?? 0), upper(0, minor + 1, 0)];
  if (patch === null) return [lower(0, 0, 0), upper(0, 1, 0)];
  return [lower(0, 0, patch), upper(0, 0, patch + 1)];
}

function matchesComparator(current, comparator) {
  const diff = compare(current, comparator.version);
  if (comparator.op === '>=') return diff >= 0;
  if (comparator.op === '>') return diff > 0;
  if (comparator.op === '<=') return diff <= 0;
  if (comparator.op === '<') return diff < 0;
  return diff === 0;
}

function satisfies(range, versionText) {
  const current = parseVersion(versionText);
  const normalized = range.replace(/(>=|<=|>|<|=|\^|~)\s+/g, '$1');
  const groups = normalized.split('||').map((group) => group.trim());
  if (groups.some((group) => group === '')) throw new Error('存在空的范围段');
  return groups.some((group) =>
    group
      .split(/\s+/)
      .flatMap((token) => expandToken(token))
      .every((comparator) => matchesComparator(current, comparator)),
  );
}

async function checkNodeVersion() {
  let pkg;
  try {
    pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
  } catch (error) {
    failures.push(`无法读取 package.json：${error.message}`);
    return;
  }
  const range = pkg.engines && pkg.engines.node;
  if (typeof range !== 'string' || range.trim() === '') {
    failures.push('package.json 缺少 engines.node，无法校验 Node 版本');
    return;
  }
  const current = process.versions.node;
  let ok;
  try {
    ok = satisfies(range, current);
  } catch (error) {
    failures.push(`engines.node「${range}」格式无法解析：${error.message}`);
    return;
  }
  if (!ok) failures.push(`Node 版本不满足 engines.node：当前 ${current}，要求 ${range}`);
}

function parseEnvKeys(text, fileLabel) {
  const keys = new Set();
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) return;
    const separator = line.indexOf('=');
    if (separator <= 0) {
      failures.push(`${fileLabel} 第 ${index + 1} 行不是 KEY=value 格式（内容已隐藏）`);
      return;
    }
    const key = line.slice(0, separator).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
      failures.push(`${fileLabel} 第 ${index + 1} 行键名不合法（内容已隐藏）`);
      return;
    }
    keys.add(key);
  });
  return keys;
}

async function checkEnvFiles() {
  const examplePath = join(root, '.env.example');
  const envPath = join(root, '.env');
  const hasExample = existsSync(examplePath);
  const hasEnv = existsSync(envPath);
  if (!hasExample) failures.push('.env.example 不存在');
  if (!hasEnv) failures.push('.env 不存在，请先复制 .env.example 为 .env');
  if (!hasExample || !hasEnv) return;

  const exampleKeys = parseEnvKeys(await readFile(examplePath, 'utf8'), '.env.example');
  const envKeys = parseEnvKeys(await readFile(envPath, 'utf8'), '.env');
  const missing = [...exampleKeys].filter((key) => !envKeys.has(key));
  const extra = [...envKeys].filter((key) => !exampleKeys.has(key));
  if (missing.length > 0) failures.push(`.env 缺少键：${missing.join(', ')}`);
  if (extra.length > 0) failures.push(`.env 多出 .env.example 未定义的键：${extra.join(', ')}`);
}

await checkNodeVersion();
await checkEnvFiles();

if (failures.length > 0) {
  console.error('环境检查失败：');
  for (const message of failures) console.error(`- ${message}`);
  process.exitCode = 1;
} else {
  console.log(`环境检查通过：Node ${process.versions.node} 满足 engines.node，.env 与 .env.example 键一致。`);
}
