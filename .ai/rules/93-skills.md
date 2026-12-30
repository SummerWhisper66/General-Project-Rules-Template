# 93 Skills

- Skill 只承载可重复的工作流或领域知识；一次性任务和通用规则（`.ai/rules/`）不得写成 Skill。
- 项目 Skill 存放在 `.claude/skills/<name>/SKILL.md`，每个目录一个 Skill；模板见 `.ai/templates/skill/SKILL.md`。
- 目录名与 frontmatter `name` 必须一致，使用小写 kebab-case（如 `review-api-contract`），不超过 64 个字符。
- frontmatter 必填 `name`、`description`；`description` 必须说明「做什么」与「何时触发」，并包含用户可能说出的关键词。
- 正文只写步骤、约束与验证；与 `.ai/rules/` 冲突时以规则为准，Skill 不得要求绕过 lint、类型检查、测试或安全规则。
- 不在 Skill 中复制规则正文、项目事实或凭据；需要时引用规则文件或项目文档路径。
- 主文件不得超过 500 行；详细资料放同目录 `references/`，确定性脚本放 `scripts/`，仅在步骤需要时读取或执行。
- 脚本必须跨平台可运行、输入输出明确，禁止依赖个人目录或未声明的全局工具。
- 不得写入密钥、令牌、真实用户数据；示例数据必须为虚构内容且不含可识别信息。
- 交付前运行项目规定的检查命令验证，并在 Skill 中写明验证方式；未验证时须标注「未验证」。
- 修改 Skill 的 `name` 或触发描述时，同步更新引用它的入口与文档。
- Skill 是可选加速项；无匹配 Skill 或 Skill 的「不适用」条件命中时，按 `.ai/rules/` 正常执行，禁止强行套用。
- 使用前确认 Skill 引用的路径、命令存在且与项目事实一致；缺失或冲突时停止使用该 Skill、按规则执行，并按 90 向用户报告。
- 每季度与 92 同步审查：更新失效的触发描述与引用；删除已失效 Skill 按 00 取得显式批准。
