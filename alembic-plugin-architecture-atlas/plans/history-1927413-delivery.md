# 历史交付 · 1927413 · 统计与截图属于第二轮

核验日期 2026-12-12。插件基线为 `7bcae635c20ff18cce41d462e2f472e429bb2e01`，版本 0.3.0，初始工作树干净。交付限于 alembic-plugin-architecture-atlas 目录，使用独立 npm 包、依赖锁、静态服务和校验程序。产品来源提交和承载图谱的文档提交是两个身份。

## 可直接阅读

[首页](../static/AlembicPlugin-Atlas.html#/home) · [双宿主](../static/AlembicPlugin-Atlas.html#/topic/02) · [工具目录](../static/AlembicPlugin-Atlas.html#/tools) · [业务主线](../static/AlembicPlugin-Atlas.html#/guide/journey) · [文件依赖](../static/AlembicPlugin-Atlas.html#/files/11) · [Search 到 Core](../static/AlembicPlugin-Atlas.html#/flow/11?edge=R-11-engine) · [情境对照](../static/AlembicPlugin-Atlas.html#/cases) · [同版差异](../static/AlembicPlugin-Atlas.html#/topic/22)

|材料|数量和证据|
|---|---|
|阅读条目|118 项，包含 4 篇初读、23 篇专题、23 张专题关系图、23 张文件图、3 条交接旅程、19 份工具合同和 23 个情境。|
|库存|570 个受控文件、419 个 TypeScript 文件。lib 下 198 个 TypeScript 文件，其中 host-runtime 78、recipe-pipeline 41、service 47。主 bin 入口 1 个，插件资产 36 个，scripts 受控文件 40 个。|
|产品测试|库存有 186 个 unit 和 26 个 integration 的 .test.ts 文件。测试材料用于核对断言，未运行产品测试。|
|关系|静态扫描 458 个代码文件、5,242 个定义记录、2,340 条直接引用。512 条指向 Core 的导入或导出声明，覆盖 36 个包入口。另有 265 条专题关系和 37 次业务交接。|
|证据|727 个去重行锚点，另有成员使用位置、每页指纹、受控文件散列、逐图和逐文件索引。详见[方法与口径](method.md)。|

## 第二轮代码复核

以首版 `c4def8e` 为对照。三组并行审阅分别覆盖宿主与 MCP、公开读取与 Guard、计划与知识生产。另行复核产品边界、恢复与错误处理、制品和测试路径。复核时保留首版 175 个关系及交接编号，修正其引用或解释。产品源码基线未移动。

|问题|本轮核到的实现|跳转|
|---|---|---|
|Search 在哪里变成 MCP 结果|普通结果由处理器的专用封装函数生成，外层识别已有结果。缺库等提前返回才需要按工具投影|[调用图](../static/AlembicPlugin-Atlas.html#/flow/11?edge=R-11-pack)|
|状态 ready 是否等于代码合规|文件审查可正常执行并报告 failed。要同时看规则结论与覆盖|[情境](../static/AlembicPlugin-Atlas.html#/cases/rule-failed)|
|提交后知识是否已生效|集成测试对同一条目检查检索材料就绪和持久化 pending|[创建与就绪](../static/AlembicPlugin-Atlas.html#/flow/15?edge=R-15-ready)|
|质量失败能否直接重发整批|维度标记可能已更新。重试还可能负责首次成功同步|[失败分支](../static/AlembicPlugin-Atlas.html#/flow/16?edge=R-16-failed)|
|安装探针是否同时验证了真实服务|启动器探针有临时替身。独立包验证有回退条件。stdio 冒烟直接运行解包入口，且可跳过|[验收](../static/AlembicPlugin-Atlas.html#/topic/23)|

265 条专题关系中，87 条关联直接断言，17 条关联间接断言，另 161 条按源码定位，未绑定专项断言。该计数表明图谱收录的证据范围，不表示全库测试覆盖率。见[逐关系断言表](assertions.md)。

## 建议的复核路线

- **首次阅读**　从日常编码旅程第 7 步读返回的实际模式。再选「搜到规则却不适用于本文件」情境，核对覆盖范围和可采用规则。超时是教学案例，没有编造本仓库的团队时长或真实改动。
- **架构审阅**　从两份清单、启动器和适配器追到 stdio。检查本地控制、只读执行器、可写容器三条分支。文件图保留真实导入，时序图保留角色选择，Core 到包出口为止。插件未引入独立 AlembicAgent 执行引擎。
- **源码维护**　以 I-90a6374627 查看 SearchEngine 导入、构造和使用行，再以 R-11-engine 查看 handler 中的实际调用。检索服务通过容器注入，不能仅从 handler 的直接导入推出缺少 Core 调用。修改事实前先读[审阅台账](review.md)与[问题登记](issues.md)。

## 设计对照与实看记录

在内置浏览器访问 Wakeflow 的首页、四篇初读、基础/总体/宿主三个文件图和注册调用页共 9 页。采用独立首页、深色点阵、悬浮式层板、正文折叠导航、图与表定位和渐进阅读。首页双入口对应两套清单，板块是职责导航，并不宣称每一条调用都经过所有服务。

先实现 02 和 11 两份样板，在浏览器检查首页、双宿主正文、依赖图和 Search 步进，再展开其余专题。以 ELK 正交分层布局配合 SVG 和 D3 缩放，避免重新解释布局返回的折点。真实浏览器缩览人工查看全部 49 图的关系结构与走线，另对桌面、平板及手机重点页面作原尺寸检查。发现并修正扩展名孤行、键盘选择 SVG 无响应、同名双启动器标签和类型边辨识问题。长链和高连接度全图为观察整体保留缩放，精读请用入口概览、选中关系或局部查找。

## 验收

|窗口|图形入口|额外展开全量依赖|结果|
|---|---:|---:|---|
|1280 × 720|49|23|通过|
|1440 × 900|49|23|通过|
|865 × 880|49|23|通过|
|390 × 844|49|23|通过|

实际 Chromium 158.0.8127.109。每个窗口 133 次路由访问，含重复访问和交互回查。196 个默认图形视图逐项核对几何、节点碰撞、标签界限、可见节点、边和字号。默认视图最小 SVG 字号为 12 CSS 像素。每种尺寸还比对了 279 条文件概览引用与 265 条专题关系的实际 SVG 端点，四组都未发现方向或身份不符。每组另展开 23 张文件全图，核对总计 1,506 条直接引用（按专题重复计入）。交互覆盖三条时序全部步骤、键盘、工具筛选、情境搜索与后退、全局符号搜索、收藏、主题、专注、图表双向定位、源码使用行、相邻、上下游、全屏、缩放、重排和深链接。检测没有出现脚本异常。抽查截图与自动判据分别留存，不把人工抽查视为逐像素证明。

- [检索职责图](../proof/history-1927413/ownership-1440x900.png) · [窄屏往返](../proof/history-1927413/ownership-390x844.png) · [源码定位](../proof/history-1927413/evidence-1440x900.png)
- [首页](../proof/history-1927413/home-1440x900.png) · [双宿主文件画布](../proof/history-1927413/imports-1440x900.png) · [Search 调用](../proof/history-1927413/search-1280x720.png) · [MCP 工具](../proof/history-1927413/tools-865x880.png)
- [业务时序](../proof/history-1927413/journey-1440x900.png) · [手机步骤](../proof/history-1927413/journey-390x844.png) · [浅色正文](../proof/history-1927413/light-865x880.png) · [全部 17 张截图](../proof/history-1927413/)
- [逐图浏览器回执](history-1927413-browser.json) · [逐文档进度](progress.md) · [元数据](documents.json) · [关系](relations.json) · [工具合同](contracts.json)

初版已在独立目录完成 npm ci 与 npm run dev。第二轮复用现有依赖与服务，执行 npm run typecheck、npm run review、npm run browser、npm run check:structure、npm run check:current、npm run check:diagrams、npm run build 和 npm run check，结果均通过。只检查图谱及其引用资料。服务仅开放回环地址。命令和更新方式见 [README](../README.md)。

## 未验证的边界

产品和其他仓库保持只读。没有安装、激活、更新、缓存同步、构建或发布 Alembic 插件，没有初始化真实知识库，没有业务 MCP 调用。未在真实 Codex 与 Claude Code 中并跑请求。未以此证明状态持久化、网络取消、发布质量或新会话加载成功。小屏为浏览器视口模拟，未在物理手机及每一种浏览器引擎运行。静态图不推断运行时拼接的模块、可达性或完整动态调用栈。

已有构建清单提交 d61a11a 与基线不同。已有 dist 和缓存都声明 19 项，入口散列不同。缓存里 lifecycle 为 admin 且默认为 agent，宿主可见名称采样为 18 项。缺少运行进程与缓存的强关联，不能从名称差异断言某一份缓存即会话的实际加载文件。建议下一次**独立的插件发行验收**把制品内容、宿主加载证据和工具清单关联起来。其他观察见 [13 项问题登记](issues.md)。
