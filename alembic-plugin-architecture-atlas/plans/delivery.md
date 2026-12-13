# 一次 MCP 调用到底做到了哪一步？

2026-12-13 · 本轮在图谱 9cee3a3 上增加[业务推演](../static/AlembicPlugin-Atlas.html#/flows)。产品基线 7bcae635c20ff18cce41d462e2f472e429bb2e01，版本 0.3.0。只读样例没有调用插件。每组独立，从请求、路由与处理、插件返回读到业务结果。选中步骤可直接查实现、断言与操作合同。

|推演|先看哪一步|
|---|---|
|[严格发布无路由与引擎异常](../static/AlembicPlugin-Atlas.html#/flows/search/strict/R-11-offline?against=error&proof=test)|前者在装配前返回 blocked，后者已经调用引擎。可再切到成功查询。|
|[读取已有作业与发起重扫](../static/AlembicPlugin-Atlas.html#/flows/job/rescan/R-08-start?against=status&proof=source)|观察 op 对额外参数和处理器的影响。工作流返回后才写入终态。|
|[工具可用与规则结论](../static/AlembicPlugin-Atlas.html#/flows/guard/failed/R-12-status?against=passed&proof=test)|工具状态都是 ready，分别查看 guard.verdict 和 violations。|
|[检索准备度与待审条目](../static/AlembicPlugin-Atlas.html#/flows/submit/pending/R-15-ready?against=quality&proof=test)|按 ID 另行读回生命周期。对照内容拒绝后零次生产调用。|
|[进度改变与质量拒绝](../static/AlembicPlugin-Atlas.html#/flows/dimension/failed/R-16-failed?against=retry&proof=test)|同一会话中标记可能先改变。重试时仍需完成首次同步。|
|[提案与立即执行](../static/AlembicPlugin-Atlas.html#/flows/evolve/proposal/R-17-deferred?against=executed&proof=source)|计数相同，网关结果与刷新明细不同。|

## 新增与沿用

- 新增 6 组、20 个情境、95 个可选步骤，复用 44 条专题关系。在逐步核读中，25 步有直接断言，18 步仅间接，52 步仅源码。步骤跨情境重复，涉及 59 个去重断言行。没有执行产品测试。参见[逐步依据](walks.md)与[判断方法](method.md)。
- 保留 23 个专题、3 条业务旅程、23 个原情境、19 份工具合同和 63 个操作视图。原有 130 条条件路径全部保留，在第 11 专题补引擎异常，第 15 专题补内容拒绝，共 132 条。Search 的四阶段和原有六个条件继续可选。
- 专题关系仍为 277 条。92 条直接、18 条间接、167 条仅源码，合计 110 条有关联断言。操作视图独立统计，37 直接、17 间接、9 仅源码。见[关系覆盖](coverage.json)、[操作依据](operations.md)、[条件路径](paths.json)。
- 登记 124 个文档视图、570 个受控文件、2340 项静态引用、986 个去重源码和测试行锚点。图谱首页保留原情境对照，增加独立推演。第 07 专题可从显式根被拒开始阅读。

## 浏览器回执

Chromium 158.0.8127.109。每个尺寸逐项核对当前情境、首处分歧、终止关系、结果字段、证据、指定操作和原图高亮。深色逐例核对，同组任意两例交换左右各计一次有序组合。浅色按组检查互换与回包。下表的推演往返只计每例一次断言、操作合同和原图，不包含独立的刷新、后退和离线试验。

|尺寸|情境|步骤|有序组合|推演往返|主题|原图|条件|操作|原有证据往返|
|---|---:|---:|---:|---:|---|---:|---:|---:|---:|
|1440x900|20|95|66|60|深浅|49|132|63|50|
|1280x720|20|95|66|60|深浅|49|132|63|50|
|865x900|20|95|66|60|深浅|49|132|63|50|
|390x844|20|95|66|60|深浅|49|132|63|50|

196 次原图默认视图检查。每个尺寸遍历 556 条展开关系端点。[便携阅读器](../static/AlembicPlugin-Atlas.html#/flows/search)断网打开，严格路由样例与引擎异常对照，从断言、合同、原图返回并刷新。HTTP 外部请求 0 次。[本轮回执](browser.json) · [逐图台账](review.md) · [逐边断言](assertions.md)。

首次全量回归发现首页原情境入口缺失，已并排恢复两个入口，沿用旧测试重新验收。复制地址只核对传给浏览器的文本，未更改系统剪贴板。

## 本轮截图与历史

[assertion-1280x720](../proof/walk-assertion-1280x720.png) · [assertion-390x844](../proof/walk-assertion-390x844.png) · [compare-1280x720](../proof/walk-compare-1280x720.png) · [compare-390x844](../proof/walk-compare-390x844.png) · [guard-dark-1440x900](../proof/walk-guard-dark-1440x900.png) · [guard-dark-390x844](../proof/walk-guard-dark-390x844.png) · [guard-light-1440x900](../proof/walk-guard-light-1440x900.png) · [guard-light-390x844](../proof/walk-guard-light-390x844.png) · [job-dark-1440x900](../proof/walk-job-dark-1440x900.png) · [job-dark-390x844](../proof/walk-job-dark-390x844.png) · [search-dark-1440x900](../proof/walk-search-dark-1440x900.png) · [search-dark-390x844](../proof/walk-search-dark-390x844.png) · [search-light-1440x900](../proof/walk-search-light-1440x900.png) · [search-light-390x844](../proof/walk-search-light-390x844.png)

|首页|9cee3a3|本轮|
|---|---|---|
|1440x900|[原页面](../proof/history-9cee3a3/home-1440x900.png)|[新页面](../proof/home-1440x900.png)|
|1280x720|[原页面](../proof/history-9cee3a3/home-1280x720.png)|[新页面](../proof/home-1280x720.png)|
|865x900|[原页面](../proof/history-9cee3a3/home-865x900.png)|[新页面](../proof/home-865x900.png)|
|390x844|[原页面](../proof/history-9cee3a3/home-390x844.png)|[新页面](../proof/home-390x844.png)|

[9cee3a3 说明](history-9cee3a3-delivery.md) · [浏览器记录](history-9cee3a3-browser.json) · [图表台账](history-9cee3a3-review.md) · [原截图](../proof/history-9cee3a3/) · [1927413 记录](history-1927413-browser.json)

<details><summary>原有图表对照（历史起点 1927413）</summary>

|页面|窗口|历史|当前|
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

</details>

## 复核与边界

在 Atlas 子目录执行 npm run typecheck、node scripts/stage.mjs、npm run review、npm run browser、node scripts/gallery.mjs、npm run check:structure、npm run check:current、npm run check:diagrams、npm run build、npm run check、node scripts/delivery.mjs 及 git diff --check。单文件版复用相同数据和阅读器。回执绑定内容、阅读器、测试脚本和截图散列。

仍缺普通引擎异常触发到客户端回包的贯通测试。Guard 夹具直接核对嵌套结论，ready 映射来自源码。废弃提案的计数和维度质量失败的适用范围见[问题 P15、P16](issues.md)。不据网关摘要追认实际生命周期变化，不将内存进度视为持久化证明。独立夹具没有拼接成一次运行。

没有执行插件、模型、产品测试、真实业务写入、安装或发布。Chromium 窄屏模拟不验证实体手机。[专题 22](../static/AlembicPlugin-Atlas.html#/topic/22) 保留 2026-12-12 的 18 项会话采样，缺少与当前加载进程的对应证据。本轮只改 Atlas，按授权不提交、不推送。
