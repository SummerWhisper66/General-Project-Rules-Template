# AI 通用 项目开发 规则模板

一套与语言、框架无关的项目规则，供 AI 助手和开发者共同遵守。规则正文只在 `.ai/rules/` 维护，入口文件只做索引和按需读取。

![规则模板思维导图](docs/mindmap.svg)

交互版（点击分组展开规则、点击规则展开要点）：用浏览器打开 [docs/mindmap.html](docs/mindmap.html)。

## 环境要求

- 复制模板到目标项目不需要额外运行时。
- 只有在本仓库运行自检时需要 Node.js 22 及以上（从 nodejs.org 或系统包管理器安装；脚本仅使用标准库，无需安装依赖）。

## 三步接入

1. 复制 `.ai/`、`CLAUDE.md`、`AGENTS.md`、`.claude/agents/` 到目标项目根目录；使用 Cursor 时再复制 `.cursor/rules/00-core.mdc`。不要复制本仓库的 `scripts/`、`docs/` 与自检用的 `.github/workflows/rules-check.yml`；`code.ci.yml` 是示例文件，按步骤 3 与下方配置示例表放到目标项目的 `.github/workflows/ci.yml`。
2. 填写 `.ai/rules/01-project.md` 的项目事实和 `.ai/rules/02-glossary.md` 的术语；不适用项写「不适用」，不要留空的占位符。按 `.ai/templates/copyright.txt` 创建目标项目的 `COPYRIGHT`，填入实际年份和版权所有者；不要复制模板仓库根目录的 `COPYRIGHT`。
3. 根目录下以 `code.` 开头的文件只是配置示例，不会自动生效。按目标技术栈参考下方「配置示例怎么用」改名或合并成真实配置，并创建 `.env.example`。改完并确认生效后，删除所有以 `code.` 开头的示例文件；本模板仓库保留它们。AI 助手发现 `code.*` 时会按 `.ai/templates/config-examples.md` 的清单主动转换并在验证后删除。不要直接提交示例中的密钥或真实数据。

## 自检

```sh
node scripts/check-rules.mjs
```

CI 在 Ubuntu 与 Windows 上运行同一命令。检查项以脚本输出为准。

## 规则与执行方式

- 结构检查项（规则文件命名、编号索引、行数、模糊词、引用与示例覆盖等）以 `scripts/check-rules.mjs` 为准，CI 阻断。
- 其余业务规则（类型、测试、安全、契约等）在接入目标项目后由其 lint / typecheck / CI 与 45 评审执行。

## 配置示例怎么用

下面这些以 `code.` 开头的文件只是示例。请按对应关系改名或合并，确认配置生效后删除示例文件。

| 示例文件 | 放到哪里 | 怎么处理 |
| --- | --- | --- |
| `code.eslintrc.jsonc` | 目标项目的 ESLint 配置 | 按实际 ESLint 版本调整格式 |
| `code.gitattributes` | `.gitattributes` | 换行与二进制规则 |
| `code.gitignore` | `.gitignore` | 补充目标项目产物目录 |
| `code.ini` | `.editorconfig` | 编辑器格式约定 |
| `code.jsonc` | `package.json` 的 scripts、engines、packageManager 片段 | 合并现有片段，不整文件覆盖；engines 与 01 运行时版本一致 |
| `code.pre-commit-config.yaml` | `.pre-commit-config.yaml` | 按需调整 hook 版本 |
| `code.ci.yml` | `.github/workflows/ci.yml` | 质量门禁（install/lint/typecheck/test/build）；按 01-project.md 调整命令，部署见规则 42 |
| `code.env.example` | `.env.example` | 改名并按项目替换键名、注释与安全默认值，不写真实密钥 |
| `code.docker-compose.yml` | `infra/docker-compose.yml` | 仅确有外部服务时使用；按 01 固定主版本与端口并删除不需要的服务 |
| `code.check-env.mjs` | `scripts/check-env.mjs` | 改名并按 01 调整检查项；对应 `code.jsonc` 的 `env:check` |

处理完后，目标项目只保留真实配置，不应再有任何以 `code.` 开头的示例文件；本模板仓库保留这些文件作为样例。

## 目录说明

