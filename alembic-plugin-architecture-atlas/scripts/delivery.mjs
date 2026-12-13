// 交付摘要只从已校验的统计、材料清单和浏览器回执派生，不在文章中另维护一套动态总数。

import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { readerHash } from './identity.mjs';
import { read, save, sha } from './inventory.mjs';

const json = (p) => JSON.parse(read(p));
const coverage = json('plans/coverage.json');
const { total, direct, indirect, sourceOnly, linked } = coverage;
const previous = json('plans/history-9cee3a3-browser.json');
const reports = json('plans/browser.json');
const atlas = json('dist/atlas.json');
const old = json('proof/compare/before.json');
assert.deepEqual(coverage, reports.coverage);
assert.equal(readerHash(), reports.readerHash);
const { docs, tools, journeys, edges, files, cases, walks } = atlas;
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
visit([docs, tools, journeys, cases, walks]);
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

const variants = walks.flatMap((g) => g.cases);
const steps = variants.flatMap((c) => c.steps);
const checked = new Set(steps.flatMap((s) => s.checks.map((r) => `${r.path}:${r.line}`)));
const level = (name) => steps.filter((s) => s.level === name).length;
const documents = json('plans/documents.json');
assert.equal(previous.baseline, reports.baseline);
assert.equal(old.length, shots.length);
for (const [dir, hashes] of [
  ['', previous.screens],
  ['compare/', previous.compare],
]) {
  for (const [file, hash] of Object.entries(hashes)) {
    assert.equal(sha(readFileSync(`proof/history-9cee3a3/${dir}${file}`)), hash, file);
  }
}
const images = (prefix) =>
  Object.keys(reports.screens)
    .filter((name) => name.startsWith(prefix))
    .sort()
    .map((name) => `[${name.slice(prefix.length, -4)}](../proof/${name})`)
    .join(' · ');
