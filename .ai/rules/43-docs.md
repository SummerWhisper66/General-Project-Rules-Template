# 43 文档

- `README.md` 必备且 ≤120 行：项目简介 / 环境要求 / 三步启动 / 常用命令 / 目录说明 / 故障排查。
- `COPYRIGHT`：项目根目录必备，填写实际年份和版权所有者；模板见 `.ai/templates/copyright.txt`；新建项目或缺少时按模板创建，版权所有者未知先询问用户、不猜测，不得写入模板作者。
- `docs/api/openapi.yaml`：接口唯一契约（见 20），改接口必须同步。
- `docs/adr/NNNN-决策标题.md`：重要技术选择记录「背景 / 选项 / 决定 / 后果」，每篇 ≤40 行。
- `docs/notes.md`：长期开发经验和排查结论，模板见 `.ai/templates/dev-notes.md`；解决非显而易见的 bug、环境或工具问题后按模板写入，一次性操作不记录；`docs/handoff.md` 只用于当前任务交接，不混入长期经验。
- `.env.example`：所有配置键 + 用途 + 安全默认值（见 14），新增配置必须同步。
- `CHANGELOG.md`：按版本记录用户可感知变更（Added/Changed/Fixed/Removed）。
- 文档与代码同 PR 更新；文档过期视为 bug。
- 禁止生成「总结式」冗余文档（如每次改动都写一份 SUMMARY.md）；说明写进 PR 描述与 ADR。
- 注释与文档用中文，标识符与提交信息用英文（见 00）。