// 每个位置绑定已有关系。第三个位置止于真实回包，第四个位置只解释事实，不虚构一次调用。
// 请求、环境和预期结果均为静态教学材料。测试标注只描述断言本身。
const step = (edge, phase, title, fact, refs = '', checks = '', scope = '', indirect = false) => ({
  edge,
  phase,
  title,
  fact,
  refs,
  checks,
  scope,
  indirect,
});
const ask = (edge, ...rest) => step(edge, 0, ...rest);
const act = (edge, ...rest) => step(edge, 1, ...rest);
const reply = (edge, ...rest) => step(edge, 2, ...rest);

const query = '网络请求 超时';
const request = ask(
  'recv',
  '接收工具请求',
  'SDK 取出工具名和 arguments。沿用可信项目根。Search 未被本地控制工具接管，嵌入执行器分发到只读入口。',
  'HostMcpServer:368 HostMcpServer:429 mcp-tools:402 mcp-tools:412 mcp-tools:414 mcp-tools:425 mcp-tools:440',
);
const parse = act(
  'parse',
  '校验后选读路径',
  'SearchInput 先校验。普通检索需要查询、关键词或有效过滤条件。公开知识路由在开库之前决定。',
  'mcp-tools:445 read-only-search-executor:53 embedded-executor:86',
);
const open = act(
  'open',
  '打开只读快照',
  '有活动路由，复制快照并以 readonly 打开副本，设置 query_only。此时仍在装配。',
  'read-only-search-executor:65 read-only-search-executor:68',
  'ReadOnlySearchFingerprint:91',
  '检查前后活库指纹。不能单独证明本次路由及每一项依赖。',
  true,
);
const bind = act(
  'bind',
  '完成引擎装配',
  '稀疏回调用第一个 SearchEngine。对外提供的是注入 knowledgeRetrievalPort 的实例，尚未查询。',
  'read-only-search-executor:105 read-only-search-executor:138',
);
const invoke = act(
  'invoke',
  '进入 search',
  '执行器按解析后的 mode 判断是否要求严格向量，调用处理器时传的是原始 args 和只读 ctx。',
  'read-only-search-executor:76 search:30',
);
const receive = [request, parse, open, bind, invoke];
const engineArgs = 'search:190 search:208 search:227 search:232 search:235';
const engineCall = 'search(query, { mode, limit, rank: false })';
const engine = act(
  'engine',
  '引擎返回候选',
  '合并 query 与 keywords，取 limit 和 budget.itemLimit 的较小上限。kind 非 all 才传，另按需带 category、dimensionId、knowledgeType、scope、language、module、tags。',
  engineArgs,
  'SearchEnginePublicRoute:44',
  '替身核对查询、semantic 和 limit=5。rank 与过滤条件由 searchOptions 证明，测试查询文本不同。',
);
const pass = reply(
  'pass',
  '交还完整回执',
  'finally 释放读取资源。SDK 回调拿到完整 CallToolResult，直接交还成功回执。content 只写摘要，详细信息在 structuredContent。',
  'read-only-search-executor:88 output-contract:408 AlembicSearchOutput:125',
  'SearchOutputDetach:58',
  '断言摘要文本。完整回执的透传条件由序列化源码证明。',
  true,
);
const queryInput = ['search', query, 'semantic · 5'];
const querySource =
  '固定 query，显式 mode=semantic、limit=5。省略时 operation=search、mode=auto、limit=10、kind=all、detailLevel=summary。';
