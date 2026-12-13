# 逐图审阅台账

共 277 条专题关系，92 条直接断言，18 条间接证据，167 条仅源码。关联断言的关系共 110 条。

编号可用于站内检索。文件图使用同一 AST 索引。交接边只证明图注明的那类关系。直接、间接及未覆盖的范围须结合下方测试与各边说明阅读。

|路由|问题|默认 / 总关系|指纹前缀|相关测试文件|
|---|---|---|---|---|
|`#/flow/01`|检索一条超时规范，谁负责哪一步？|6 / 6|eefc99275d81|5|
|`#/files/01`|产品与五仓边界 · 文件依赖|7 / 71|7ca6d5c17b99|5|
|`#/flow/02`|两个宿主怎样找到同一个 MCP 入口？|9 / 9|a64958358b33|3|
|`#/files/02`|双宿主启动 · 文件依赖|12 / 58|1087dc744830|3|
|`#/flow/03`|插件技能和项目技能各从哪里来？|14 / 14|45ea00200840|4|
|`#/files/03`|插件资产与技能 · 文件依赖|8 / 75|fa4af220fffb|4|
|`#/flow/04`|清单和环境声明冲突时，哪一个决定项目技能目录？|9 / 9|278f608aca6d|2|
|`#/files/04`|宿主适配器 · 文件依赖|20 / 50|aad4a82d990c|2|
|`#/flow/05`|宿主发出列表请求和工具调用时，服务器分别返回什么？|11 / 11|16467bfb30c3|3|
|`#/files/05`|MCP 启动与通信 · 文件依赖|8 / 41|8e68f05490eb|3|
|`#/flow/06`|目录中只有一个 status，实际由谁响应？|11 / 11|4ba84a2592e1|4|
|`#/files/06`|工具发现与调用 · 文件依赖|24 / 106|8c6a35545229|4|
|`#/flow/07`|同一连接先查甲、再查乙，省略根目录会回到哪里？|12 / 12|57c6523b6cb1|4|
|`#/files/07`|请求项目与隔离 · 文件依赖|9 / 53|17ac16df3067|4|
|`#/flow/08`|作业在哪一步开始留痕，何时进入终态？|11 / 11|41d6478aa456|5|
|`#/files/08`|运行时与本地任务 · 文件依赖|9 / 67|3827632b192b|5|
|`#/flow/09`|同名服务在读写请求中从哪里来？|20 / 20|4fff9b650605|6|
|`#/files/09`|Core 接入与服务 · 文件依赖|13 / 101|14a121abae89|6|
|`#/flow/10`|怎样从一个文件找到调用线索和相关规范？|18 / 18|516739518339|4|
|`#/files/10`|项目结构与知识地图 · 文件依赖|19 / 68|12f7bf4b6674|4|
|`#/flow/11`|一次 Search 请求如何抵达 Core 并返回？|18 / 18|a0c618e27dde|9|
|`#/files/11`|Prime、Search 与 Graph · 文件依赖|19 / 106|f6e9e38179d4|6|
|`#/flow/12`|谁决定要不要查，谁判断是否通过？|16 / 16|bb1e348ea01b|3|
|`#/files/12`|Guard 与规范消费 · 文件依赖|14 / 48|67c1dc88978c|3|
|`#/flow/13`|从计划草案到生成，谁决定下一步？|12 / 12|fe26e2d77730|4|
|`#/files/13`|Plan 与 Bootstrap · 文件依赖|13 / 109|8a0f0f14bb56|4|
|`#/flow/14`|拿到简报后，谁还要读源码？|12 / 12|683cf0ca79f2|5|
|`#/files/14`|Recipe 生成与甄选 · 文件依赖|17 / 76|6b78172b4809|5|
|`#/flow/15`|提交两条约定，怎样确认实际新增了几条？|13 / 13|737585b31fc6|3|
|`#/files/15`|提交与候选写入 · 文件依赖|12 / 53|68b12fb1ef01|3|
|`#/flow/16`|一次维度收尾失败后，哪些动作可能已发生？|13 / 13|61748261c988|4|
|`#/files/16`|维度收尾与校验 · 文件依赖|6 / 37|96e64a05445e|4|
|`#/flow/17`|重构后该更新旧规则，还是合并新候选？|16 / 16|666f88a157d6|5|
|`#/files/17`|重扫、演化与合并 · 文件依赖|14 / 108|cdb83e23f2d5|5|
|`#/flow/18`|调用中断了，哪些操作可以再试？|8 / 8|b7852a88eab5|5|
|`#/files/18`|取消、超时与恢复 · 文件依赖|9 / 69|3abafbfdb679|5|
|`#/flow/19`|工具失败时，回执中的错误从哪里来？|10 / 10|b0e5fe617329|6|
|`#/files/19`|权限、隐私与错误 · 文件依赖|14 / 89|4f91076495b7|6|
|`#/flow/20`|CI 通过后，为什么用户仍可能拿不到新版本？|9 / 9|8a30afa0c66d|2|
|`#/files/20`|构建与分发 · 文件依赖|7 / 36|1063e634de70|2|
|`#/flow/21`|缓存命中、离线与首次安装分别走哪条路？|11 / 11|1cd352eade3e|2|
|`#/files/21`|独立包与缓存 · 文件依赖|11 / 22|e742f01f0191|2|
|`#/flow/22`|同为 0.3.0，为什么工具清单相差一项？|9 / 9|b2ec36dba2bb|2|
|`#/files/22`|版本与工具漂移 · 文件依赖|7 / 41|03aa2f8378af|2|
|`#/flow/23`|哪些检查实际经过了 MCP 连接？|9 / 9|fbf888c0b33a|4|
|`#/files/23`|验收与证据 · 文件依赖|7 / 22|5f770413751a|4|
|`#/journey/A`|第一次建立项目知识|12 / 12|15e7f526ea53|14|
|`#/journey/B`|日常编码|15 / 15|1ee2408616bb|18|
|`#/journey/C`|重构后的知识维护|10 / 10|5748f60fe455|11|

