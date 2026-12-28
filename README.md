# AI 开发规则模板

一套与语言、框架无关的项目规则，供 AI 助手和开发者共同遵守。规则正文只在 `.ai/rules/` 维护，入口文件只做索引和按需读取。

## 环境要求

- 复制模板到目标项目不需要额外运行时。
- 只有在本仓库运行自检时需要 Node.js 22（脚本仅使用标准库，无需安装依赖）。

## 三步接入

1. 复制 `.ai/`、`CLAUDE.md`、`AGENTS.md`、`.claude/agents/` 到目标项目根目录；使用 Cursor 时再复制 `.cursor/rules/00-core.mdc`。不要复制本仓库的 `scripts/` 与 `.github/`。
2. 填写 `.ai/rules/01-project.md` 的项目事实和 `.ai/rules/02-glossary.md` 的术语；不适用项写「不适用」，不要留空的占位符。按 `.ai/templates/copyright.txt` 创建目标项目的 `COPYRIGHT`，填入实际年份和版权所有者；不要复制模板仓库根目录的 `COPYRIGHT`。
3. 根目录下以 `code.` 开头的文件只是配置示例，不会自动生效。按目标技术栈参考下方「配置示例怎么用」改名或合并成真实配置，并创建 `.env.example`。改完并确认生效后，删除所有以 `code.` 开头的示例文件；本模板仓库保留它们。不要直接提交示例中的密钥或真实数据。

## 自检

```sh
node scripts/check-rules.mjs
```

CI 在 Ubuntu 与 Windows 上运行同一命令。检查项以脚本输出为准。

## 配置示例怎么用

下面这些以 `code.` 开头的文件只是示例。请按对应关系改名或合并，确认配置生效后删除示例文件。

| 示例文件 | 放到哪里 | 怎么处理 |
| --- | --- | --- |
| `code.eslintrc.jsonc` | 目标项目的 ESLint 配置 | 按实际 ESLint 版本调整格式 |
| `code.gitattributes` | `.gitattributes` | 换行与二进制规则 |
| `code.gitignore` | `.gitignore` | 补充目标项目产物目录 |
| `code.ini` | `.editorconfig` | 编辑器格式约定 |
| `code.jsonc` | `package.json` 的脚本片段 | 合并现有脚本，不整文件覆盖 |
| `code.pre-commit-config.yaml` | `.pre-commit-config.yaml` | 按需调整 hook 版本 |

处理完后，目标项目只保留真实配置，不应再有任何以 `code.` 开头的示例文件；本模板仓库保留这些文件作为样例。

## 目录说明

- `.ai/rules/`：唯一规则源，索引见 `CLAUDE.md`。
- `.claude/agents/`：规则维护、测试验证、代码审查子代理。
- `.ai/templates/`：功能验证记录、版权声明与 Skill 模板，不会自动加载。
- `COPYRIGHT`：本模板仓库的版权声明；目标项目应使用自己的版权所有者，模板作者不会自动成为生成项目的版权人。
- `.cursor/rules/00-core.mdc`：Cursor 唯一入口，按需读取规则。
- `scripts/check-rules.mjs`：本仓库自检脚本，不属于接入项目。
- `.github/workflows/rules-check.yml`：本仓库 CI。
- 以 `code.` 开头的文件：本模板仓库保留的配置样例；接入项目转换后删除。

## 常见问题

- **自检提示规则编号不在索引中**：在 `CLAUDE.md` 的按需索引补上编号，再运行自检。
- **自检提示超过 45 行**：拆到同主题规则文件，不要删除规则来通过检查。
- **Cursor 没有读取某条规则**：确认 `.cursor/rules/00-core.mdc` 存在，且目标项目能读取 `.ai/rules/`；不要恢复逐规则 `.mdc` 壳。
- **没有 Node.js 22**：安装后运行自检；不要在未执行检查时声称通过。

## 版权

Copyright (c) 2026 毛穆阳 | MiemieY | 羊阳
