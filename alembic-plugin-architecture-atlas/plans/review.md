# 逐图审阅台账

编号可用于站内检索。文件图使用同一 AST 索引。交接边只证明图注明的那类关系。直接、间接及未覆盖的范围须结合下方测试与各边说明阅读。

|路由|问题|默认 / 总关系|指纹前缀|相关测试文件|
|---|---|---|---|---|
|`#/flow/01`|谁分析代码，谁校验事实？|4 / 4|694fe04781ea|2|
|`#/files/01`|产品与五仓边界 · 文件依赖|4 / 37|694fe04781ea|2|
|`#/flow/02`|两个启动器怎样汇合？|8 / 8|23b22b438688|1|
|`#/files/02`|双宿主启动 · 文件依赖|12 / 58|23b22b438688|1|
|`#/flow/03`|安装资源怎样变成可用技能？|5 / 5|3ceb4ba50632|2|
|`#/files/03`|插件资产与技能 · 文件依赖|6 / 47|3ceb4ba50632|2|
|`#/flow/04`|如何选择适配器和项目技能根？|5 / 5|42a751a3ce76|2|
|`#/files/04`|宿主适配器 · 文件依赖|10 / 29|42a751a3ce76|2|
|`#/flow/05`|一次启动注册了哪两类回调？|7 / 7|6e7b9c41762d|1|
|`#/files/05`|MCP 启动与通信 · 文件依赖|7 / 40|6e7b9c41762d|1|
|`#/flow/06`|同名工具怎样登记，又怎样落到处理器？|6 / 6|0ded525890c1|2|
|`#/files/06`|工具发现与调用 · 文件依赖|13 / 55|0ded525890c1|2|
|`#/flow/07`|同一连接切换项目时，数据根如何确定？|6 / 6|b6509b806d44|2|
|`#/files/07`|请求项目与隔离 · 文件依赖|9 / 53|b6509b806d44|2|
|`#/flow/08`|一条本地 Job 何时算结束？|6 / 6|c7cd5af194eb|3|
|`#/files/08`|运行时与本地任务 · 文件依赖|6 / 58|c7cd5af194eb|3|
|`#/flow/09`|只读服务与可写容器在哪里分流？|6 / 6|6a8e137aefc1|2|
|`#/files/09`|Core 接入与服务 · 文件依赖|12 / 94|6a8e137aefc1|2|
|`#/flow/10`|要找调用者，还是找附在模块上的规则？|6 / 6|56d1496e90c9|3|
|`#/files/10`|项目结构与知识地图 · 文件依赖|10 / 75|56d1496e90c9|3|
|`#/flow/11`|一次普通 search 怎样抵达 Core？|11 / 11|e4806aba0c22|2|
|`#/files/11`|Prime、Search 与 Graph · 文件依赖|8 / 77|e4806aba0c22|2|
|`#/flow/12`|一次检查为何可能没有覆盖目标？|6 / 6|9bb4999afd02|2|
|`#/files/12`|Guard 与规范消费 · 文件依赖|11 / 55|9bb4999afd02|2|
|`#/flow/13`|草案如何变成可消费的选择？|6 / 6|9f22fabffcef|2|
|`#/files/13`|Plan 与 Bootstrap · 文件依赖|8 / 82|9f22fabffcef|2|
|`#/flow/14`|简报与源码证据在哪一步相遇？|6 / 6|e6ced2577b19|2|
|`#/files/14`|Recipe 生成与甄选 · 文件依赖|17 / 68|e6ced2577b19|2|
|`#/flow/15`|一批条目如何分出创建、拒绝和待裁决？|7 / 7|79d1d6f741ba|2|
|`#/files/15`|提交与候选写入 · 文件依赖|12 / 53|79d1d6f741ba|2|
|`#/flow/16`|什么时候可以称一个维度已完成？|7 / 7|6608736a3d68|3|
|`#/files/16`|维度收尾与校验 · 文件依赖|5 / 32|6608736a3d68|3|
|`#/flow/17`|更新旧规则和合并新条目分别由谁决定？|8 / 8|55820d6580e1|2|
|`#/files/17`|重扫、演化与合并 · 文件依赖|9 / 65|55820d6580e1|2|
|`#/flow/18`|取消、超时与重试分别改变什么？|6 / 6|8f2f74485fa6|3|
|`#/files/18`|取消、超时与恢复 · 文件依赖|9 / 69|8f2f74485fa6|3|
|`#/flow/19`|哪些东西能越过协议和写入边界？|6 / 6|676de3f751e1|3|
|`#/files/19`|权限、隐私与错误 · 文件依赖|9 / 67|676de3f751e1|3|
|`#/flow/20`|哪些检查约束插件发布？|6 / 6|3a2b18893b93|2|
|`#/files/20`|构建与分发 · 文件依赖|6 / 25|3a2b18893b93|2|
|`#/flow/21`|启动器怎样得到可执行的运行包？|7 / 7|731199cf88c1|2|
|`#/files/21`|独立包与缓存 · 文件依赖|11 / 22|731199cf88c1|2|
|`#/flow/22`|同版制品的身份怎样核对？|5 / 5|6a0a743ea3e2|2|
|`#/files/22`|版本与工具漂移 · 文件依赖|7 / 41|6a0a743ea3e2|2|
|`#/flow/23`|一次安装验收需要几种独立观察？|5 / 5|1a6b9f9069ff|3|
|`#/files/23`|验收与证据 · 文件依赖|5 / 13|1a6b9f9069ff|3|
|`#/journey/A`|第一次建立项目知识|10 / 10|3ddfa601f5ad|8|
|`#/journey/B`|日常编码|11 / 11|6ed132767671|7|
|`#/journey/C`|重构后的知识维护|9 / 9|4ea4525e93de|6|

