# 13 路径与可复现

## 禁止
- 绝对路径：`C:\...`、`/Users/...`、`/home/...`、`/tmp/...`、写死盘符或用户名。
- 硬编码 `\` 或 `/` 拼接；`../../../..` 越出仓库根；写死本机 IP、端口、域名。

## 必须
- 项目内路径以「仓库根 / 当前文件」为基准解析：
  - Node：`path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')`
  - Python：`Path(__file__).resolve().parents[n]`
- 拼接一律 `path.join/resolve`（Python `Path` / `/` 运算符）；URL 用 `URL` 对象。
- 临时目录用 `os.tmpdir()` / `tempfile`；可写数据目录由 `DATA_DIR` 指定，默认仓库内 `.data/`（gitignore）。
- 路径含空格与中文必须正常工作（脚本参数加引号）。
- 前端静态资源用相对 URL + 构建 base 配置，不写死绝对域名。
- 上传/下载文件名做安全清洗，禁止路径穿越（`..`）。

## 可复现（他人 clone 即可跑）
- 定义：同锁文件、同运行时版本、同脚本下结果一致；个人密钥、第三方账号、IDE 与系统配置不入库，也不要求他人复制。
- `.env.example` 入库（全部键 + 安全默认值 + 注释）；README 启动步骤：复制 `.env.example` 为 `.env` → 安装 → 启动外部服务 → 迁移/种子 → 验证。
- 运行时版本文件（`.nvmrc` / `.python-version`）与依赖锁定文件必须提交，与 01、CI 一致（见 41）。
- 外部服务固定主版本：默认用 `infra/docker-compose.yml` 一键启动；无 Docker 时允许本机安装等价版本，README 写明版本与启动步骤。
- 从零到可用由脚本完成（迁移 + 种子仅 dev/test，见 14）；禁止手工建库、手动改 hosts、手动建目录、手动改权限。
- 开发密钥与第三方账号的复现方式（获取或本地替代）见 14。
- 首次交付或改动运行时 / 依赖 / 外部服务 / 环境变量 / 迁移 / 启动脚本后，在全新环境按 README 执行，按 `.ai/templates/reproducibility.md` 模板记录并并入交付说明（不修改模板文件）。