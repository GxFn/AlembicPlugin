// 交付摘要只从已校验的统计、材料清单和浏览器回执派生，不在文章中另维护一套动态总数。
import { strict as assert } from 'node:assert';
import { readerHash } from './identity.mjs';
import { read, save } from './inventory.mjs';

const json = (p) => JSON.parse(read(p));
const coverage = json('plans/coverage.json');
const { total, direct, indirect, sourceOnly, linked } = coverage;
const previous = json('plans/history-1927413-browser.json');
const reports = json('plans/browser.json');
const atlas = json('dist/atlas.json');
const old = json('proof/compare/before.json');
assert.deepEqual(coverage, reports.coverage);
assert.equal(readerHash(), reports.readerHash);
const { docs, tools, journeys, edges, files, cases } = atlas;
const ops = tools.flatMap((t) => t.operations);
const count = (key) => ops.filter((o) => o.bound.startsWith(key)).length;
const stages = docs.flatMap((d) => d.routes).length;
const testRefs = new Set();
function visit(v) {
  if (!v || typeof v !== 'object') {
    return;
  }
  if (v.path && v.line && v.snippet) {
    testRefs.add(`${v.path}@${v.line}`);
  }
  for (const child of Object.values(v)) {
    visit(child);
  }
}
visit([docs, tools, journeys, cases]);
const runs = reports.runs
  .slice()
  .sort((a, b) => Number(b.size.split('x')[0]) - Number(a.size.split('x')[0]));
const vals = runs[0];
const source = json('plans/baseline.json');
const filename = '../static/AlembicPlugin-Atlas.html';
const url = (title, r) => `[${title}](${filename}#/${r})`;
const shots = Object.keys(reports.compare)
  .filter((k) => k.startsWith('before-'))
  .sort();