## 工具与断言

|合同|实际处理器|抽查范围|断言位置|
|---|---|---|---|
|alembic_status|HostMcpServer:buildStatus,HostMcpServer:buildDiagnostics,HostMcpServer:buildColdStartKnowledgeStatus|直接|test/unit/ClaudeCodeHostRuntime.test.ts:208|
|alembic_init|HostMcpServer:initializeWorkspace|直接|test/unit/FixFollowupHostJobSuccess.test.ts:72|
|alembic_job|HostMcpServer:enqueueJob,HostMcpServer:readJob|直接|test/unit/FixFollowupHostJobSuccess.test.ts:101|
|alembic_runtime|HostMcpServer:cleanupRuntime|间接 · 仅校验投影，未证明删除|test/unit/McpCodexLocalToolsCleanOutputContract.test.ts:69|
|alembic_prime|agent-public-tools:primeHandler|直接|test/unit/AgentPublicToolsContract.test.ts:162|
|alembic_search|search:search|直接|test/unit/ReadOnlySearchFingerprint.test.ts:91|
|alembic_graph|structure:graph|直接|test/unit/ProjectGraphTool.test.ts:203|
|alembic_recipe_map|recipe-map:recipeMap|直接|test/unit/RecipeMapTool.test.ts:107|
|alembic_work|agent-public-tools:workStartHandler,agent-public-tools:workFinishHandler|间接 · 只覆盖任务策略|test/unit/TaskLifecyclePolicy.test.ts:41|
|alembic_code_guard|agent-public-tools:codeGuardHandler|直接|test/unit/ReadOnlyCodeGuardFingerprint.test.ts:41|
|alembic_plan|plan-tool:routePlanTool|直接|test/unit/PlanConfirmStatelessSelection.test.ts:94|
|alembic_bootstrap|generate-workflow:runHostAgentColdStartWorkflow|直接 · 经 job 转发|test/unit/FixFollowupHostJobSuccess.test.ts:106|
|alembic_submit_knowledge|tool-router:routeSubmitKnowledgeTool|直接 · 集成样本读回持久化生命周期|test/integration/SubmitKnowledgeProduction.test.ts:109|
|alembic_project_skill|skill:projectSkill|直接 · 导出服务|test/unit/ProjectSkillDelivery.test.ts:41|
|alembic_rescan|generate-workflow:runHostAgentKnowledgeRescanWorkflow|直接 · 无可执行任务的工作流响应|test/unit/FixFollowupPipelineNoWorkRetainedSession.test.ts:103|
|alembic_evolve|evolve:evolveForHostAgent|直接|test/unit/EvolveFreshness.test.ts:58|
|alembic_consolidate|consolidate:consolidateHandler|间接 · 仅覆盖上游建议|test/unit/SubmitKnowledgeRouter.test.ts:388|
|alembic_dimension_complete|lib/host-runtime/mcp/handlers/host-agent/dimension-completion.ts:dimensionComplete|直接 · 质量失败时的会话状态|test/unit/FixFollowupPipelineAutoSyncQualityRetry.test.ts:104|
|alembic_knowledge_lifecycle|knowledge:knowledgeLifecycle|间接 · 服务拒绝分支|test/unit/KnowledgeService.test.ts:519|

**未覆盖**　真实宿主启动、独立包下载、业务写入、跨进程恢复和外部代码改动。此处测试均指核对测试源码，未运行产品测试。浏览器结果见 [逐图回执](browser.json)。
