# 按图中关系复核断言

直接与间接描述断言范围。本次仅阅读产品测试源代码。未列的关系只绑定源码。

|关系|范围|核对结论|断言|
|---|---|---|---|
|R-01-ask|间接断言|手册要求提供 Search 的使用指引，不能证明某一次会话真的发起检索。|test/unit/CodexSkillGuidance.test.ts:35|
|R-01-serve|直接断言|测试比较检索前后的活库文件指纹，确认这次查询没有改写这些文件。|test/unit/ReadOnlySearchFingerprint.test.ts:91|
|R-01-core|直接断言|处理器把指定查询和选项传入注入的引擎。引擎的真实接线由下面的构造与取值行证明。|test/unit/SearchEnginePublicRoute.test.ts:44|
|R-01-result|直接断言|测试观察到请求语义路径后返回关键词路径和降级原因。|test/unit/SearchEnginePublicRoute.test.ts:80|
|R-01-reply|直接断言|可见文本等于检索结果摘要，结构化内容仍由专用 Schema 约束。|test/unit/SearchOutputDetach.test.ts:58|
|R-01-boundary|间接断言|单测检查回执内的结构名称，不能代替客户端实际接收或使用记录。|test/unit/SearchOutputDetach.test.ts:59|
|R-02-c1|间接断言|隔离启动探针覆盖首次安装与缓存复用。它使用临时 npm 替身。|test/unit/CodexPluginStartScript.test.ts:26|
|R-02-c2|间接断言|断言只比较运行包名，没有启动实际 Claude Code 客户端。|test/unit/ClaudeCodeHostRuntime.test.ts:157|
|R-02-bin|直接断言|两个宿主的运行时描述指向相同的可执行命令名。|test/unit/ClaudeCodeHostRuntime.test.ts:158|
|R-02-env|直接断言|Claude 形态下工厂确实返回 ClaudeCodeHostAdapter。|test/unit/ClaudeCodeHostRuntime.test.ts:165|
|R-03-load|直接断言|用例核对了加载结果标明的具体来源。|test/unit/ProjectSkillService.test.ts:78|
|R-03-root|直接断言|Claude Code 的技能根包含 .claude/skills。|test/unit/ClaudeCodeHostAdapter.test.ts:95|
|R-03-pending|直接断言|未获授权的导出仍是 pending，不能据此认定宿主技能文件已写入。|test/unit/ProjectSkillDelivery.test.ts:42|
|R-03-publish|直接断言|测试验证受管目标是符号链接。它没有检查外部客户端是否发现该技能。|test/unit/ProjectSkillDelivery.test.ts:73|
|R-03-remove|直接断言|删除测试核对操作返回成功，再复核受管文件。|test/unit/ProjectSkillService.test.ts:374|
|R-03-refresh|直接断言|Claude 样本检查目标链接指向源文件。|test/unit/ProjectSkillService.test.ts:193|
|R-04-shape|间接断言|测试核对无显式环境覆盖时的默认选择。两份清单都缺失的处理以源码为准。|test/unit/ClaudeCodeHostAdapter.test.ts:54|
|R-04-cc|直接断言|仅有 Claude 清单时工厂选择 ClaudeCodeHostAdapter。|test/unit/ClaudeCodeHostAdapter.test.ts:38|
|R-04-cod|直接断言|Codex 形态得到 CodexHostAdapter。|test/unit/ClaudeCodeHostAdapter.test.ts:47|
|R-04-cd|直接断言|测试明确核对项目内的 .claude/skills。|test/unit/ClaudeCodeHostAdapter.test.ts:95|
|R-04-xd|直接断言|测试明确核对项目内的 .agents/skills。|test/unit/ClaudeCodeHostAdapter.test.ts:94|
|R-05-list|直接断言|启动环境没有可信业务根时仍能列出目录。|test/unit/DeferredRequestRootBootstrap.test.ts:40|
|R-05-call|直接断言|有明确根的请求可取得成功结构，工具名本身不保证成功。|test/unit/DeferredRequestRootBootstrap.test.ts:79|
|R-05-project|直接断言|外层元数据与业务 structuredContent 分开。|test/unit/McpCleanOutputContract.test.ts:204|
|R-06-merge|直接断言|旧管理层级配置不改变当前目录的名称集合。|test/unit/IndependentMcpProjectLocation.test.ts:37|
|R-06-schema|直接断言|针对用例列出的工具比较发布字段和路由字段，未穷举全部参数分支。|test/unit/McpToolSchemaHonesty.test.ts:59|
|R-06-status|直接断言|状态回执中的项目字段属于本次请求。|test/unit/DeferredRequestRootBootstrap.test.ts:48|
|R-06-gate|直接断言|未建库时，所测嵌入写工具的公开错误保留 PROJECT_NOT_INITIALIZED。|test/unit/FixHostShellUninitializedProject.test.ts:87|
|R-07-missing|直接断言|没有可信默认根且未传入目标时返回失败结构。|test/unit/DeferredRequestRootBootstrap.test.ts:69|
|R-07-reject|直接断言|显式根无效时收到 PROJECT_ROOT_REQUIRED。|test/unit/FixHostShellExplicitProjectRoot.test.ts:94|
|R-07-scope|间接断言|两个根对应的 dataRoot 不同。该断言没有覆盖任意并发交错。|test/unit/IndependentMcpProjectLocation.test.ts:158|
|R-07-facts|直接断言|顺序访问两个受控项目得到不同 projectId。|test/unit/IndependentMcpProjectLocation.test.ts:157|
|R-07-initialize|间接断言|成功初始化是该测试生成任务的前置条件。|test/unit/FixFollowupHostJobSuccess.test.ts:72|
|R-08-gate|直接断言|作业被拒后列表仍为空。|test/unit/FixHostShellUninitializedProject.test.ts:117|
|R-08-validation|直接断言|作业参数解析错误返回 VALIDATION_ERROR。|test/unit/FixHostShellJobWorkflow.test.ts:52|
|R-08-fail|直接断言|工作流业务拒绝后留下 failed 作业。|test/unit/FixHostShellJobWorkflow.test.ts:86|
|R-08-done|直接断言|作业结果可以是 bootstrap_ready 简报，尚需宿主分析。|test/unit/FixFollowupHostJobSuccess.test.ts:106|
|R-08-read|直接断言|按不存在的 ID 查询得到 NOT_FOUND。|test/unit/FixHostShellUninitializedProject.test.ts:138|
|R-08-list|直接断言|查询空目录不应为此创建 jobs 目录。|test/unit/FixFollowupHostJobStoreList.test.ts:43|
|R-09-read|间接断言|这条断言检查静态代码出现快照入口，不代替实际执行。|test/unit/PublicFiveToolReaderInventory.test.ts:43|
|R-09-snapshot|直接断言|只读样本执行后活库、伴随文件等指纹保持不变。|test/unit/ReadOnlySearchFingerprint.test.ts:91|
|R-09-gate|直接断言|写路径在未初始化时明确拒绝。|test/unit/FixHostShellUninitializedProject.test.ts:87|
|R-09-drain|直接断言|测试核对向量相关资源与其他关闭步骤的先后次序。|test/unit/ServiceContainerShutdown.test.ts:41|
|R-09-prequery|直接断言|核对提交给检索端口的查询选项。|test/unit/SearchPrimeCandidateParity.test.ts:66|
|R-10-temp|直接断言|图构建会话出现在临时根。另查测试中项目目录保持不变的断言。|test/unit/FixHostShellUninitializedProject.test.ts:174|
|R-10-graph|直接断言|检查返回的源码节点集合。|test/unit/ProjectGraphTool.test.ts:203|
|R-10-page|直接断言|用例覆盖无效续页路径的拒绝，不能推论旧游标始终可用。|test/unit/ProjectContextBuildSession.test.ts:356|
|R-10-mount|间接断言|测试核对挂载位置。实际调用 bounded 版本由分发条件证明。|test/unit/RecipeMapTool.test.ts:103|
|R-10-select|直接断言|多个来源的样本挂载到共同目录，而非某个独立文件。|test/unit/RecipeMapTool.test.ts:373|
|R-10-rollup|直接断言|根节点汇总包含后代的知识数量。|test/unit/RecipeMapTool.test.ts:107|
|R-10-next|直接断言|测试核对后续页沿用的事实会话引用。|test/unit/RecipeMapTool.test.ts:195|
|R-10-cancelGraph|直接断言|取消后 hasMore 为假。|test/unit/ProjectContextBuildSession.test.ts:334|
|R-10-cancelMap|直接断言|断言核对取消后的分页状态。|test/unit/RecipeMapTool.test.ts:240|
|R-11-parse|间接断言|专用只读工具错误按输入校验分类。|test/unit/FixResidualReadOnlyValidation.test.ts:87|
|R-11-offline|直接断言|严格发布没有活动路由时返回相应诊断。|test/unit/StrictPublicFiveToolCompatibility.test.ts:498|
|R-11-open|直接断言|核验读取后活库文件未变。|test/unit/ReadOnlySearchFingerprint.test.ts:91|
|R-11-bind|间接断言|共用检索端口的调用选项有测试。具体引擎装配仍以源码为准。|test/unit/SearchPrimeCandidateParity.test.ts:66|
|R-11-engine|直接断言|测试核对传给 search 的查询与选项。引擎由只读容器按名提供。|test/unit/SearchEnginePublicRoute.test.ts:44|
|R-11-detail|间接断言|静态断言检查 get 和 expand 分支存在。|test/unit/SearchOutputDetach.test.ts:84|
|R-11-result|直接断言|语义检索用例同时核对了实际模式、语义使用与向量使用。|test/unit/SearchEnginePublicRoute.test.ts:49|
|R-11-pack|直接断言|摘要进入可见文本，详细信息保存在结构化结果中。|test/unit/SearchOutputDetach.test.ts:58|
|R-11-pass|间接断言|检查已构造结果的合同名；外层直返逻辑另见错误投影函数。|test/unit/SearchOutputDetach.test.ts:59|
|R-12-decide|直接断言|仅有文档变更时，策略独立判断是否建议检查。|test/unit/TaskLifecyclePolicy.test.ts:78|
|R-12-snapshot|直接断言|内部缺库对象是 unavailable，公开投影对普通未初始化项目返回 skipped。|test/unit/ReadOnlyCodeGuardFingerprint.test.ts:95|
|R-12-inline|直接断言|该模式的适用规则计数有独立断言。|test/unit/GuardAppliedRulesModes.test.ts:63|
|R-12-verify|直接断言|违反规范的样本有明确的 violations，不能只读外层状态。|test/unit/ReadOnlyCodeGuardFingerprint.test.ts:41|
|R-12-verdict|直接断言|规则结论和检查覆盖同时存在，需要分开判断。|test/unit/ReadOnlyCodeGuardFingerprint.test.ts:37|
|R-12-align|直接断言|对齐信息另有覆盖和反馈字段，不改写审查结果。|test/unit/ReadOnlyCodeGuardFingerprint.test.ts:48|
|R-13-author|间接断言|覆盖提示的字段进入回执。是否完成了选取仍由宿主证明。|test/unit/FixPlanRescanContractVisibility.test.ts:325|
|R-13-choice|直接断言|确认后返回 coldStart 选择及其范围。|test/unit/PlanConfirmStatelessSelection.test.ts:94|
|R-13-check|直接断言|冷启动和深入挖掘阶段不匹配时，生成被阻止。|test/unit/PlanSelectionGateStateless.test.ts:118|
|R-14-full|直接断言|full 分支将上下文和参数传给完整工作流。|test/unit/HostAgentGenerateWorkflow.test.ts:51|
|R-14-inc|直接断言|incremental 分支调用增量工作流。|test/unit/HostAgentGenerateWorkflow.test.ts:66|
|R-14-protect|直接断言|已有可用知识而没有确认重建时触发保护。|test/unit/DataLossWorkflowGates.test.ts:111|
|R-14-session|间接断言|认证会话身份可复用，不代表每次生成都建立新会话。|test/unit/FixStrictRescanLeaseCertifiedSession.test.ts:120|
|R-14-brief|直接断言|预算外的完整材料会在该用例中产生文件。|test/unit/BriefingBudget.test.ts:191|
|R-14-quality|直接断言|超出允许范围的证据得到 WRONG_SCOPE。|test/unit/HostAgentRecipeEvidenceGate.test.ts:83|
|R-15-style|直接断言|不合格内容在生产前被拦下。|test/unit/SubmitKnowledgeRouter.test.ts:455|
|R-15-bound|直接断言|需要绑定会话的提交在找不到会话时失败。|test/unit/SubmitKnowledgeRouter.test.ts:592|
|R-15-valid|间接断言|反例验证片段不符被拒，不能用此断言证明所有输入都会通过。|test/unit/SubmitKnowledgeRouter.test.ts:527|
|R-15-ready|直接断言|同一集成样本里 readiness 可用，持久化生命周期仍为 pending。|test/integration/SubmitKnowledgeProduction.test.ts:109|
|R-15-fresh|直接断言|刷新异常时结果标记 degraded 与 non-final。|test/unit/SubmitKnowledgeRouter.test.ts:838|
|R-15-pending|直接断言|需要语义判断时可以有单独的 nextAction。|test/unit/SubmitKnowledgeRouter.test.ts:388|
|R-16-missing|直接断言|缺少会话时收到 SESSION_NOT_FOUND。|test/unit/HostAgentDimensionCompletionWorkflow.test.ts:58|
|R-16-waive|直接断言|满足诚实耗尽条件时不再触发候选数量不足。|test/unit/HostAgentRecipeEvidenceGate.test.ts:290|
|R-16-release|直接断言|受测分支会清掉会话，不能假设每次拒绝都可原地继续。|test/unit/HostAgentDimensionCompletionWorkflow.test.ts:962|
|R-16-mark|直接断言|完成单一维度后整轮仍可能未完成。|test/unit/HostAgentDimensionCompletionWorkflow.test.ts:109|
|R-16-failed|直接断言|数据已标记完成也可能出现质量失败。|test/unit/FixFollowupPipelineAutoSyncQualityRetry.test.ts:104|
|R-16-skill|直接断言|质量失败后重试，首次成功同步仍会执行。|test/unit/FixFollowupPipelineAutoSyncQualityRetry.test.ts:116|
|R-17-prepare|直接断言|预检失败时，原候选文件仍保留。|test/unit/FixStrictRescanLeaseCertifiedSession.test.ts:271|
|R-17-retained|直接断言|无需再分析的响应仍保留计划会话 ID。|test/unit/FixFollowupPipelineNoWorkRetainedSession.test.ts:110|
|R-17-change|直接断言|新提案数是独立结果。要继续核对观察和应用状态。|test/unit/EvolveFreshness.test.ts:114|
|R-17-gone|直接断言|废弃计数和新鲜度降级能同时出现。|test/unit/EvolveFreshness.test.ts:58|
|R-17-keep|直接断言|仍有效的跳过会向网关提交 valid。|test/unit/EvolveFreshness.test.ts:22|
|R-17-ask|直接断言|上游返回语义裁决参数，尚未执行合并。|test/unit/SubmitKnowledgeRouter.test.ts:388|
|R-18-deadline|直接断言|可取消工作在测试中收到信号并完成清理。|test/unit/mcp-hang-guards.test.ts:47|
|R-18-timeout|直接断言|挂起的 Promise 被判定为 ToolCallDeadlineError。|test/unit/mcp-hang-guards.test.ts:18|
|R-18-report|直接断言|取消的图查询保留取消错误类别。|test/unit/HostNeutralMcpErrors.test.ts:116|
|R-18-sync|直接断言|子进程停摆测试检查整进程退出。调试器连接时有单独豁免。|test/unit/FixWatchdogTermination.test.ts:88|
|R-19-self|直接断言|输入校验失败不可按原参数重试。|test/unit/FixResidualReadOnlyValidation.test.ts:91|
|R-19-redact|直接断言|用例检查错误中没有敏感字段。|test/unit/McpCleanOutputContract.test.ts:83|
|R-19-wire|直接断言|可见正文只包含摘要。|test/unit/McpCleanOutputContract.test.ts:38|
|R-20-publish|直接断言|检查发布工作目录绑定到独立包，未向注册表执行发布。|test/unit/FixReleaseBoundaryWorkflowPublish.test.ts:131|
|R-21-hit|直接断言|测试通过临时探针检查首次安装及后续复用。|test/unit/CodexPluginStartScript.test.ts:26|
|R-21-offline|间接断言|探针还覆盖多类启动故障，未访问真实包源。|test/unit/CodexPluginStartScript.test.ts:35|
|R-21-install|直接断言|探针检查版本不匹配后的替换分支。|test/unit/CodexPluginStartScript.test.ts:26|
|R-22-source|直接断言|源码目录明确包含 lifecycle。|test/unit/IndependentMcpProjectLocation.test.ts:38|
|R-22-gate|直接断言|插件提交身份不同即产生不匹配错误。|test/unit/RuntimePackFreshness.test.ts:61|
|R-23-fake|直接断言|用例核对隔离探针的摘要。|test/unit/CodexPluginStartScript.test.ts:26|
|R-23-call|间接断言|测试有初始化成功断言。实际 stdio 样本另查初始化后状态断言。|test/unit/FixFollowupHostJobSuccess.test.ts:72|