## 工具与断言

|合同|实际处理器|抽查范围|断言位置|
|---|---|---|---|
|alembic_status|HostMcpServer:buildStatus|直接|test/unit/ClaudeCodeHostRuntime.test.ts:208|
|alembic_init|HostMcpServer:initializeWorkspace|直接|test/unit/FixFollowupHostJobSuccess.test.ts:72|
|alembic_job|HostMcpServer:enqueueJob|直接|test/unit/FixFollowupHostJobSuccess.test.ts:101|
|alembic_runtime|HostMcpServer:cleanupRuntime|间接 · 仅校验投影，未证明删除|test/unit/McpCodexLocalToolsCleanOutputContract.test.ts:69|
|alembic_prime|agent-public-tools:primeHandler|直接|test/unit/AgentPublicToolsContract.test.ts:162|
|alembic_search|search:search|直接|test/unit/ReadOnlySearchFingerprint.test.ts:91|
|alembic_graph|structure:graph|直接|test/unit/ProjectGraphTool.test.ts:203|
|alembic_recipe_map|recipe-map:recipeMap|直接|test/unit/RecipeMapTool.test.ts:107|
|alembic_work|agent-public-tools:workStartHandler|间接 · 只覆盖任务策略|test/unit/TaskLifecyclePolicy.test.ts:41|
|alembic_code_guard|agent-public-tools:codeGuardHandler|直接|test/unit/ReadOnlyCodeGuardFingerprint.test.ts:41|
|alembic_plan|plan-tool:routePlanTool|直接|test/unit/PlanConfirmStatelessSelection.test.ts:94|
|alembic_bootstrap|generate-workflow:runHostAgentColdStartWorkflow|直接 · 经 job 转发|test/unit/FixFollowupHostJobSuccess.test.ts:106|
|alembic_submit_knowledge|tool-router:routeSubmitKnowledgeTool|直接|test/unit/SubmitKnowledgeRouter.test.ts:838|
|alembic_project_skill|skill:projectSkill|直接 · 导出服务|test/unit/ProjectSkillDelivery.test.ts:41|
|alembic_rescan|generate-workflow:runHostAgentKnowledgeRescanWorkflow|直接 · 输入门禁|test/unit/PlanSelectionGateStateless.test.ts:21|
|alembic_evolve|evolve:evolveForHostAgent|直接|test/unit/EvolveFreshness.test.ts:58|
|alembic_consolidate|consolidate:consolidateHandler|间接 · 仅覆盖上游建议|test/unit/SubmitKnowledgeRouter.test.ts:388|
|alembic_dimension_complete|lib/host-runtime/mcp/handlers/host-agent/dimension-completion.ts:dimensionComplete|直接|test/unit/FixDimensionAutoSyncFirstCompletion.test.ts:83|
|alembic_knowledge_lifecycle|knowledge:knowledgeLifecycle|间接 · 服务拒绝分支|test/unit/KnowledgeService.test.ts:519|

**未覆盖**　真实宿主启动、独立包下载、业务写入、跨进程恢复和外部代码改动。此处测试均指核对测试源码，未运行产品测试。浏览器结果见 [逐图回执](browser.json)。