const noCall = '未进入处理器';
const noRoute = (strict) => ({
  id: strict ? 'strict' : 'missing',
  label: strict ? '严格发布无路由' : '普通项目缺库',
  op: 'search',
  values: [
    ...queryInput,
    strict ? '严格发布无活动路由' : '普通库不可读',
    '未开始',
    noCall,
    strict ? 'false · blocked' : 'true · degraded',
    '[] · 无 result',
    strict ? 'strict-publication-route-unavailable' : 'knowledge-database-unavailable',
    '未查询，未初始化',
  ],
  outcome: strict ? 'blocked · 未调用 search' : 'degraded · 未查询',
  effect: strict
    ? '没有回退到旧库，也没有初始化建议。先修复发布路由。'
    : 'nextActions 可提示 alembic_init。空数组无法证明零命中。',
  steps: [
    request,
    parse,
    act(
      'offline',
      strict ? '严格路由缺失' : '普通知识库缺失',
      strict
        ? '严格发布没有活动版本。立即返回不可用载荷，连快照都没有创建。'
        : '普通项目没有可读库。返回不可用载荷，不创建数据库或容器。',
      strict ? 'knowledge-unavailable-result:46' : 'knowledge-unavailable-result:57',
      strict ? 'StrictPublicFiveToolCompatibility:498' : 'IndependentMcpProjectLocation:132',
      strict
        ? '检查不可用诊断。未调用处理器由提前返回的位置推导，缺少调用次数断言。'
        : '仅检查内部 success。没有进入 search 由提前返回推导。',
      !strict,
    ),
    reply(
      'project',
      strict ? '投影为 blocked' : '投影为 degraded',
      strict
        ? '原生不可用投影保留错误码，isError=true，nextActions 不引导初始化。'
        : '原生不可用投影令 ok=true，isError 不置位，保留初始化建议。',
      'search-output:109 search-output:129 output-contract:396',
      strict
        ? 'FixErrorProjectionCrossTool:329 FixErrorProjectionCrossTool:330 FixErrorProjectionCrossTool:331'
        : 'FixErrorProjectionCrossTool:315 FixErrorProjectionCrossTool:319 FixErrorProjectionCrossTool:359',
      strict
        ? '参数化用例检查 isError、ok 与错误码。blocked 字样来自投影源码。'
        : '参数化用例检查缺库状态和 init 建议，另有传输层状态断言。',
    ),
  ],
});
const detail = (expand) => ({
  id: expand ? 'expand' : 'get',
  label: expand ? '展开条目' : '按 ID 获取',
  op: expand ? 'expand' : 'get',
  values: [
    expand ? 'expand' : 'get',
    'refId=knowledge:demo-01',
    '默认 auto · 10，未查询',
    '严格发布可读',
    '已装配',
    'knowledgeService.get',
    'true · ready',
    expand ? 'found=true · 有 expanded' : 'found=true · 无 expanded',
    '无',
    '只读命中同一条目',
  ],
  outcome: expand ? '命中后附 expanded' : '命中后返回条目',
  effect:
    '以有效引用替代查询，假设能命中。未命中时 found=false、degraded，并给出 search-detail-not-found，两个操作都没有 expanded。',
  steps: [
    request,
    act(
      'parse',
      '校验条目引用',
      'get 和 expand 需要 refId、id 或 detailRefId。假设只传 refId。路由仍须可用。',
      'mcp-tools:446 mcp-tools:470 read-only-search-executor:53',
    ),
    open,
    bind,
    invoke,
    act(
      'detail',
      '读取同一引用',
      '去掉 knowledge: 前缀后取 demo-01。进入 knowledgeService.get，不会调用 engine.search。',
      'search:40 search:186',
      'SearchOutputDetach:84',
      '用例只匹配源码中的详情分支，未实际回读条目。',
      true,
    ),
    reply(
      'result',
      expand ? '命中时附 expanded' : '返回 found 与 refId',
      '两者都有 items 与 detailRefs。只有 expand 命中才添加 result.expanded。',
      'search:48 search:51',
    ),
    pass,
  ],
});
const search = {
  id: 'search',
  name: 'Search 检索',
  tool: 'search',
  topic: '11',
  wire: [6, 7, 8],
  request: [0, 1, 2],
  title: '同一条查询，检索引擎真的运行了吗？',
  intro: '给网络请求补上超时。固定查询，比较能读到候选、找不到路由和已调用后抛错。',
  note: `${querySource} 成功例假设引擎返回一条语义命中。get / expand 另用同一条目引用。严格发布由项目读路径决定。`,
  fields: [
    'operation',
    'query 或引用',
    'mode · limit',
    '项目读路径',
    '容器装配',
    '实际调用',
    'ok · status',
    'items / result',
    'diagnostics[].code 或 error.code',
    '业务事实',
  ],
  inputs: 4,
  cases: [
    {
      id: 'search',
      label: '检索命中',
      op: 'search',
      values: [
        ...queryInput,
        '严格发布可读',
        '已装配',
        engineCall,
        'true · ready',
        '1 条 · actualMode=semantic',
        'search-vector-used',
        '只读，宿主自行采用',
      ],
      outcome: 'ready · 引擎返回 1 条',
      effect:
        '假定 vectorUsed=true。detailRefs 可供后续查询，sources 为空。没有任何证据说明宿主已改代码。',
      steps: [
        ...receive,
        engine,
        reply(
          'result',
          '整理检索结果',
          '以实际引擎元数据填写 actualMode、route、semanticUsed 和 vectorUsed，按条目生成 detailRefs。',
          'search:82 search:143',
          'SearchEnginePublicRoute:48 SearchEnginePublicRoute:49',
          '替身返回一条语义候选，断言结果数及实际路线。没有运行真实向量检索。',
        ),
        pass,
      ],
    },
    noRoute(true),
    {
      id: 'error',
      label: '引擎抛错',
      op: 'search',
      values: [
        ...queryInput,
        '严格发布可读',
        '已装配',
        engineCall,
        'false · failed',
        '[] · 无 result',
        'INTERNAL_ERROR',
        '已调用，未得到候选',
      ],
      outcome: 'failed · 引擎已调用',
      effect:
        '普通 Error 从 await 冒出，跳过成功封装。不能据此推断零命中或关键词回退。取消、校验和严格发布异常另行分类。',
      steps: [
        ...receive,
        act(
          'engine',
          '引擎抛出 Error',
          '同样的引擎参数。假定 await 抛出普通 Error，finally 释放快照。执行器捕获后标为 INTERNAL_ERROR。',
          `${engineArgs} read-only-search-executor:88 embedded-executor:196`,
          'SearchEnginePublicRoute:44',
          '旁证只覆盖调用参数。没有让引擎抛错并数调用次数的断言。',
          true,
        ),
        reply(
          'project',
          '投影生产者失败',
          '由 Search 专用投影器返回 failed，error.code 和 diagnostics 保留错误码，isError=true。',
          'search-output:55 search-output:65 output-contract:396',
          'FixErrorProjectionCrossTool:243 FixErrorProjectionCrossTool:246',
          '参数化测试从构造的失败载荷出发，验证 isError 和错误码。不能证明异常来源。',
        ),
      ],
    },
    noRoute(false),
    {
      id: 'vector',
      label: '向量装配失败',
      op: 'search',
      values: [
        ...queryInput,
        '严格发布可读',
        '装配中断',
        noCall,
        'false · failed',
        '[] · 无 result',
        'STRICT_PUBLICATION_VECTOR_PROVIDER_UNAVAILABLE',
        '已选路，未查询',
      ],
      outcome: 'failed · 装配未完成',
      effect:
        '假设严格向量快照的 ID 集合已通过校验，所需提供者不可用。没有进入处理器或取得关键词回退结果。',
      steps: [
        request,
        parse,
        open,
        act(
          'vector',
          '向量依赖不可用',
          'mode 不是 keyword，严格向量快照要求 embedding。提供者缺失时抛出 StrictPublicationError。',
          'read-only-search-executor:76 read-only-search-executor:171 embedded-executor:171',
        ),
        reply(
          'project',
          '保留发布错误码',
          '已分类异常按生产者失败投影。没有调用成功路径的 result 封装。',
          'search-output:55 search-output:65',
          'StrictPublicationErrorTransport:213',
          '同类严格发布错误的传输断言，不直接证明此提供者在装配时缺失。',
          true,
        ),
      ],
    },
    detail(false),
    detail(true),
  ],
};

