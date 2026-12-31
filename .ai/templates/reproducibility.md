# 复现验证记录

> 复制本模板内容填写，不修改仓库内模板文件；首次交付，或改动运行时 / 依赖 / 外部服务 / 环境变量 / 迁移 / 启动脚本后，在全新环境按 README 从零执行并填写，并入交付说明的「如何验证」。验证环境不能是原开发机；只记录实际执行结果，未执行项写「未验证」及原因；不落项目文档，不为此另建总结文档。

## 验证环境

- 验证位置：<另一台机器 / 干净容器 / CI 全新 runner；不能是原开发机>
- 系统与架构：<OS 与 CPU 架构，如 Windows 11 x64 / Ubuntu 24.04 arm64>
- 运行时与包管理器版本：<Node / Python / pnpm / uv 等实际版本>
- 外部服务方式与版本：<docker compose / 本机安装；服务名与版本>

## 步骤与结果

| 步骤 | 命令 | 实际结果 | 退出码 |
| --- | --- | --- | --- |
| 获取 | `git clone <仓库地址>` | <结果> | <...> |
| 环境变量 | <复制 `.env.example` 为 `.env`，如 `cp .env.example .env`> | <结果> | <...> |
| 安装 | <冻结 lockfile 安装，如 `pnpm install --frozen-lockfile` / `uv sync --frozen`> | <结果> | <...> |
| 外部服务 | <如 `docker compose -f infra/docker-compose.yml up -d`，或本机等价版本启动步骤> | <结果> | <...> |
| 迁移 / 种子 | <`pnpm db:migrate` / `pnpm db:seed`；种子仅 dev/test> | <结果> | <...> |
| 检查与测试 | <如 `pnpm env:check` / `pnpm lint` / `pnpm typecheck` / `pnpm test` / `pnpm build`；Python 为启动 config 校验、`uv run ruff check .`、`uv run mypy .` 或 `pyright`、`uv run pytest`> | <结果> | <...> |

## 隐含前提清理

| 发现的全局工具 / 手动步骤 / 个人配置 | 处理 |
| --- | --- |
| <如全局 CLI、手动建库、手动改 hosts、个人 IDE 配置> | <已写入脚本或文档 / 未处理（未验证）> |

## 结论

- 结果：<通过 / 部分通过 / 不通过>
- 未验证项：<...>
- 剩余风险：<...>