- `.ai/rules/`：唯一规则源，索引见 `CLAUDE.md`。
- `.claude/agents/`：规则维护、测试验证、代码审查子代理。
- `.ai/templates/`：功能验证记录、复现验证记录、开发笔记、版权声明、配置示例转换清单与 Skill 模板，不会自动加载。
- `COPYRIGHT`：本模板仓库的版权声明；目标项目应使用自己的版权所有者，模板作者不会自动成为生成项目的版权人。
- `LICENSE`：本模板仓库许可证（Apache-2.0 + Commons Clause + 附加条件）。
- `NOTICE`：许可证声明和版权归属说明。
- `.cursor/rules/00-core.mdc`：Cursor 唯一入口，按需读取规则。
- `scripts/check-rules.mjs`：本仓库自检脚本，不属于接入项目。
- `scripts/gen-mindmap.mjs`：思维导图生成脚本，仓库内容变更后运行 `node scripts/gen-mindmap.mjs` 更新，不属于接入项目。
- `docs/mindmap.svg`：整仓库思维导图静态版（顶层 7 个分支：规则 + 6 类资产），由 `scripts/gen-mindmap.mjs` 生成。
- `docs/mindmap.html`：规则模板思维导图交互版（点击展开规则与要点），同样由 `scripts/gen-mindmap.mjs` 生成。
- `.github/workflows/rules-check.yml`：本仓库 CI。
- 以 `code.` 开头的文件：本模板仓库保留的配置样例；接入项目转换后删除。

## 常见问题

- **Cursor 没有读取某条规则**：确认 `.cursor/rules/00-core.mdc` 存在，且目标项目能读取 `.ai/rules/`；不要恢复逐规则 `.mdc` 壳。
- **没有 Node.js 或版本低于 22**：安装 Node.js 22 及以上后运行自检；不要在未执行检查时声称通过。
- **想给某个子代理指定模型**：编辑 `.claude/agents/<name>.md`，在 frontmatter 的 `tools:` 后加一行 `model: opus`（可选 `sonnet` / `opus` / `haiku` / `fable` / `inherit` 或完整模型 ID，如 `claude-opus-5-6`）。不写或填 `inherit` 跟随主会话；字段名必须为 `model`，写错会被静默忽略。全局设置可用 `.claude/settings.json` 的 `env.CLAUDE_CODE_SUBAGENT_MODEL`，但会被 frontmatter 中的 `model` 覆盖。
- **把 `code.*` 复制进了目标项目却忘记改名**：规则 90 要求 AI 助手发现后按 `.ai/templates/config-examples.md` 的清单主动转换或合并为真实配置，验证后删除全部 `code.*`；交付前按规则 45 复核无遗留。
- **目标项目没有版权信息**：规则 43 要求 AI 助手在 `COPYRIGHT` 缺失时按 `.ai/templates/copyright.txt` 用实际年份和版权所有者创建，所有者未知时先询问用户，不写入模板作者；不要复制本模板仓库的 `COPYRIGHT`。
- **子代理在当前工具中不可用或不适用**：当前工具不支持子代理（如 Cursor）、项目未复制 `.claude/agents/`、`01-project.md` 声明不适用或子代理执行失败时，按 90 由主代理按同一检查项自检，并在交付输出明示「降级：<子代理> 未执行，原因…」与未验证项；主代理也无法完成时停下询问用户。
- **Agent/Skill 定义已过时或与规则冲突**：以 `.ai/rules/` 与 `01-project.md` 为准并向用户报告；同一 PR 更新定义，不能立即更新时按 46 登记 `docs/tech-debt.md` 并按 43 写入 `docs/notes.md`；无匹配 Skill 时按规则正常执行，不强行套用。
- **他人 clone 后缺环境或密钥**：仓库只入库 `.env.example`、运行时版本、lockfile 与外部服务定义；开发密钥/第三方账号按 13、14 在 README 写明获取方式或本地替代；首次交付或改动运行环境后在全新环境按 README 执行，按 `.ai/templates/reproducibility.md` 模板记录并入交付说明。

## 许可证

本仓库采用 Apache License 2.0 + Commons Clause License Condition v1.0 + 附加条件，属于 source-available，不是 OSI 认证的开源协议。完整条款见 `LICENSE`，声明见 `NOTICE`。

- 允许：免费使用、修改、分发模板；在闭源和商业项目中使用；用模板开发的项目可自行选择许可证和收费。
- 禁止：出售模板本身或修改版；以模板本身或修改版为主要交付物提供收费咨询、培训或支持。
- 要求：保留原版权声明、`LICENSE`、Commons Clause 声明和 `NOTICE`；不得删除或篡改，不得声称模板为自己原创。
- 生成项目不属于本许可约束对象；只有再分发模板文件本身时适用本许可。复制 `.ai/` 等模板文件到目标项目时，需保留其许可证和 `NOTICE` 声明，这不影响项目自身代码的版权和许可证选择。

## 版权

Copyright (c) 2026 毛穆阳 | MiemieY | 羊阳