const current = ask(
  '07.default.compare',
  '选择当前项目',
  '请求省略 projectRoot。服务器确认有可信默认根，移除路由参数后交给当前项目。',
  'HostMcpServer:364 HostMcpServer:414',
);
const start = act(
  'start',
  '分发给 enqueueJob',
  '本地分发器读取 op=rescan。指定 workflowTool=alembic_rescan，剔除作业控制字段。先检查初始化，再校验工作流输入。',
  'local-tool-dispatcher:49 HostMcpServer:784 HostMcpServer:789 local-tool-catalog:96',
);
const plan = 'moduleMining · 已确认选择与模块范围';
const job = {
  id: 'job',
  name: 'Job 作业',
  tool: 'job',
  topic: '08',
  wire: [4, 5, 6, 7],
  request: [0, 2],
  title: '查到 completed，是刚启动了一次重扫吗？',
  intro: '同一个工具，status 读取已有记录，rescan 先过项目和参数检查，再创建作业。',
  note: '两个操作的参数随 op 改变。重扫例使用已确认的 planSelection、generationStage=moduleMining、moduleScope=[Sources/App]。省略 reason 补 host-rescan。作业读取和重扫来自独立夹具。',
  fields: [
    'op',
    '项目条件',
    '额外输入',
    '处理函数',
    'jobRoute.workflowTool',
    'ok · status',
    'job.status',
    'job.result 或 error.code',
    '写入事实',
  ],
  inputs: 3,
  cases: [
    {
      id: 'status',
      branch: 'get',
      op: 'status',
      label: '查已有作业',
      values: [
        'status',
        '默认根已初始化',
        'jobId=job-demo',
        'readJob',
        '无，只有 selected',
        'true · ready',
        'completed · 沿用旧值',
        '旧 bootstrap 简报',
        '只读，没有新作业',
      ],
      outcome: 'completed · 读到旧值',
      effect: '没有发起或恢复工作流。即使旧记录是 running，也不足以说明进程仍在。示例 ID 已脱敏。',
      steps: [
        current,
        act(
          'lookup',
          '分发给 readJob',
          'status 或省略 op 读取记录。若不提供非空 jobId 则走列表，用 kind、status 和 limit 筛选，默认 20。',
          'local-tool-catalog:97 HostMcpServer:901',
          'FixHostShellUninitializedProject:134',
          '该断言检查列表及缺失 ID 读取前后的项目树，不证明本例单项存在。',
          true,
        ),
        reply(
          'read',
          '读回已有 job',
          '按 jobId 查当前项目。命中给 job，列表才给 jobs。未命中时为 NOT_FOUND。',
          'HostMcpServer:882 localOut:86 localOut:460',
          'FixFollowupHostJobSuccess:136 FixFollowupHostJobSuccess:138',
          '同一冷启动夹具用 status 读回已完成的 ID 和状态，并检查存储记录。没有重扫。',
        ),
      ],
    },
    {
      id: 'rescan',
      branch: 'completed',
      op: 'rescan',
      label: '启动重扫',
      values: [
        'rescan',
        '默认根已初始化',
        plan,
        'enqueueJob',
        'alembic_rescan',
        'true · ready',
        'completed · 本次写入',
        '本次重扫结果',
        '新建并更新作业',
      ],
      outcome: 'completed · 新作业已返回',
      effect:
        '单次调用会等待工作流。queued 和 running 是中间写入。工作流完成只证明结果已返回，还需查看 job.result 的范围和后续提示。',
      steps: [
        current,
        start,
        act(
          'queue',
          '通过校验后建记录',
          'RescanInput.safeParse 成功才创建 queued 记录。只拿校验结果做门禁，后续传 workflowArgs。没有合法选择时在写入前返回 VALIDATION_ERROR。',
          'HostMcpServer:798 HostMcpServer:815 HostMcpServer:819',
          'FixHostShellJobWorkflow:101',
          '反例检查缺选择时的错误码。queued 中间态由写入源码证明。',
          true,
        ),
        act(
          'run',
          '写 running 并等待',
          '先 markRunning，再 await execute。传入重扫参数和项目上下文。没有在入队时就把成功交给宿主。',
          'HostMcpServer:829',
          'HostMcpServerPlanSelectionJobForwarding:124',
          '替身检查 moduleMining、选择与模块范围的透传。用例显式给 reason，默认值只据源码。',
        ),
        reply(
          'done',
          '工作流成功后写 completed',
          'readJobWorkflowOutcome 判定成功，store.complete 保存结果。公开输出保留 job、jobRoute。若工作流拒绝则另写 failed。',
          'HostMcpServer:835 HostMcpServer:843 localOut:88 localOut:460',
          'HostMcpServerPlanSelectionJobForwarding:123 HostMcpServerPlanSelectionJobForwarding:138 HostMcpServerPlanSelectionJobForwarding:190',
          '前两处断言同一模拟重扫的终态和结果。另一条用例检查 job.result 的公开合同，均未证明新增知识。',
        ),
      ],
    },
    {
      id: 'uninitialized',
      op: 'rescan',
      label: '尚未初始化',
      values: [
        'rescan',
        '默认根未初始化',
        plan,
        'enqueueJob',
        '无回包字段',
        'false · blocked',
        '无记录',
        'PROJECT_NOT_INITIALIZED',
        '未创建作业',
      ],
      outcome: '初始化门禁拒绝',
      effect: '工作流参数尚未校验，未创建记录，也没有后台重扫可等待。由宿主决定是否按提示初始化。',
      steps: [
        current,
        start,
        reply(
          'gate',
          '项目尚未初始化',
          '前置检查失败。回包带 PROJECT_NOT_INITIALIZED，跳过 safeParse、store.create 和工作流。',
          'HostMcpServer:791 localOut:448',
          'FixHostShellUninitializedProject:115 FixHostShellUninitializedProject:117 FixHostShellUninitializedProject:120',
          '参数化测试检查项目树、空作业列表与序列化错误码。重扫用例给 deepMining，门禁早于阶段校验。',
        ),
      ],
    },
    {
      id: 'rejected',
      op: 'rescan',
      branch: 'rejected',
      label: '指定根无效',
      values: [
        'rescan',
        '显式指定不存在的另一根',
        plan,
        '未分发',
        '无回包字段',
        'false · project-root-required',
        '无记录',
        'PROJECT_ROOT_REQUIRED',
        '未创建作业',
      ],
      outcome: '未进入 Job 分发',
      effect: '服务器拒绝这个显式根，不会悄悄换成环境项目。指定可信项目后重新请求。',
      steps: [
        ask(
          '07.rejected.explicit',
          '核对另一项目',
          'projectRoot 与当前根身份不同，必须单独通过信任检查。',
          'HostMcpServer:331',
        ),
        reply(
          '07.rejected.reject',
          '项目选择被拒',
          'handleToolCall 提前返回。此时还没有进入本地 op 分发，两个 Job 处理器都没有调用。',
          'HostMcpServer:1091 HostMcpServer:1096 localOut:175',
          'FixErrorProjectionCrossTool:190 FixErrorProjectionCrossTool:193 FixHostShellExplicitProjectRoot:93',
          'SDK 用例遍历全部工具，核对错误码与 requiredActions。另一个 status 用例检查项目状态值。未进入 Job 处理器由源码推导。',
        ),
      ],
    },
  ],
};