const samples = [
  [
    'search/strict/R-11-offline?against=error&proof=test',
    '严格发布无路由与引擎异常',
    '前者在装配前返回 blocked，后者已经调用引擎。可再切到成功查询。',
  ],
  [
    'job/rescan/R-08-start?against=status&proof=source',
    '读取已有作业与发起重扫',
    '观察 op 对额外参数和处理器的影响。工作流返回后才写入终态。',
  ],
  [
    'guard/failed/R-12-status?against=passed&proof=test',
    '工具可用与规则结论',
    '工具状态都是 ready，分别查看 guard.verdict 和 violations。',
  ],
  [
    'submit/pending/R-15-ready?against=quality&proof=test',
    '检索准备度与待审条目',
    '按 ID 另行读回生命周期。对照内容拒绝后零次生产调用。',
  ],
  [
    'dimension/failed/R-16-failed?against=retry&proof=test',
    '进度改变与质量拒绝',
    '同一会话中标记可能先改变。重试时仍需完成首次同步。',
  ],
  [
    'evolve/proposal/R-17-deferred?against=executed&proof=source',
    '提案与立即执行',
    '计数相同，网关结果与刷新明细不同。',
  ],
];
const message = `# 一次 MCP 调用到底做到了哪一步？

${reports.date} · 本轮在图谱 9cee3a3 上增加${url('业务推演', 'flows')}。产品基线 ${source.commit}，版本 ${source.version}。只读样例没有调用插件。每组独立，从请求、路由与处理、插件返回读到业务结果。选中步骤可直接查实现、断言与操作合同。

|推演|先看哪一步|
|---|---|
${samples.map(([route, title, description]) => `|${url(title, `flows/${route}`)}|${description}|`).join('\n')}

## 新增与沿用

- 新增 ${walks.length} 组、${variants.length} 个情境、${steps.length} 个可选步骤，复用 ${new Set(steps.map((s) => s.id)).size} 条专题关系。在逐步核读中，${level('直接断言')} 步有直接断言，${level('间接证据')} 步仅间接，${level('仅源码')} 步仅源码。步骤跨情境重复，涉及 ${checked.size} 个去重断言行。没有执行产品测试。参见[逐步依据](walks.md)与[判断方法](method.md)。
- 保留 ${docs.length} 个专题、${journeys.length} 条业务旅程、${cases.length} 个原情境、${tools.length} 份工具合同和 ${ops.length} 个操作视图。原有 ${previous.runs[0].reading.branches} 条条件路径全部保留，在第 11 专题补引擎异常，第 15 专题补内容拒绝，共 ${stages} 条。Search 的四阶段和原有六个条件继续可选。
- 专题关系仍为 ${total} 条。${direct} 条直接、${indirect} 条间接、${sourceOnly} 条仅源码，合计 ${linked} 条有关联断言。操作视图独立统计，${count('直接')} 直接、${count('间接')} 间接、${count('仅源码')} 仅源码。见[关系覆盖](coverage.json)、[操作依据](operations.md)、[条件路径](paths.json)。
- 登记 ${documents.length} 个文档视图、${files.length} 个受控文件、${edges.length} 项静态引用、${testRefs.size} 个去重源码和测试行锚点。图谱首页保留原情境对照，增加独立推演。第 07 专题可从显式根被拒开始阅读。

## 浏览器回执

${reports.browser}。每个尺寸逐项核对当前情境、首处分歧、终止关系、结果字段、证据、指定操作和原图高亮。深色逐例核对，同组任意两例交换左右各计一次有序组合。浅色按组检查互换与回包。下表的推演往返只计每例一次断言、操作合同和原图，不包含独立的刷新、后退和离线试验。

|尺寸|情境|步骤|有序组合|推演往返|主题|原图|条件|操作|原有证据往返|
|---|---:|---:|---:|---:|---|---:|---:|---:|---:|
${runs.map((r) => `|${r.size}|${r.walks.cases.length}|${r.walks.steps}|${r.walks.comparisonPairs}|${r.walks.returns}|深浅|${r.diagrams.length}|${r.reading.branches}|${r.reading.operations}|${r.reading.returned.length}|`).join('\n')}

${runs.reduce((n, r) => n + r.diagrams.length, 0)} 次原图默认视图检查。每个尺寸遍历 ${vals.diagrams.reduce((n, d) => n + (d.expanded || 0), 0)} 条展开关系端点。${url('便携阅读器', 'flows/search')}断网打开，严格路由样例与引擎异常对照，从断言、合同、原图返回并刷新。HTTP 外部请求 ${reports.offline.externalRequests} 次。[本轮回执](browser.json) · [逐图台账](review.md) · [逐边断言](assertions.md)。

首次全量回归发现首页原情境入口缺失，已并排恢复两个入口，沿用旧测试重新验收。复制地址只核对传给浏览器的文本，未更改系统剪贴板。

## 本轮截图与历史

${images('walk-')}

|首页|9cee3a3|本轮|
|---|---|---|
${runs.map((r) => `|${r.size}|[原页面](../proof/history-9cee3a3/home-${r.size}.png)|[新页面](../proof/home-${r.size}.png)|`).join('\n')}

[9cee3a3 说明](history-9cee3a3-delivery.md) · [浏览器记录](history-9cee3a3-browser.json) · [图表台账](history-9cee3a3-review.md) · [原截图](../proof/history-9cee3a3/) · [1927413 记录](history-1927413-browser.json)

<details><summary>原有图表对照（历史起点 1927413）</summary>

|页面|窗口|历史|当前|
|---|---|---|---|
${links.join('\n')}

</details>

## 复核与边界

在 Atlas 子目录执行 npm run typecheck、node scripts/stage.mjs、npm run review、npm run browser、node scripts/gallery.mjs、npm run check:structure、npm run check:current、npm run check:diagrams、npm run build、npm run check、node scripts/delivery.mjs 及 git diff --check。单文件版复用相同数据和阅读器。回执绑定内容、阅读器、测试脚本和截图散列。

仍缺普通引擎异常触发到客户端回包的贯通测试。Guard 夹具直接核对嵌套结论，ready 映射来自源码。废弃提案的计数和维度质量失败的适用范围见[问题 P15、P16](issues.md)。不据网关摘要追认实际生命周期变化，不将内存进度视为持久化证明。独立夹具没有拼接成一次运行。

没有执行插件、模型、产品测试、真实业务写入、安装或发布。Chromium 窄屏模拟不验证实体手机。${url('专题 22', 'topic/22')} 保留 ${atlas.observed.date} 的 ${atlas.observed.names.length} 项会话采样，缺少与当前加载进程的对应证据。本轮只改 Atlas，按授权不提交、不推送。
`;
save('plans/delivery.md', message);
