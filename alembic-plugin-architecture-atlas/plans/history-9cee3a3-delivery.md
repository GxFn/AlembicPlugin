# AlembicPlugin Atlas · 统一阅读与分支核验

以图谱提交 1927413 为起点。产品源码基线为 7bcae635c20ff18cce41d462e2f472e429bb2e01，版本 0.3.0。本轮变更仅涉及图谱目录。读者可直接打开[便携首页](../static/AlembicPlugin-Atlas.html#/home)，或在当前服务使用下列站内路由。

## 先选一个问题

- **哪里给网络请求补超时？**　[业务主线](../static/AlembicPlugin-Atlas.html#/guide/journey) → [操作条件](../static/AlembicPlugin-Atlas.html#/tools/alembic_search?operation=search) → [引擎调用与断言](../static/AlembicPlugin-Atlas.html#/flow/11?branch=search&edge=R-11-engine)。打开实际调用行与断言，点击「返回原图」。
- **为什么查不到规范？**　[普通缺库](../static/AlembicPlugin-Atlas.html#/flow/11?branch=missing&edge=R-11-project)与[无活动发布路由](../static/AlembicPlugin-Atlas.html#/flow/11?branch=strict&edge=R-11-project)都提前返回。处理器阶段标为跳过，两种公开结果不同。查看实现与诊断断言的不同范围。
- **请求属于谁？**　[请求与返回](../static/AlembicPlugin-Atlas.html#/flow/01)、[项目定位文件图](../static/AlembicPlugin-Atlas.html#/files/07)和[显式根被拒绝](../static/AlembicPlugin-Atlas.html#/flow/07?branch=rejected&edge=R-07-reject)分别讲职责、导入与运行判定。
- **工作与任务何时结束？**　[工作开始](../static/AlembicPlugin-Atlas.html#/tools/alembic_work?phase=start)、[工作收尾](../static/AlembicPlugin-Atlas.html#/tools/alembic_work?phase=finish)、[启动作业](../static/AlembicPlugin-Atlas.html#/tools/alembic_job?op=bootstrap)、[查作业](../static/AlembicPlugin-Atlas.html#/tools/alembic_job?op=status)。
- **回执能说明多少？**　对照[规则未通过](../static/AlembicPlugin-Atlas.html#/cases/rule-failed)、[知识待审](../static/AlembicPlugin-Atlas.html#/cases/still-pending)、[质量失败后的进度](../static/AlembicPlugin-Atlas.html#/cases/retry)与[仅产生废弃提案](../static/AlembicPlugin-Atlas.html#/flow/17?branch=deferred&edge=R-17-deferred)。
- **想从台账回到业务？**　[证据台账](../static/AlembicPlugin-Atlas.html#/ledger)的末尾提供三张可进入和返回的旅程卡。

## 历史与本轮的区别

首版已提供双宿主插图、四篇初读、三条业务旅程和文件画布。第二轮已分开 Search 装配与回包、Work 开始与结束、Job 启动与读取，也已区分源码、制品、安装与会话。保留 [1927413 交付](history-1927413-delivery.md)、[原始浏览器回执](history-1927413-browser.json)和[原截图](../proof/history-1927413/)。旧的 302 个专题关系和旅程步骤编号、2,340 个静态引用编号及 118 条文档路由仍在。

此次先用实际网页重现台账末尾的模板残留，并保存[改前数据](../proof/compare/before.json)。修复后以 DOM 文本、三张旅程卡、逐一进入和浏览器后退作为回归判据。新加条件选择、阶段导航、局部步骤、文件入口折叠、操作分支和来源往返。没有把其他项目的测试拼成一趟真实请求。Core 只到公开包接口，宿主是否应用建议仍需外部证据。

|核验口径|1927413|本轮|
|---|---:|---:|
|专题关系|265|277|
|直接断言|87|92|
|间接证据|17|18|
|只定位源码|161|167|
|有关联断言的关系|104|110|

92 + 18 = 110。有关联断言的关系不全部属于直接覆盖。另有 167 条只确认了源码。口径来自 [coverage.json](coverage.json)。新增的关系记录技能清单、删除与刷新、初始化回读、预热管线、两类取消续页、旧计划读取拒绝和确认清理。没有增加产品 API。

## 可核对的范围

- 23 个专题、49 张图、23 个情境、37 个业务交接。库存含 570 个受控文件、2340 项静态引用和 890 个去重的源行锚点。
- 19 份工具合同分为 63 个选项。其中 37 项有直接断言、17 项只有间接证据、9 项只定位源码。操作表与专题关系是不同口径。参见[操作索引](operations.md)、[合同](contracts.json)、[条件路径](paths.json)。
- 23 张关系图共有 130 条条件路径。Search 原有的 18 个节点和 18 条关系保留在全图。1280×720 的原图只完整看到 3 个节点，改后顶部同时呈现四个阶段，局部窗口只画当前操作的关系。局部窗口显示的节点数不能拿来代替全图库存。
- 交互验收使用 Chromium 158.0.8127.109。下表中的往返数包含每专题的关系图和文件图，以及普通和异常两种情境中各一次实现行和一次断言回查。

|窗口|图形视图|条件路径|操作选项|证据往返|台账旅程|主题|
|---|---:|---:|---:|---:|---:|---|
|1440x900|49|130|63|50|6|深色、浅色|
|1280x720|49|130|63|50|6|深色、浅色|
|865x900|49|130|63|50|6|深色、浅色|
|390x844|49|130|63|50|6|深色、浅色|

四组共 196 个默认视图。逐项检查默认节点完整可见、文字边界、几何碰撞和箭头。每组展开核对 556 条专题关系与文件引用的端点，另检查全部 1506 项专题文件图直接依赖的数量，跨页有重复。正常与异常行程走通「条件 → 图 → 实现 → 断言 → 原图」，含刷新、筛选条件、焦点、缩放和滚动恢复。深浅主题均复查七个样板及台账往返，逐条分支检查在默认主题执行。详见[新回执](browser.json)。

## 同尺寸截图

|页面|窗口|改前|改后|
|---|---|---|---|
|files-07|1280x720|[改前](../proof/compare/before-files-07-1280x720.png)|[改后](../proof/compare/after-files-07-1280x720.png)|
|files-07|1440x900|[改前](../proof/compare/before-files-07-1440x900.png)|[改后](../proof/compare/after-files-07-1440x900.png)|
|files-07|390x844|[改前](../proof/compare/before-files-07-390x844.png)|[改后](../proof/compare/after-files-07-390x844.png)|
|files-07|865x900|[改前](../proof/compare/before-files-07-865x900.png)|[改后](../proof/compare/after-files-07-865x900.png)|
|flow-01|1280x720|[改前](../proof/compare/before-flow-01-1280x720.png)|[改后](../proof/compare/after-flow-01-1280x720.png)|
|flow-01|1440x900|[改前](../proof/compare/before-flow-01-1440x900.png)|[改后](../proof/compare/after-flow-01-1440x900.png)|
|flow-01|390x844|[改前](../proof/compare/before-flow-01-390x844.png)|[改后](../proof/compare/after-flow-01-390x844.png)|
|flow-01|865x900|[改前](../proof/compare/before-flow-01-865x900.png)|[改后](../proof/compare/after-flow-01-865x900.png)|
|flow-11|1280x720|[改前](../proof/compare/before-flow-11-1280x720.png)|[改后](../proof/compare/after-flow-11-1280x720.png)|
|flow-11|1440x900|[改前](../proof/compare/before-flow-11-1440x900.png)|[改后](../proof/compare/after-flow-11-1440x900.png)|
|flow-11|390x844|[改前](../proof/compare/before-flow-11-390x844.png)|[改后](../proof/compare/after-flow-11-390x844.png)|
|flow-11|865x900|[改前](../proof/compare/before-flow-11-865x900.png)|[改后](../proof/compare/after-flow-11-865x900.png)|
|ledger|1280x720|[改前](../proof/compare/before-ledger-1280x720.png)|[改后](../proof/compare/after-ledger-1280x720.png)|
|ledger|1440x900|[改前](../proof/compare/before-ledger-1440x900.png)|[改后](../proof/compare/after-ledger-1440x900.png)|
|ledger|390x844|[改前](../proof/compare/before-ledger-390x844.png)|[改后](../proof/compare/after-ledger-390x844.png)|
|ledger|865x900|[改前](../proof/compare/before-ledger-865x900.png)|[改后](../proof/compare/after-ledger-865x900.png)|
|tools-alembic_job|1280x720|[改前](../proof/compare/before-tools-alembic_job-1280x720.png)|[改后](../proof/compare/after-tools-alembic_job-1280x720.png)|
|tools-alembic_job|1440x900|[改前](../proof/compare/before-tools-alembic_job-1440x900.png)|[改后](../proof/compare/after-tools-alembic_job-1440x900.png)|
|tools-alembic_job|390x844|[改前](../proof/compare/before-tools-alembic_job-390x844.png)|[改后](../proof/compare/after-tools-alembic_job-390x844.png)|
|tools-alembic_job|865x900|[改前](../proof/compare/before-tools-alembic_job-865x900.png)|[改后](../proof/compare/after-tools-alembic_job-865x900.png)|
|tools-alembic_search|1280x720|[改前](../proof/compare/before-tools-alembic_search-1280x720.png)|[改后](../proof/compare/after-tools-alembic_search-1280x720.png)|
|tools-alembic_search|1440x900|[改前](../proof/compare/before-tools-alembic_search-1440x900.png)|[改后](../proof/compare/after-tools-alembic_search-1440x900.png)|
|tools-alembic_search|390x844|[改前](../proof/compare/before-tools-alembic_search-390x844.png)|[改后](../proof/compare/after-tools-alembic_search-390x844.png)|
|tools-alembic_search|865x900|[改前](../proof/compare/before-tools-alembic_search-865x900.png)|[改后](../proof/compare/after-tools-alembic_search-865x900.png)|
|tools-alembic_work|1280x720|[改前](../proof/compare/before-tools-alembic_work-1280x720.png)|[改后](../proof/compare/after-tools-alembic_work-1280x720.png)|
|tools-alembic_work|1440x900|[改前](../proof/compare/before-tools-alembic_work-1440x900.png)|[改后](../proof/compare/after-tools-alembic_work-1440x900.png)|
|tools-alembic_work|390x844|[改前](../proof/compare/before-tools-alembic_work-390x844.png)|[改后](../proof/compare/after-tools-alembic_work-390x844.png)|
|tools-alembic_work|865x900|[改前](../proof/compare/before-tools-alembic_work-865x900.png)|[改后](../proof/compare/after-tools-alembic_work-865x900.png)|

[浅色对照](../proof/compare/after-flow-11-light-865x900.png) · [严格路由分支](../proof/compare/after-strict-390x844.png) · [全部对照](../proof/compare/) · [逐图台账](review.md) · [逐边断言](assertions.md) · [核验方法](method.md)

## 复核命令与限制

在子项目内依次执行 npm run typecheck、node scripts/stage.mjs、npm run review、npm run browser、npm run check:structure、npm run check:current、npm run check:diagrams、npm run build 与 npm run check。图谱构建同时生成单文件 HTML，离线检查从严格分支打开源码再返回，外部请求计数为 0。检查器核对文件、声明、符号、输入枚举、路径、回执和截图散列。node scripts/delivery.mjs 从当前数据刷新本摘要。

浏览器演练只验证阅读器和链接。没有执行真实产品测试或业务写入，没有激活插件、请求模型、改动缓存、发布或推送。小屏由 Chromium 模拟，未覆盖全部浏览器和实体手机。历史名称快照为 2026-12-12 的 18 项，缺少代码提交与加载进程的对应证据。已有构建与安装目录均声明 19 项，不能由此证明任何新会话的工具面。详见[制品与会话](../static/AlembicPlugin-Atlas.html#/topic/22)和[问题登记](issues.md)。