const audit = act(
  'engine',
  '构造只读检查引擎',
  '加载规则快照，设置 observe-only。运行记录、命中计数和采用反馈不回写活库。',
  'read-only-code-guard-executor:78 agent-public-tools:833',
);
const review = act(
  'files',
  '确认文件范围',
  '明确选择 review 并提供 files，进入 guardReview。没有传 workRef 或 primeRef，也不走内联 check。',
  'agent-public-tools:808 mcp-tools:310',
);
const runGuard = (failed) => ({
  id: failed ? 'failed' : 'passed',
  op: 'review',
  branch: 'review',
  label: failed ? '文件违规' : '文件通过',
  values: [
    'review',
    failed ? 'src/violating.ts' : 'src/passing.ts',
    '普通库可读',
    '执行 auditFiles',
    'ready',
    '1 / 1 · complete',
    failed ? 'failed' : 'passed',
    failed ? '包含 public-no-eval' : '0 项',
    '未写活库',
  ],
  outcome: failed ? 'ready · 规则 failed' : 'ready · 规则 passed',
  effect: failed
    ? '检查完整且发现违规。宿主可定位 violations 并修改后复查。ready 不授予放行许可。'
    : '此范围内未发现违规。只对这一个被检查的文件成立，不能推广到整个仓库。',
  steps: [
    current,
    audit,
    review,
    act(
      'verify',
      failed ? '检查命中违规' : '检查未发现违规',
      '引擎审查一个文件。coverage 表示实际覆盖，适用规则与命中的违规分开统计。',
      'publicOut:714 publicOut:730',
      failed
        ? 'ReadOnlyCodeGuardFingerprint:41'
        : 'ReadOnlyCodeGuardFingerprint:26 ReadOnlyCodeGuardFingerprint:31',
      failed ? '断言 violations 中包含 public-no-eval，不限定总数。' : '断言检查数、零违规与适用规则。',
    ),
    act(
      'verdict',
      failed ? '判定 failed' : '判定 passed',
      '看 guard.verdict。文件已完整检查，覆盖数本身无法判断是否违规。',
      'publicOut:764',
      failed ? 'ReadOnlyCodeGuardFingerprint:37' : 'ReadOnlyCodeGuardFingerprint:26',
      '同一用例分别检查 requested=1、checked=1、完整度和规则结论。',
    ),
    reply(
      'status',
      '工具状态为 ready',
      '只有 blocked 和 incomplete 走特殊映射，后者变为 degraded。passed 和 failed 都走 ready，结论保留在 guard 下。',
      'publicOut:423 publicOut:698 publicOut:764',
      failed
        ? 'ReadOnlyCodeGuardFingerprint:37 ReadOnlyCodeGuardFingerprint:44'
        : 'ReadOnlyCodeGuardFingerprint:26 ReadOnlyCodeGuardFingerprint:34',
      '断言覆盖嵌套结论和活库指纹。外层 ready 由 buildCodeGuardReadyOutput 映射推导。',
      true,
    ),
  ],
});
const guard = {
  id: 'guard',
  name: 'Guard 审查',
  topic: '12',
  wire: [4, 5, 6, 7],
  request: [0, 1],
  tool: 'code_guard',
  title: '工具已 ready，为什么规则仍是 failed？',
  intro: '分别读工具状态、文件覆盖和规则结论。检查未运行时，不能推断代码合规。',
  note: '固定 operation=review、files 仅一个文件。两个文件来自同一条 public-no-eval 规则的测试夹具。缺库例沿用违规文件，改变知识库条件。',
  fields: [
    'operation',
    'files[0]',
    '知识路径',
    '实际检查',
    'status',
    'guard.coverage · checked / requested',
    'guard.verdict',
    'guard.violations',
    '写入事实',
  ],
  inputs: 3,
  cases: [
    runGuard(true),
    runGuard(false),
    {
      id: 'missing',
      op: 'review',
      label: '缺库未检查',
      values: [
        'review',
        'src/violating.ts',
        '普通库缺失',
        '未执行',
        'skipped',
        '未检查',
        '无结论',
        '无检查结果',
        '未创建数据库',
      ],
      outcome: 'skipped · 没有规则结论',
      effect: '宿主可先确认知识来源。不能把缺少违规列表读成零违规。',
      steps: [
        current,
        reply(
          'snapshot',
          '缺库，跳过检查',
          '校验后选路失败。未构造 GuardCheckEngine。普通缺库投影给出 ok=true、status=skipped。',
          'read-only-code-guard-executor:31 publicOut:1064 publicOut:1125 publicOut:1132',
          'ReadOnlyCodeGuardFingerprint:95 ReadOnlyCodeGuardFingerprint:102 FixErrorProjectionCrossTool:315',
          '前两处检查不可用载荷和未建库。参数化投影断言核对 skipped。没有对引擎计数。',
        ),
      ],
    },
  ],
};

