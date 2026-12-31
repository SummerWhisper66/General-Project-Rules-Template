# 01 项目事实卡

- 项目名 / 一句话目标：<填写>
- 仓库形态：monorepo（apps/web、apps/api、packages/shared）
- 前端：<框架+版本> ｜ 后端：<语言+框架+版本> ｜ 运行时版本：<Node 22 / Python 3.12>
- 数据库 / 缓存 / 存储：<PostgreSQL 16 / Redis 7 / S3 兼容>
- 包管理器：<pnpm 9>（禁止混用）
- 仓库外前置（与 README 环境要求一致）：<运行时 / 包管理器 / Docker 等全局工具及版本>
- 主键策略：<uuid v7> ｜ 时间：UTC 存储 → 34
- 目标平台：桌面浏览器 + iOS Safari + Android Chrome（最低版本：<填写>）

## 常用命令（唯一入口，跨平台）
- 安装：`pnpm i` ｜ 开发：`pnpm dev` ｜ 构建：`pnpm build`
- 检查：`pnpm lint && pnpm typecheck` ｜ 环境校验：`pnpm env:check` ｜ 测试：`pnpm test`（Python 项目按 51 用 config 启动校验替代 env:check）
- 数据库迁移：`pnpm db:migrate` ｜ 种子（仅 dev/test）：`pnpm db:seed`

## 端口 / 边界
- web:5173 ｜ api:8080 ｜ 前缀 `/api/v1`
- RPO / RTO（容灾目标，见 44）：<填写>
- 本项目不做：<明确排除项，防止 AI 过度设计>
- 不适用 / 禁用的子代理与 Skill：<名称、原因、替代方式；无写「无」>