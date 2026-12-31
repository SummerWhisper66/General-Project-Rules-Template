# 配置示例转换清单

> 接入项目（非本规则模板仓库）若存在以 `code.` 开头的示例文件，按本清单转换为真实配置并验证，然后全部删除；模板仓库本身保留 `code.*` 作为样例。

## 执行步骤

1. 列出仓库中以 `code.` 开头的全部文件；遇到本清单表格外的 `code.*` 文件，列出文件名与内容摘要后询问用户，不猜测映射。
2. 读取 `.ai/rules/01-project.md`，确认技术栈、包管理器与命令后再修改。
3. 按下方对应关系逐项改名、合并或调整；已有真实配置时合并，不整文件覆盖。
4. 逐项执行「验证」列的命令确认生效；未执行或失败项标注「未验证」，不得删除对应示例文件。
5. 按 00、90 的确认门槛列出待删 `code.*` 文件清单，获批后删除；用户已明确要求删除时直接执行。
6. 对照 45 评审清单「接入项目无遗留以 `code.` 开头的示例文件」复核；按 14 补齐 `.env.example`，不提交示例中的密钥与真实数据。

## 对应关系

| 示例文件 | 目标位置 | 处理 | 验证 |
| --- | --- | --- | --- |
| `code.eslintrc.jsonc` | 项目 ESLint 配置 | 按实际 ESLint 版本调整格式与规则 | 运行项目 lint |
| `code.gitattributes` | `.gitattributes` | 改名，按项目需要调整二进制与换行规则 | `git check-attr text -- <文件>` 抽查 |
| `code.gitignore` | `.gitignore` | 合并进现有文件并保留项目产物目录，不覆盖 | `git check-ignore -v <产物路径>` 抽查 |
| `code.ini` | `.editorconfig` | 改名或合并进现有配置 | 编辑器或格式化工具按配置格式化 |
| `code.jsonc` | `package.json` 的 `scripts`、`engines`、`packageManager` | 只合并 `scripts`、`engines.node` 与 `packageManager` 片段，按 01 调整命令与版本，不整文件覆盖 | 逐个运行合并后的脚本；先合并 engines.node 再运行 env:check |
| `code.pre-commit-config.yaml` | `.pre-commit-config.yaml` | 改名，按项目需要调整 hook 版本 | 运行 `pre-commit run --all-files` |
| `code.ci.yml` | `.github/workflows/ci.yml` | 改名，按 01 调整命令，部署见 42 | CI 工作流实际通过 |
| `code.env.example` | `.env.example` | 改名并按项目替换键名、注释与安全默认值，不写真实密钥 | 复制为 `.env` 后运行 `pnpm env:check`（Python 项目改为启动 config 模块校验） |
| `code.docker-compose.yml` | `infra/docker-compose.yml` | 仅确有外部服务时使用，按 01 固定主版本与端口并删除不需要的服务 | `docker compose -f infra/docker-compose.yml config` 且服务 healthcheck 通过 |
| `code.check-env.mjs` | `scripts/check-env.mjs` | 改名，按 01 调整检查项 | 依赖 package.json 已合并 `engines.node`；`pnpm env:check` 通过，删除 `.env` 中任一键后失败退出 |

Python 项目不复制 `code.check-env.mjs`，改用 config 模块的 pydantic 启动校验（见 14、51），例如 `uv run python -m <入口>` 能启动并校验通过。