const limit = ask(
  'limit',
  '受理一项独立提交',
  '假定项目已初始化、保存额度充足。items 非空，示例明确 skipConsolidation=true，默认值是 false。',
  'tool-router:193',
);
const submit = {
  id: 'submit',
  name: '知识提交',
  topic: '15',
  wire: [4, 5, 6],
  request: [0, 1],
  tool: 'submit_knowledge',
  title: '检索材料已就绪，条目就发布了吗？',
  intro: '沿着新增 ID 核对两件事。readiness 是返回的检索准备度，lifecycle 要从知识库另行读回。',
  note: '两组独立夹具。成功例带来源和 retrievalProfile，拒绝例的 doClause、dontClause 与对照内容不合要求，也未给申辩。二者都未绑定维度会话。',
  fields: [
    '提交范围',
    'items · skipConsolidation',
    '内容与来源',
    'createOrStage',
    'ok',
    'readiness[0].ready',
    'ids 或 error.code',
    'lifecycle · 单独读回',
    '可确认写入',
  ],
  inputs: 3,
  cases: [
    {
      id: 'pending',
      branch: 'independent',
      op: 'standalone',
      label: '已创建，待审',
      values: [
        '独立',
        '1 项 · true',
        '有效材料与检索档案',
        '已调用',
        'true',
        'true',
        '返回新增 ID',
        'pending',
        '档案与条目已读回',
      ],
      outcome: 'ready=true · 仍 pending',
      effect:
        '测试按返回的 ID 读回同一条目，确认检索档案已保存。没有证据表明审核通过、已经发布或一定能被搜到。pendingSemanticReview 是另一类批次提示。',
      steps: [
        limit,
        act(
          'style',
          '内容通过',
          '继续检查提交来源。无会话、无维度，也未要求生产会话时走独立提交。',
          'tool-router:951',
        ),
        act(
          'write',
          '网关创建条目',
          'createOrStage 接收 items 与选项。示例确有新增 ID，无需把提案计作创建。',
          'tool-router:374',
          'SubmitKnowledgeProduction:78 SubmitKnowledgeProduction:108',
          '断言生产能力和按新增 ID 读回的检索档案。',
        ),
        act(
          'ready',
          '逐个评估新增 ID',
          '只对 created 中的每个 ID 调用 evaluateReadiness。可用性与生命周期分属不同事实。',
          'tool-router:389',
          'SubmitKnowledgeProduction:82 SubmitKnowledgeProduction:109',
          '同一集成用例的 readiness.ready=true 与仓储 lifecycle=pending。',
        ),
        reply(
          'count',
          '返回创建摘要',
          '刷新步骤后按 created.length 计数。公开字段包含 ids、readiness 和 retrievalProfiles。lifecycle 来自测试随后读库。',
          'tool-router:261 coreOut:377',
          'SubmitKnowledgeProduction:77 SubmitKnowledgeProduction:91 SubmitKnowledgeProduction:109',
          '用例断言处理器成功、档案和持久化状态。没有验证真实宿主收到整包。',
        ),
      ],
    },
    {
      id: 'quality',
      op: 'standalone',
      label: '内容被拒',
      values: [
        '独立',
        '1 项 · true',
        '条款与对照不合要求',
        '未调用',
        'false',
        '未评估',
        'QUALITY_GATE_FAILED',
        '没有新条目可读',
        '生产调用为 0 次',
      ],
      outcome: '内容被拒 · 尚未创建',
      effect:
        '从 commonErrors 和 rejectedItems 定位条款与对照材料。此例没有新增 ID，不存在后续的检索准备度评估。',
      steps: [
        limit,
        reply(
          'style',
          '内容未通过',
          '内容校验在生产前拒绝，返回 problem.status=rebuild-required 和违规字段。',
          'tool-router:235 tool-router:899 coreOut:375',
          'SubmitKnowledgeRouter:454 SubmitKnowledgeRouter:459 SubmitKnowledgeRouter:475',
          '检查错误码、修复提示和零次创建调用。没有断言系统中其他条目的状态。',
        ),
      ],
    },
  ],
};

