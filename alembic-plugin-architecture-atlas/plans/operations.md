# 操作与证据路径

按每个操作单独查阅默认值、效果和断言依据。

|工具|字段|选项|实际处理函数|条件与边|证据范围|
|---|---|---|---|---|---|
|alembic_status|aspect|overview|lib/host-runtime/mcp/HostMcpServer.ts:434 buildStatus|status / R-06-status|直接 · 比较同一根在两套宿主适配下的状态字段。|
|alembic_status|aspect|knowledge|lib/host-runtime/mcp/HostMcpServer.ts:483 buildColdStartKnowledgeStatus|knowledge / R-06-knowledge|仅源码 · 未绑定该视图的专项断言。|
|alembic_status|aspect|runtime|lib/host-runtime/mcp/HostMcpServer.ts:497 buildDiagnostics|runtime / R-06-runtime|仅源码 · 参考脚本中有运行包比较，未在此运行冒烟测试。|
|alembic_init|standard|false|lib/host-runtime/mcp/HostMcpServer.ts:515 initializeWorkspace|init / R-07-initialize|间接 · 测试确认初始化成功；未枚举所有已有注册状态。|
|alembic_init|standard|true|lib/host-runtime/mcp/HostMcpServer.ts:515 initializeWorkspace|init / R-07-initialize|仅源码 · 未在用户项目创建标准工作区。|
|alembic_job|op|status|lib/host-runtime/mcp/HostMcpServer.ts:871 readJob|list / R-08-list|直接 · 查看空项目列表和缺失的单项，不改变目录树。|
|alembic_job|op|bootstrap|lib/host-runtime/mcp/HostMcpServer.ts:771 enqueueJob|completed / R-08-done|直接 · 确认作业终态和简报状态，不能推出已经新增 Recipe。|
|alembic_job|op|rescan|lib/host-runtime/mcp/HostMcpServer.ts:771 enqueueJob|completed / R-08-done|直接 · 测试检查选择转交和重扫结果的投影。|
|alembic_runtime|confirm|false|lib/host-runtime/mcp/HostMcpServer.ts:729 cleanupRuntime|clean / R-19-clean|间接 · 本地输出投影测试，未执行删除。|
|alembic_runtime|confirm|true|lib/host-runtime/mcp/HostMcpServer.ts:729 cleanupRuntime|erase / R-19-erase|仅源码 · 未运行有副作用的清理。|
|alembic_prime|输入场景|query|lib/host-runtime/mcp/handlers/agent-public-tools.ts:189 primeHandler|prime / R-09-prequery|直接 · 检索端口调用与候选身份。|
|alembic_prime|输入场景|empty|lib/host-runtime/mcp/handlers/agent-public-tools.ts:189 primeHandler|primeEmpty / R-09-empty|直接 · 仅验证空输入合同。|
|alembic_search|operation|search|lib/host-runtime/mcp/handlers/search.ts:29 search|search / R-11-engine|直接 · 检查传入引擎的条件和返回模式；测试中的检索结果由受控依赖给出。|
|alembic_search|operation|get|lib/host-runtime/mcp/handlers/search.ts:29 search|get / R-11-detail|间接 · 断言只检查源码中有详情分支，没有直接验证取回的条目内容。|
|alembic_search|operation|expand|lib/host-runtime/mcp/handlers/search.ts:29 search|expand / R-11-detail|间接 · 仅验证源码中存在展开操作，字段是否出现以命中条件和返回构造为准。|
|alembic_graph|queryKind|map|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|直接 · 地图范围检查。|
|alembic_graph|queryKind|space|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|直接 · 约束空间结果的节点类型。|
|alembic_graph|queryKind|repo|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|间接 · 共用图输出合同。|
|alembic_graph|queryKind|module|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|间接 · 共用图输出合同。|
|alembic_graph|queryKind|module-layers|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|间接 · 共用图输出合同。|
|alembic_graph|queryKind|file-flow|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|直接 · 只覆盖测试中提供的调用线索。|
|alembic_graph|queryKind|file-symbols|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|直接 · 检查符号与按名称缩小范围。|
|alembic_graph|queryKind|source-slice|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|直接 · 检查受限源码片段的返回。|
|alembic_graph|queryKind|anchor-range|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|间接 · 文件范围的共用行为。|
|alembic_graph|queryKind|path|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|间接 · 缺少锚点的提前返回。|
|alembic_graph|queryKind|impact|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|直接 · 检查事实范围的影响遍历。|
|alembic_graph|queryKind|neighborhood|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|间接 · 共用图输出合同。|
|alembic_graph|queryKind|stats|lib/host-runtime/mcp/handlers/structure.ts:202 graph|graph / R-10-build|直接 · 核对统计查询返回的种类。|
|alembic_graph|queryKind|cursor|lib/host-runtime/mcp/handlers/structure.ts:202 graph|page / R-10-page|直接 · 读取第二页。|
|alembic_graph|queryKind|cancelCursor|lib/host-runtime/mcp/handlers/structure.ts:202 graph|cancelGraph / R-10-cancelGraph|直接 · 核对取消后的状态。|
|alembic_recipe_map|请求方式|focus|lib/host-runtime/mcp/handlers/recipe-map.ts:106 recipeMap|map / R-10-mount|直接 · 区分后代汇总与实际挂载。|
|alembic_recipe_map|请求方式|cursor|lib/host-runtime/mcp/handlers/recipe-map.ts:106 recipeMap|next / R-10-next|直接 · 检查后续页的事实会话引用。|
|alembic_recipe_map|请求方式|cancelCursor|lib/host-runtime/mcp/handlers/recipe-map.ts:106 recipeMap|cancelMap / R-10-cancelMap|直接 · 查询取消后的 continuation 字段。|
|alembic_work|phase|start|lib/host-runtime/mcp/handlers/agent-public-tools.ts:418 workStartHandler|start / R-12-start|间接 · 判断任务是否应登记的策略断言，未证明外部编辑或跨进程恢复。|
|alembic_work|phase|finish|lib/host-runtime/mcp/handlers/agent-public-tools.ts:506 workFinishHandler|finish / R-12-finish|间接 · 策略测试比较不同变更文件的判断，未覆盖本操作的全部回执。|
|alembic_code_guard|operation|review|lib/host-runtime/mcp/handlers/agent-public-tools.ts:608 codeGuardHandler|review / R-12-verdict|直接 · 违规样本检查文件结论、规则 ID 与活库未变。|
|alembic_code_guard|operation|check|lib/host-runtime/mcp/handlers/agent-public-tools.ts:608 codeGuardHandler|check / R-12-inline|直接 · 此模式的规则计数有专项断言，未覆盖整仓文件。|
|alembic_plan|operation|draft|lib/recipe-pipeline/plan/plan-tool.ts:180 routePlanTool|draft / R-13-draft|直接 · 草案能返回该样本的目标维度。|
|alembic_plan|operation|confirm|lib/recipe-pipeline/plan/plan-confirm.ts:40 confirmPlan|confirm / R-13-choice|直接 · 确认使用宿主提交的选择，检查返回的阶段与结构。|
|alembic_plan|operation|get|lib/recipe-pipeline/plan/plan-tool.ts:180 routePlanTool|retired / R-13-removed|仅源码 · 枚举可见与路由成功须分开判断。|
|alembic_bootstrap|rebuild|false|lib/recipe-pipeline/generate/generate-workflow.ts:44 runHostAgentColdStartWorkflow|full / R-14-brief|间接 · 经作业转发验证简报。|
|alembic_bootstrap|rebuild|true|lib/recipe-pipeline/generate/generate-workflow.ts:44 runHostAgentColdStartWorkflow|full / R-14-clean|直接 · 验证显式重建能解除该保护；没有在真实工程执行归档。|
|alembic_submit_knowledge|提交范围|session|lib/host-runtime/mcp/handlers/tool-router.ts:181 routeSubmitKnowledgeTool|created / R-15-bound|直接 · 片段不符与会话缺失的拒绝。|
|alembic_submit_knowledge|提交范围|standalone|lib/host-runtime/mcp/handlers/tool-router.ts:181 routeSubmitKnowledgeTool|independent / R-15-ready|直接 · 同一集成样本验证就绪与持久化状态。|
|alembic_project_skill|operation|list|lib/service/skills/ProjectSkillService.ts:119 list|list / R-03-inventory|仅源码 · 没有为清单输出绑定专项测试。|
|alembic_project_skill|operation|load|lib/service/skills/ProjectSkillService.ts:159 load|load / R-03-load|直接 · 验证加载结果的来源。|
|alembic_project_skill|operation|create|lib/service/skills/ProjectSkillService.ts:196 upsert|save / R-03-write|间接 · 兼容入口的创建用例，未覆盖全部导出条件。|
|alembic_project_skill|operation|update|lib/service/skills/ProjectSkillService.ts:196 upsert|save / R-03-write|仅源码 · 未绑定 update 单独回执测试。|
|alembic_project_skill|operation|upsert|lib/service/skills/ProjectSkillService.ts:196 upsert|save / R-03-write|直接 · 验证受阻导出的冲突信息。|
|alembic_project_skill|operation|export|lib/service/skills/ProjectSkillService.ts:323 export|export / R-03-export|直接 · 测试分别检查待授权和成功创建的项目链接。|
|alembic_project_skill|operation|delete|lib/service/skills/ProjectSkillService.ts:284 delete|delete / R-03-remove|直接 · 删除用例检查返回值与目标。|
|alembic_project_skill|operation|refresh|lib/service/skills/ProjectSkillService.ts:374 refreshKnowledgeSkills|refresh / R-03-refresh|直接 · 空库与已交付技能使用不同测试样本。|
|alembic_rescan|generationStage|deepMining|lib/recipe-pipeline/generate/knowledge-rescan.ts:147 runHostAgentGenerateIncrementalWorkflow|rescan / R-17-brief|直接 · 无工作和保留认证会话 ID 可以同时出现。|
|alembic_rescan|generationStage|moduleMining|lib/recipe-pipeline/generate/knowledge-rescan.ts:147 runHostAgentGenerateIncrementalWorkflow|rescan / R-13-regate|间接 · 作业入口的参数转交检查，不能代替重扫实际效果。|
|alembic_evolve|decisions[].action|propose_evolution|lib/host-runtime/mcp/handlers/host-agent/evolve.ts:163 handleProposeEvolution|change / R-17-change|直接 · 验证建议内容与只产生提案时的新鲜度。|
|alembic_evolve|decisions[].action|confirm_deprecation|lib/host-runtime/mcp/handlers/host-agent/evolve.ts:264 handleConfirmDeprecation|deferred / R-17-deferred|直接 · 覆盖废弃计数和降级的刷新结果，计数分支另查网关响应。|
|alembic_evolve|decisions[].action|skip|lib/host-runtime/mcp/handlers/host-agent/evolve.ts:305 handleSkipDecision|keep / R-17-keep|直接 · 测试确认仍然有效时的 valid 与刷新。|
|alembic_consolidate|decisions[].action|keep|lib/host-runtime/mcp/handlers/consolidate.ts:40 consolidateHandler|independent / R-17-keepNew|仅源码 · 没有为独立保留结果绑定专项测试。|
|alembic_consolidate|decisions[].action|merge|lib/host-runtime/mcp/handlers/consolidate.ts:40 consolidateHandler|merge / R-17-merge|间接 · 只证明上游可生成复核建议，未验证两次写入成功。|
|alembic_consolidate|decisions[].action|reject|lib/host-runtime/mcp/handlers/consolidate.ts:40 consolidateHandler|reject / R-17-reject|仅源码 · 未绑定本操作完整网关回执。|
|alembic_dimension_complete|收尾情境|done|lib/host-runtime/mcp/handlers/host-agent/dimension-completion.ts:15 dimensionComplete|done / R-16-skill|直接 · 末维度完成与首次刷新。|
|alembic_dimension_complete|收尾情境|failed|lib/host-runtime/mcp/handlers/host-agent/dimension-completion.ts:15 dimensionComplete|failed / R-16-failed|直接 · 质量失败后的会话进度和重试。|
|alembic_knowledge_lifecycle|action|reactivate|lib/host-runtime/mcp/handlers/knowledge.ts:24 knowledgeLifecycle|life / R-22-life|间接 · 检查服务拒绝分支，未证明当前客户端已调用。|
