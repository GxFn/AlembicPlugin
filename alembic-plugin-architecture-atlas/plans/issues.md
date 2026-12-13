# 源码与文档问题登记

2026-12-12 核验。下面的观察与建议交给维护方。Atlas 没有对产品、安装包或共享资产做修改。

|编号|观察与可复核材料|影响和建议|
|---|---|---|
|P01|上层 AGENTS.md 第 47、48、120 行仍列 lib/runtime、#codex、#recipe-generation 等旧位置。实际为 lib/host-runtime、lib/recipe-pipeline，根 package.json imports 与两层 README 可核对。|开发者会沿旧路径找不到实现。建议同步路径和别名说明。|
|P02|上层 AGENTS.md 第 68 行列出 verify:codex-session，根 scripts 无此命令。插件 RELEASE-PLAYBOOK.md 仍描述手动 Codex App 验收。|在更新验证说明前，区分自动检查、stdio smoke、真实桌面验收。不要把命令缺失等同于已通过会话验证。|
|P03|上层说明将发行 Core 描述为从 registry 消费。scripts/prepare-codex-runtime-package.mjs 第 67、97、151 行和 release.yml 的准备步骤会把私有 Core 打入运行包。|独立包身份还要核对 Core 来源和打包字节。建议更新发行说明。|
|P04|本地 dist/.build-manifest.json 的 pluginCommit 为 d61a11a，当前产品基线为 7bcae63。两份入口散列、层级筛选与本轮名称采样见 [制品](artifacts.json) 和 [会话](observed.json)。|同版本不保证字节或工具面一致。尚未证明宿主进程绑定了哪份安装目录，也不能由提交不同推出业务逻辑一定改变。建议发布验收保存可关联的制品身份和工具清单。|
|P05|bin/host-mcp.ts 顶部仍有启动或连接 daemon 的旧注释。实际入口经 startHostMcpServer 连接 stdio，业务执行见 embedded-executor.ts。docs/legacy-register.md 的 L1 也仍指向 CodexMcpServer.ts。|建议沿真实入口更新历史描述。外部主应用的守护服务不在本插件普通请求路径中。|
|P06|mcp-tools.ts 的 PlanInput 枚举含 get，plan-tool.ts 第 190 行起明确返回旧入口已移除。|仅依据 Schema 生成调用器会碰到拒绝。建议维护方明确兼容期和调用建议。|
|P07|handlers/consolidate.ts 第 99 至 131 行，merge 先判断 updateResult.error，随后等待废弃提交并增加 merged，未单独读取第二次返回对象中的 error。|待验证风险。若网关以返回值表达第二步失败，计数可能不足以证明两条记录已更新。建议补针对第二步失败的断言。此次未执行该写入。|
|P08|AGENTS.md 所列 test:e2e 存在于 package.json，但本次受控库存没有 test/e2e 目录。|不要据脚本存在推断仓库已有可运行的端到端样本。需由维护方确认期望执行入口。|
|P09|Claude Code 的 skills/alembic/SKILL.md 第 56、59 行将项目技能位置写为 .agents/skills。ClaudeCodeHostAdapter.ts 第 61 行返回 .claude/skills，ProjectSkillDelivery.ts 第 98 行向适配器取值。|文案与执行路径不同。排查“技能已经导出但宿主找不到”时，以目标根和回执为准，建议分别维护两端路径指引。|
|P10|两端 skills/alembic/SKILL.md 第 76 行将运行状态、日志、锁和任务文件列为清理对象。HostMcpServer.ts 第 729 至 751 行的确认分支只递归删除 jobsDir。|请按真实范围描述清理命令。未执行删除，未验证外部卸载程序行为。|
|P11|mcp-tools.ts 第 1137 行允许 export 按 receiptId 导出。ProjectSkillService.ts 第 331 至 338 行只读传入的 receipt 或按名称查找。ProjectSkillDelivery.ts 另有独立查找函数，不能证明这条路由用了它。|只传 ID 可能得到 PROJECT_SKILL_RECEIPT_NOT_FOUND。建议对齐说明、调用点与输入测试。|
|P12|plan-confirm.ts 第 480 行建议转发 projectRoot 和 planSelection。knowledge-rescan.ts 第 1359 至 1363 行从顶层阶段或 moduleScope 推断阶段。plan-generation-gate.ts 第 219 行会拒绝与选择内部阶段不一致的请求。|模块重扫需要核对顶层 generationStage。建议在确认建议和真实重扫入口之间补一次参数原样转交的测试。此处是源码推断，未调用重扫。|
|P13|嵌入工具的上下文在 embedded-executor.ts 第 150、151 行保留 codex 字面标签。项目技能的宿主指引文件另从 ProjectSkillService.ts 第 1041 至 1054 行读取环境。|这些字段具有不同用途。不能仅凭一个标签追认真实宿主。建议在诊断说明中明确标记的来源和使用范围。|
|P14|lib/shared/schemas/mcp-tools.ts 的 SearchInput.superRefine（446）按 refId、id、detailRefId 检查是否提供引用。lib/host-runtime/mcp/handlers/search.ts 的 search（40–41）按 refId、detailRefId、id 选择要读取的条目。read-only-search-executor.ts 的 executeReadOnlySearch（85）把原始参数交给处理器。|若同时给两个不同的别名，校验层只确认存在性，不会拒绝两值冲突。处理器会采用自己的优先顺序。建议只传一个引用，并补充冲突别名的合同测试。本次没有实际调用。|

## 2026-12-13 推演复核

|编号|观察与可复核材料|影响和建议|
|---|---|---|
|P15|lib/host-runtime/mcp/handlers/host-agent/evolve.ts 的 handleConfirmDeprecation（282–295）对 immediately-executed 和 proposal-created 都递增 deprecated、quotaChange.freed。后者只记录 proposal-only:proposal-created。attachFreshness（341–347）汇总刷新信息。|两项计数无法单独证明生命周期变化或真实可用配额。建议按网关结果分项报告，并补废弃提案分支的断言。EvolveFreshness 的提案例针对更新动作。未执行生产写入。|
|P16|lib/recipe-pipeline/generate/dimension-completion.ts 的 markDimensionCompleteOrFailure（633–652）先调用 session.markDimensionComplete，后读实际质量报告。validateDimensionCompletionFailedQuality（1449–1477）可在此处返回拒绝。|FixFollowupPipelineAutoSyncQualityRetry 的模拟失败例中，session.isComplete 已为真。宿主还需检查失败原因与同步摘要，不能仅凭会话标记判断本次成功。未验证跨进程恢复。|