const dimPath = 'lib/recipe-pipeline/generate/dimension-completion.ts:';
const qualityTest = 'FixFollowupPipelineAutoSyncQualityRetry:';
const dimSteps = [
  ask(
    'enter',
    '提交最后一维',
    'dimensionId=architecture，附非空 analysisText 与 keyFindings。适配器把请求交给维度工作流。',
    `${dimPath}1485`,
  ),
  act(
    'verify',
    '预检通过',
    '假定已有有效会话，分析和证据通过预检。预览质量通过不保证最终质量也通过。',
    `${dimPath}1426`,
  ),
  act(
    'bind',
    '先绑定材料',
    '进入实际收尾时，先调用绑定和维度技能创建逻辑。这里没有持久化回读，不能推断所有写入均成功。',
    `${dimPath}578`,
  ),
];
const dimension = {
  id: 'dimension',
  name: '维度收尾',
  topic: '16',
  wire: [4, 5, 6, 7, 8],
  request: [0],
  tool: 'dimension_complete',
  title: '进度已经完成，为什么还要重试？',
  intro: '观察最后一维的会话标记、质量报告和知识技能同步。它们有各自的完成条件。',
  note: '同一测试的两次调用，参数相同。测试仅让首次标记后的质量报告失败。重试继承已标记的会话且没有成功同步记录。保存检查点与收尾器被替换，不能证明磁盘状态。',
  fields: [
    'dimensionId',
    '调用前进度',
    '标记后质量',
    'session.isComplete · 内部',
    'ok',
    'problem.status',
    'updated · 公开',
    'isBootstrapComplete',
    'knowledgeSkillAutoSync',
    '已确认的变化',
  ],
  inputs: 3,
  cases: [
    {
      id: 'failed',
      op: 'failed',
      label: '标记后质量失败',
      values: [
        'architecture',
        '末维未完成',
        'pass=false',
        'true · 已标记',
        'false',
        'rebuild-required',
        '未返回',
        '未返回',
        '未调用',
        '会话内进度改变',
      ],
      outcome: '会话已标记 · 同步未执行',
      effect:
        '失败发生在标记之后。检查 problem 和 evidenceGate，补齐证据再试。本次未进入成功检查点与末维同步，不能推断进度已回滚。',
      steps: [
        ...dimSteps,
        act(
          'mark',
          '首次标记完成',
          'markDimensionComplete 先更新会话并带回质量报告。测试里的 session.isComplete 已经为真。',
          `${dimPath}633`,
          `${qualityTest}104`,
          '只确认本会话内存中的标记，不能证明已有持久化检查点。',
        ),
        reply(
          'failed',
          '质量报告拒绝',
          'pass=false，返回证据门禁错误。外层成功包里的 isBootstrapComplete 和 updated 不会在这里生成。',
          `${dimPath}1476 ${dimPath}2176 coreOut:172`,
          `${qualityTest}101 ${qualityTest}102 ${qualityTest}104`,
          '同一用例断言失败、没有调用刷新且会话已完成。公开问题字段由源码核对。',
        ),
      ],
    },
    {
      id: 'retry',
      branch: 'done',
      op: 'done',
      label: '同会话重试',
      values: [
        'architecture',
        '沿用上次完成标记',
        '通过',
        'true · 沿用',
        'true',
        '无拒绝',
        'true',
        'true',
        'attempted=true · success=true',
        '刷新替身调用 1 次',
      ],
      outcome: 'updated=true · 首次同步',
      effect:
        'updated 说明更新已有标记。这次仍须首次同步，只有同会话中已经成功同步过才会跳过重复操作。测试未写真实技能目录。',
      steps: [
        ...dimSteps,
        act(
          'mark',
          '覆盖已有标记',
          '沿用同一会话和参数。这次标记返回 updated=true，质量通过才继续。',
          `${dimPath}640`,
          `${qualityTest}115`,
          '断言重试后返回 updated=true。',
        ),
        act(
          'checkpoint',
          '进入检查点路径',
          '通过后进入持久化与通知路径。用例注入空保存函数，不能据此声称检查点已落盘。',
          `${dimPath}721`,
        ),
        act(
          'end',
          '完成最后一维',
          'isComplete 为真才调用结束流程。测试替换了收尾器，没有外部执行回执。',
          `${dimPath}722`,
        ),
        reply(
          'skill',
          '同步并返回结果',
          '本会话未记录成功同步，因此执行刷新。updated、isBootstrapComplete、knowledgeSkillAutoSync 回到宿主可见字段。',
          `${dimPath}1336 ${dimPath}1305 coreOut:174`,
          `${qualityTest}113 ${qualityTest}116 ${qualityTest}117 ${qualityTest}129`,
          '断言重试完成、刷新一次及同步摘要。再次重复调用后刷新总次数仍为一。',
        ),
      ],
    },
  ],
};