const links = shots.map((file) => {
  const tail = file.slice('before-'.length);
  const [, name, size] = tail.match(/^(.*)-(\d+x\d+)\.png$/);
  return `|${name}|${size}|[改前](../proof/compare/${file})|[改后](../proof/compare/after-${tail})|`;
});
const message = `# AlembicPlugin Atlas · 统一阅读与分支核验

以图谱提交 1927413 为起点。产品源码基线为 ${source.commit}，版本 ${source.version}。本轮变更仅涉及图谱目录。读者可直接打开${url('便携首页', 'home')}，或在当前服务使用下列站内路由。

## 先选一个问题

- **哪里给网络请求补超时？**　${url('业务主线', 'guide/journey')} → ${url('操作条件', 'tools/alembic_search?operation=search')} → ${url('引擎调用与断言', 'flow/11?branch=search&edge=R-11-engine')}。打开实际调用行与断言，点击「返回原图」。
- **为什么查不到规范？**　${url('普通缺库', 'flow/11?branch=missing&edge=R-11-project')}与${url('无活动发布路由', 'flow/11?branch=strict&edge=R-11-project')}都提前返回。处理器阶段标为跳过，两种公开结果不同。查看实现与诊断断言的不同范围。
- **请求属于谁？**　${url('请求与返回', 'flow/01')}、${url('项目定位文件图', 'files/07')}和${url('显式根被拒绝', 'flow/07?branch=rejected&edge=R-07-reject')}分别讲职责、导入与运行判定。
- **工作与任务何时结束？**　${url('工作开始', 'tools/alembic_work?phase=start')}、${url('工作收尾', 'tools/alembic_work?phase=finish')}、${url('启动作业', 'tools/alembic_job?op=bootstrap')}、${url('查作业', 'tools/alembic_job?op=status')}。
- **回执能说明多少？**　对照${url('规则未通过', 'cases/rule-failed')}、${url('知识待审', 'cases/still-pending')}、${url('质量失败后的进度', 'cases/retry')}与${url('仅产生废弃提案', 'flow/17?branch=deferred&edge=R-17-deferred')}。
- **想从台账回到业务？**　${url('证据台账', 'ledger')}的末尾提供三张可进入和返回的旅程卡。

## 历史与本轮的区别

首版已提供双宿主插图、四篇初读、三条业务旅程和文件画布。第二轮已分开 Search 装配与回包、Work 开始与结束、Job 启动与读取，也已区分源码、制品、安装与会话。保留 [1927413 交付](history-1927413-delivery.md)、[原始浏览器回执](history-1927413-browser.json)和[原截图](../proof/history-1927413/)。旧的 302 个专题关系和旅程步骤编号、2,340 个静态引用编号及 118 条文档路由仍在。

此次先用实际网页重现台账末尾的模板残留，并保存[改前数据](../proof/compare/before.json)。修复后以 DOM 文本、三张旅程卡、逐一进入和浏览器后退作为回归判据。新加条件选择、阶段导航、局部步骤、文件入口折叠、操作分支和来源往返。没有把其他项目的测试拼成一趟真实请求。Core 只到公开包接口，宿主是否应用建议仍需外部证据。

|核验口径|1927413|本轮|
|---|---:|---:|
|专题关系|265|${total}|
|直接断言|87|${direct}|
|间接证据|17|${indirect}|
|只定位源码|161|${sourceOnly}|
|有关联断言的关系|104|${linked}|

${direct} + ${indirect} = ${linked}。有关联断言的关系不全部属于直接覆盖。另有 ${sourceOnly} 条只确认了源码。口径来自 [coverage.json](coverage.json)。新增的关系记录技能清单、删除与刷新、初始化回读、预热管线、两类取消续页、旧计划读取拒绝和确认清理。没有增加产品 API。

## 可核对的范围

- ${docs.length} 个专题、${reports.runs[0].diagrams.length} 张图、${cases.length} 个情境、${journeys.flatMap((j) => j.items).length} 个业务交接。库存含 ${files.length} 个受控文件、${edges.length} 项静态引用和 ${testRefs.size} 个去重的源行锚点。
- ${tools.length} 份工具合同分为 ${ops.length} 个选项。其中 ${count('直接')} 项有直接断言、${count('间接')} 项只有间接证据、${count('仅源码')} 项只定位源码。操作表与专题关系是不同口径。参见[操作索引](operations.md)、[合同](contracts.json)、[条件路径](paths.json)。
- 23 张关系图共有 ${stages} 条条件路径。Search 原有的 18 个节点和 18 条关系保留在全图。1280×720 的原图只完整看到 3 个节点，改后顶部同时呈现四个阶段，局部窗口只画当前操作的关系。局部窗口显示的节点数不能拿来代替全图库存。
- 交互验收使用 ${reports.browser}。下表中的往返数包含每专题的关系图和文件图，以及普通和异常两种情境中各一次实现行和一次断言回查。

|窗口|图形视图|条件路径|操作选项|证据往返|台账旅程|主题|
|---|---:|---:|---:|---:|---:|---|
${runs.map((r) => `|${r.size}|${r.diagrams.length}|${r.reading.branches}|${r.reading.operations}|${r.reading.returned.length}|${r.reading.ledger.flatMap((l) => l.visited).length}|深色、浅色|`).join('\n')}

四组共 ${runs.reduce((n, r) => n + r.diagrams.length, 0)} 个默认视图。逐项检查默认节点完整可见、文字边界、几何碰撞和箭头。每组展开核对 ${vals.diagrams.reduce((n, r) => n + (r.expanded || 0), 0)} 条专题关系与文件引用的端点，另检查全部 ${vals.diagrams.reduce((n, r) => n + (r.full || 0), 0)} 项专题文件图直接依赖的数量，跨页有重复。正常与异常行程走通「条件 → 图 → 实现 → 断言 → 原图」，含刷新、筛选条件、焦点、缩放和滚动恢复。深浅主题均复查七个样板及台账往返，逐条分支检查在默认主题执行。详见[新回执](browser.json)。

## 同尺寸截图

|页面|窗口|改前|改后|
|---|---|---|---|
${links.join('\n')}

[浅色对照](../proof/compare/after-flow-11-light-865x900.png) · [严格路由分支](../proof/compare/after-strict-390x844.png) · [全部对照](../proof/compare/) · [逐图台账](review.md) · [逐边断言](assertions.md) · [核验方法](method.md)

## 复核命令与限制

在子项目内依次执行 npm run typecheck、node scripts/stage.mjs、npm run review、npm run browser、npm run check:structure、npm run check:current、npm run check:diagrams、npm run build 与 npm run check。图谱构建同时生成单文件 HTML，离线检查从严格分支打开源码再返回，外部请求计数为 ${reports.offline.externalRequests}。检查器核对文件、声明、符号、输入枚举、路径、回执和截图散列。node scripts/delivery.mjs 从当前数据刷新本摘要。

浏览器演练只验证阅读器和链接。没有执行真实产品测试或业务写入，没有激活插件、请求模型、改动缓存、发布或推送。小屏由 Chromium 模拟，未覆盖全部浏览器和实体手机。历史名称快照为 ${atlas.observed.date} 的 ${atlas.observed.names.length} 项，缺少代码提交与加载进程的对应证据。已有构建与安装目录均声明 ${tools.length} 项，不能由此证明任何新会话的工具面。详见${url('制品与会话', 'topic/22')}和[问题登记](issues.md)。
`;
assert(previous.baseline === reports.baseline);
assert(old.length === shots.length);
save('plans/delivery.md', message);