const decide = ask(
  'decide',
  '读取废弃决定',
  'decisions 只有一项。action=confirm_deprecation，输入同一 recipeId 和原因。选择 handleConfirmDeprecation。',
  'evolve:144',
);
const evolution = {
  id: 'evolve',
  name: '废弃提案',
  topic: '17',
  wire: [2, 3, 4, 5],
  request: [0],
  tool: 'evolve',
  title: 'deprecated 加一，旧知识就失效了吗？',
  intro: '保持废弃决定相同，改变网关结果。先看是否执行，再解释计数和刷新记录。',
  note: '固定 recipeId=demo-rule。处理器向 proposalGateway 提交 deprecate。网关 outcome 是内部判据，宿主只看到聚合字段。立即执行例使用刷新降级的替身。',
  fields: [
    'decisions[0].action',
    '网关 outcome · 内部',
    'deprecated',
    'quotaChange.freed',
    'freshness',
    'retrievalMayBeStale',
    '生命周期写入证据',
  ],
  inputs: 2,
  cases: [
    {
      id: 'proposal',
      branch: 'deferred',
      op: 'confirm_deprecation',
      label: '仅创建提案',
      values: [
        'confirm_deprecation',
        'proposal-created',
        '1 · 返回摘要',
        '1 · 返回摘要',
        'skippedReason=proposal-only:proposal-created',
        'true',
        '无废弃回读',
      ],
      outcome: '计数 +1 · 只有提案',
      effect:
        '网关只报告创建提案，没有立即执行的回执。不能把计数当成生命周期改变或实际释放配额的证明。仍需查询提案决定及条目状态。',
      steps: [
        decide,
        act(
          'gone',
          '网关只创建提案',
          '同样调用 submit，内部返回 proposal-created。未走立即执行的 ID 刷新分支。',
          'evolve:282 evolve:290',
        ),
        reply(
          'deferred',
          '计数增加，跳过刷新',
          'deprecated 与 quotaChange.freed 仍各加一。skippedReason 保留只创建提案的原因。',
          'evolve:293 evolve:342 RecipeFreshnessRuntime:210 RecipeFreshnessRuntime:180 coreOut:188',
          'EvolveFreshness:114',
          '这个测试是更新提案 propose_evolution。它旁证跳过刷新，未直接断言废弃提案的两个计数。',
          true,
        ),
      ],
    },
    {
      id: 'executed',
      branch: 'gone',
      op: 'confirm_deprecation',
      label: '网关立即执行',
      values: [
        'confirm_deprecation',
        'immediately-executed',
        '1 · 返回摘要',
        '1 · 返回摘要',
        'degraded · 已申请刷新',
        'true',
        '网关报告执行，无仓储回读',
      ],
      outcome: '计数 +1 · 网关报告执行',
      effect:
        '网关报告已立即执行。示例向量刷新降级，检索可能仍旧。测试只模拟网关并核对摘要，没有读回真实生命周期或额度。',
      steps: [
        decide,
        reply(
          'gone',
          '网关报告立即执行',
          '同样调用 submit。立即执行时递增两项计数并把 ID 放入刷新集合，随后合并 freshness。',
          'evolve:282 evolve:284 evolve:341 coreOut:193',
          'EvolveFreshness:54 EvolveFreshness:58',
          '立即执行替身触发刷新。断言 deprecated=1 和降级，quotaChange.freed 依据源码。',
        ),
      ],
    },
  ],
};
export const walks = [search, job, guard, submit, dimension, evolution];
