// 正常校验永不写回基线。review 只允许在库存与 AST 重新验证后登记已经审阅的文档。
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { ast, baseline, defs, documents, edges, files, registry, samples } from './compile.mjs';
import { extras } from './content.mjs';
import { pageKey, readerHash, sizes } from './identity.mjs';
import { git, inventory, read, save, sha, source, topics } from './inventory.mjs';
import { scan } from './scan.mjs';

const action = process.argv[2] || 'all';
assert(['review', 'current', 'structure', 'diagrams', 'all'].includes(action));
const fileSet = new Set([...files, ...samples].map((f) => f.path));
const kit = JSON.parse(source('package.json'));
const same = (a, b, key) =>
  assert.equal(sha(JSON.stringify(a)), sha(JSON.stringify(b)), `${key} 与核验记录不一致`);
function validateCurrent() {
  const current = inventory();
  assert.equal(kit.dependencies['@alembic/core'], 'file:../AlembicCore');
  assert(!kit.dependencies['@alembic/agent']);
  assert(!Object.hasOwn(kit.scripts, 'verify:codex-session'), '会话验证脚本状态变化，需要复核问题登记');
  assert(!kit.imports['#codex/*'] && !kit.imports['#recipe-generation/*']);
  assert(kit.imports['#host-runtime/*'] && kit.imports['#recipe-pipeline/*']);
  const recorded = new Map(files.map((f) => [f.path, f.sha]));
  const deltas = current.filter((f) => recorded.get(f.path) !== f.sha).map((f) => f.path);
  for (const p of recorded.keys()) {
    if (!current.some((f) => f.path === p)) {
      deltas.push(p);
    }
  }
  assert(!deltas.length, `先复核来源与受影响的图，已变更文件 ${deltas.join(', ')}`);
  same(current, files, '文件库存');
  assert.equal(kit.version, baseline.version);
  for (const line of baseline.submodules) {
    const [, commit, path] = line.match(/^160000 commit (\w+)\t(.+)$/);
    if (path.startsWith('plugins/')) {
      assert.equal(git('-C', path, 'rev-parse', 'HEAD'), commit, '已检出 shell 与固定点不同');
    }
  }
  same(
    git(
      'ls-tree',
      'HEAD',
      'plugins/alembic-codex',
      'plugins/alembic-claude-code',
      'vendor/AlembicCore',
    ).split('\n'),
    baseline.submodules,
    '子模块固定点',
  );
  const now = scan(current);
  same(now, ast, 'TypeScript AST · 定义、声明、导入和消费行');
  assert.equal(now.unresolved.length, 0);
  const exportsPath = [
    'node_modules/@alembic/core/package.json',
    '../AlembicCore/package.json',
    'vendor/AlembicCore/package.json',
  ].find((p) => existsSync(`../${p}`));
  assert(exportsPath, '需要可读的 Core 包清单，未找到本地来源或回退子模块');
  const core = JSON.parse(source(exportsPath)),
    keys = Object.keys(core.exports);
  for (const e of now.edges.filter((e) => e.to.startsWith('@alembic/core'))) {
    const target = e.to.replace('@alembic/core', '.');
    assert(
      keys.some((key) => key === target || (key.endsWith('*') && target.startsWith(key.slice(0, -1)))),
      `Core 未公开 ${target}`,
    );
  }
  assert.equal(
    core.version,
    JSON.parse(source('packages/alembic-runtime/package.json')).dependencies['@alembic/core'],
  );
  console.log(
    `来源核验通过 · ${current.length} 文件 · ${now.edges.length} 直接引用 · ${now.dynamic.length} 运行时表达式另计`,
  );
}
if (['current', 'all', 'review'].includes(action)) {
  validateCurrent();
}
const docs = documents(),
  extra = extras();
const { guides, journeys, tools, cases, artifacts, observed } = extra;
const diagramRows = docs
  .flatMap((d) => [
    {
      route: `flow/${d.id}`,
      title: d.questionGraph,
      meta: d.metadata,
      ids: d.flow.map((e) => e.id),
      displayed: d.flow.length,
    },
    {
      route: `files/${d.id}`,
      title: `${d.title} · 文件依赖`,
      meta: d.graph,
      ids: d.allIds,
      displayed: d.edgeIds.length,
    },
  ])
  .concat(
    journeys.map((j) => ({
      route: `journey/${j.id}`,
      title: j.title,
      meta: j.metadata,
      ids: j.items.map((e) => e.id),
      displayed: j.items.length,
    })),
  );
const pages = [
  ...docs.map((d) => ({
    route: `topic/${d.id}`,
    title: d.title,
    meta: { ...d.metadata, diagramId: `${d.id}-article`, viewType: '专题解读' },
  })),
  ...extra.walks.map((g) => ({ route: `flows/${g.id}`, title: g.title, meta: g.metadata })),
  ...diagramRows,
  ...[guides, tools, cases].flatMap((list, i) =>
    list.map((v) => ({
      route: `${['guide', 'tools', 'cases'][i]}/${v.name || v.id}`,
      title: v.title,
      meta: v.metadata,
    })),
  ),
];
const flowIndex = new Map(docs.flatMap((d) => d.flow.map((e) => [e.id, e])));
const known = new Set([
  ...pages.map((p) => p.route),
  'home',
  'flows',
  ...extra.walks.flatMap((g) =>
    g.cases.flatMap((c) => [
      `flows/${g.id}/${c.id}`,
      ...c.steps.map((s) => `flows/${g.id}/${c.id}/${s.id}`),
    ]),
  ),
  'journeys',
  'topics',
  'tools',
  'cases',
  'index',
  'ledger',
]);
const currentFiles = new Map([...files, ...samples].map((f) => [f.path, f.sha]));
function structure() {
  assert.equal(docs.length, topics.length);
  assert.equal(new Set(pages.map((p) => p.route)).size, pages.length);
  assert.equal(new Set(pages.map((p) => p.meta.diagramId)).size, pages.length);
  assert.deepEqual(
    tools.map((t) => t.name).sort(),
    Object.keys(registry).sort(),
    '合同与注册工具不一致',
  );
  assert.equal(new Set(edges.map((e) => e.id)).size, edges.length);
  assert.equal(registry.alembic_status.length, 2);
  assert.equal(
    new Set(docs.flatMap((d) => d.flow.map((e) => e.id))).size,
    docs.flatMap((d) => d.flow).length,
  );
  for (const item of pages) {
    const m = item.meta;
    for (const k of [
      'diagramId',
      'viewType',
      'truthKind',
      'reviewDepth',
      'verifiedAt',
      'baselineCommit',
      'sourcePaths',
      'schemaPaths',
      'testPaths',
      'refreshTriggers',
      'sourceFingerprint',
    ]) {
      assert(m[k]?.length, `${item.route} 缺少 ${k}`);
    }
    assert.equal(m.baselineCommit, baseline.commit);
    const paths = [...new Set([...m.sourcePaths, ...m.schemaPaths, ...m.testPaths])].sort();
    for (const p of paths) {
      assert(fileSet.has(p) && existsSync(`../${p}`), `${item.route} 失效路径 ${p}`);
    }
    assert.equal(m.sourceFingerprint, sha(paths.map((p) => `${p}=${currentFiles.get(p)}`).join('\n')));
  }
  const refs = new Map();
  function inspect(v) {
    if (typeof v === 'string') {
      for (const [, link] of v.matchAll(/\]\(#\/([^)]+)\)/g)) {
        const [route, query] = link.split('?');
        assert(known.has(route), `未知页面 ${route}`);
        const params = new URLSearchParams(query);
        const step = params.get('step');
        if (step) {
          assert(
            journeys.some((j) => route === `journey/${j.id}` && j.items.some((s) => s.id === step)),
            `时序步骤链接无效 ${step}`,
          );
        }
        const branch = params.get('branch');
        const edge = params.get('edge');
        if (branch) {
          const d = docs.find((d) => `flow/${d.id}` === route);
          assert(
            d?.routes.some((p) => p.key === branch && (!edge || p.ids.includes(edge))),
            `情境指向互斥分支 ${link}`,
          );
        }
        if (route.startsWith('tools/')) {
          const t = tools.find((t) => route === `tools/${t.name}`);
          const v = params.get(t.field);
          if (v) {
            assert(
              t.operations.some((o) => o.key === v),
              `无效操作链接 ${link}`,
            );
          }
        }
        if (edge) {
          assert(
            diagramRows.some((d) => d.route === route && d.ids.includes(edge)),
            `失效边 ${edge}`,
          );
        }
      }
      return;
    }
    if (!v || typeof v !== 'object') {
      return;
    }
    if (v.path && v.line && v.snippet) {
      assert(fileSet.has(v.path));
      const ls = source(v.path).split('\n');
      assert.equal(v.snippet, ls.slice(Math.max(0, v.line - 2), v.line + 2).join('\n'));
      if (v.symbol) {
        assert(
          defs[v.path]?.some(
            ([name, start, end]) => name === v.symbol && start <= v.line && v.line <= end,
          ),
          `缺少符号 ${v.symbol}`,
        );
      }
      if (v.assertion) {
        assert(
          ast.tests[v.path]?.some(
            (test) =>
              test.title === v.test &&
              test.assertions.some(([line, s]) => line === v.line && s === v.assertion),
          ),
        );
      }
      refs.set(`${v.path}#${v.line}`, v);
    }
    for (const child of Object.values(v)) {
      inspect(child);
    }
  }
  inspect([docs, extra]);
  for (const t of tools) {
    for (const k of [
      'skill',
      'input',
      'handler',
      'service',
      'core',
      'success',
      'failure',
      'host',
      'module',
      'effect',
      'level',
      'schema',
    ]) {
      assert(t[k]?.trim(), `${t.name} 缺 ${k}`);
    }
    assert(t.refs.length >= 5 && t.sample.assertion && t.hosts.length === 2);
    assert(docs.some((d) => d.id === t.topic));
    assert.equal(t.refs.length, t.labels.length, `${t.name} 角色索引`);
    const locations = t.handler.split(',');
    assert.equal(locations.length, t.handlers.length);
    for (const [i, sourceKey] of locations.entries()) {
      const handler = t.handlers[i];
      assert(
        handler.symbol === sourceKey.split(':')[1] &&
          t.refs.some((r) => r.path === handler.path && r.line === handler.line),
        `${t.name} 处理器定义不匹配`,
      );
    }
  }
  for (const d of docs) {
    assert(d.flow.every((e) => e.ref && e.id && e.why && e.from && e.to && e.label));
    assert(
      d.main.every((p) => edges.some((e) => d.edgeIds.includes(e.id) && (e.from === p || e.to === p))),
      `${d.id} 未接通入口`,
    );
    assert(d.allIds.every((id) => edges.some((e) => e.id === id && d.main.includes(e.from))));
    assert(d.body.includes('## ') && d.checks.length && d.evidence.length);
    assert(
      d.filesIntro && d.flowIntro && d.flow.some((e) => e.check),
      `缺少本图说明或测试绑定 ${d.id}`,
    );
    for (const e of d.flow) {
      if (e.check) {
        assert(e.scope && e.role && ['直接断言', '间接断言'].includes(e.level));
        assert(d.checks.some((c) => c.line === e.check.line && c.path === e.check.path));
        assert(d.metadata.testPaths.includes(e.check.path));
      }
      for (const r of [e.ref, ...(e.related || [])]) {
        assert(
          [...d.metadata.sourcePaths, ...d.metadata.testPaths].includes(r.path),
          `缺少路径指纹 ${r.path}`,
        );
      }
    }
  }
  for (const journey of journeys) {
    for (const item of journey.items) {
      if (item.edge) {
        assert.equal(item.ref, flowIndex.get(item.edge)?.ref);
      }
      assert(journey.actors.includes(item.from) && journey.actors.includes(item.to));
    }
    assert(journey.items.every((e) => e.id && e.ref && e.fact && e.why && e.label && e.branch));
    assert.equal(new Set(journey.items.map((e) => e.id)).size, journey.items.length);
  }
  assert.deepEqual(artifacts.dist.names, Object.keys(registry).sort());
  assert.deepEqual(
    artifacts.cache.names.filter((n) => !observed.names.includes(n)),
    ['alembic_knowledge_lifecycle'],
  );
  assert(
    artifacts.cache.references.flatMap((r) => r.anchors).some((a) => a[1].includes("tier: 'admin'")),
  );
  assert.equal(artifacts.dist.version, artifacts.cache.version);
  assert(observed.names.every((n) => registry[n]));
  console.log(
    `结构核验通过 · ${pages.length} 文档 · ${diagramRows.length} 图 · ${refs.size} 个源行锚点`,
  );
}
structure();
const catalog = pages.map((p) => ({ route: p.route, title: p.title, ...p.meta }));
const table = (labels, values) =>
  `${[`|${labels.join('|')}|`, `|${labels.map(() => '---').join('|')}|`, ...values.map((v) => `|${v.join('|')}|`)].join('\n')}\n`;
const record = {
  'plans/documents.json': catalog,
  'plans/walks.md': `# 业务推演核读清单

产品基线 ${baseline.commit}。各组使用独立条件。步数按情境计，同一关系可在多个情境出现，不增加专题关系总数。仅核读下列断言源码，没有运行产品测试。浏览器检查范围另见 [运行记录](browser.json)。

${extra.walks
  .map(
    (g) => `## ${g.title}

${g.note}

${table(
  ['情境与操作', '关系 · 条件', '动作', '依据', '可核对的源码与用例', '证明范围'],
  g.cases.flatMap((c) =>
    c.steps.map((s) => [
      `[${c.label}](../static/AlembicPlugin-Atlas.html#/flows/${g.id}/${c.id}/${s.id}?proof=test) · ${c.op}`,
      `${s.id} · ${s.branch}`,
      s.title,
      s.level,
      [...s.refs, ...s.checks].map((r) => `${r.path}:${r.line}`).join('<br>'),
      s.scope || `无本步专项断言。${s.fact}`,
    ]),
  ),
)}`,
  )
  .join('\n')}`,

  'plans/coverage.json': extra.coverage,
  'plans/paths.json': docs.map((d) => ({
    topic: d.id,
    stages: d.stages,
    paths: d.routes,
    entryIds: d.entryIds,
    conditions: d.conditions,
  })),
  'plans/operations.md': `# 操作与证据路径\n\n按每个操作单独查阅默认值、效果和断言依据。\n\n${table(
    ['工具', '字段', '选项', '实际处理函数', '条件与边', '证据范围'],
    tools.flatMap((t) =>
      t.operations.map((o) => [
        t.name,
        t.field,
        o.key,
        `${o.target.path}:${o.target.line} ${o.handler}`,
        `${o.branch} / ${o.edge}`,
        o.bound,
      ]),
    ),
  )}`,
  'plans/contracts.json': tools,
  'plans/assertions.md': `# 按图中关系复核断言\n\n直接与间接描述断言范围。本次仅阅读产品测试源代码。未列的关系只绑定源码。\n\n${table(
    ['关系', '范围', '核对结论', '断言'],
    [...flowIndex.values()]
      .filter((e) => e.check)
      .map((e) => [e.id, e.level, e.scope, `${e.check.path}:${e.check.line}`]),
  )}`,
  'plans/relations.json': docs.flatMap((d) => d.flow).concat(journeys.flatMap((j) => j.items)),
  'plans/diagrams.json': diagramRows,
  'plans/review.md': `# 逐图审阅台账\n\n共 ${extra.coverage.total} 条专题关系，${extra.coverage.direct} 条直接断言，${extra.coverage.indirect} 条间接证据，${extra.coverage.sourceOnly} 条仅源码。关联断言的关系共 ${extra.coverage.linked} 条。\n\n编号可用于站内检索。文件图使用同一 AST 索引。交接边只证明图注明的那类关系。直接、间接及未覆盖的范围须结合下方测试与各边说明阅读。\n\n${table(
    ['路由', '问题', '默认 / 总关系', '指纹前缀', '相关测试文件'],
    diagramRows.map((d) => [
      `\u0060#/${d.route}\u0060`,
      d.title,
      `${d.displayed} / ${d.ids.length}`,
      d.meta.sourceFingerprint.slice(0, 12),
      d.meta.testPaths.length,
    ]),
  )}\n## 工具与断言\n\n${table(
    ['合同', '实际处理器', '抽查范围', '断言位置'],
    tools.map((t) => [t.name, t.handler, t.level, `${t.sample.path}:${t.sample.line}`]),
  )}\n**未覆盖**　真实宿主启动、独立包下载、业务写入、跨进程恢复和外部代码改动。此处测试均指核对测试源码，未运行产品测试。浏览器结果见 [逐图回执](browser.json)。\n`,
  'plans/progress.md': `# 逐文档进度\n\n基线 ${baseline.commit}。核读表示源码、声明与测试锚点已审阅。实时渲染单列在 browser.json，以页面和窗口尺寸为键。\n\n${table(
    ['页面', '主题', '材料', '核读', '关联文件 / 断言文件'],
    pages.map((t) => [
      t.route,
      t.title,
      t.meta.truthKind,
      t.meta.verifiedAt,
      `${t.meta.sourcePaths.length} / ${t.meta.testPaths.length}`,
    ]),
  )}`,
  'plans/file-index.json': files.map((f) => ({
    path: f.path,
    definitions: defs[f.path]?.length || 0,
    imports: edges.filter((e) => e.from === f.path).map((e) => e.id),
    importedBy: edges.filter((e) => e.to === f.path).map((e) => e.id),
    documents: catalog
      .filter((t) => [...t.sourcePaths, ...t.schemaPaths, ...t.testPaths].includes(f.path))
      .map((t) => t.diagramId),
  })),
};
for (const [key, data] of Object.entries(record)) {
  const text = typeof data === 'string' ? data : `${JSON.stringify(data, null, 2)}\n`;
  if (action === 'review') {
    save(key, text);
  } else {
    assert.equal(sha(read(key)), sha(text), `审阅内容变化，复核后再运行 review · ${key}`);
  }
}
for (const dir of ['plans', 'maps']) {
  for (const file of readdirSync(dir)) {
    assert(
      !/\/(Users|home)\/[^/\s]+\/|(?:sk-|ghp_)[\w-]{20,}/.test(read(`${dir}/${file}`)),
      `材料含私人路径或凭证形态，停止发布 ${file}`,
    );
  }
}
if (action === 'all' || action === 'diagrams') {
  const receipt = JSON.parse(read('plans/browser.json'));
  assert.equal(
    receipt.readerHash,
    readerHash(),
    '阅读器或内容变化，请重新运行 npm run browser 并查看截图',
  );
  assert.equal(receipt.baseline, baseline.commit);
  assert.equal(receipt.offline.hash, sha(readFileSync('static/AlembicPlugin-Atlas.html')));
  assert(receipt.offline.passed && receipt.offline.externalRequests === 0, '便携文件离线回跳未通过');
  assert(
    receipt.offline.walk?.reload &&
      receipt.offline.walk?.graph &&
      receipt.offline.walk?.operation &&
      receipt.offline.walk?.evidence,
  );
  same(receipt.coverage, extra.coverage, '浏览器与台账的证据统计');
  for (const [file, hash] of Object.entries(receipt.compare)) {
    assert(/^[a-z0-9_-]+\.png$/.test(file));
    assert.equal(sha(readFileSync(`proof/compare/${file}`)), hash, `对照截图不一致 ${file}`);
  }
  assert.equal(receipt.runs.length, sizes.length);
  for (const wh of sizes) {
    const key = pageKey(...wh);
    const run = receipt.runs.find((r) => r.size === key);
    assert(
      run &&
        run.diagrams.length === diagramRows.length &&
        receipt.actions.some((a) => a.startsWith(key)),
    );
    for (const label of [
      'ledger',
      'flow-11',
      'files-07',
      'flow-01',
      'tools-alembic_search',
      'tools-alembic_work',
      'tools-alembic_job',
    ]) {
      for (const state of ['before', 'after']) {
        assert(receipt.compare[`${state}-${label}-${key}.png`], `对照图缺失 ${label} ${key}`);
      }
    }
    const scenarios = extra.walks.flatMap((g) =>
      g.cases.map((c) => [g.id, c.id, c.op, c.steps.at(-1).id]),
    );
    assert.deepEqual(
      run.walks.cases.map((c) => [c.group, c.id, c.op, c.last]),
      scenarios,
    );
    assert.deepEqual(run.walks.themes, ['dark', 'light']);
    assert.equal(
      run.walks.comparisonPairs,
      extra.walks.reduce((n, g) => n + g.cases.length * (g.cases.length - 1), 0),
    );
    assert.equal(run.walks.returns, scenarios.length * 3);
    assert.equal(run.walks.steps, extra.walks.flatMap((g) => g.cases.flatMap((c) => c.steps)).length);
    assert.equal(run.walks.search.length, 5);
    assert(run.walks.copy);
    const checked = run.reading;
    assert.deepEqual(checked.modes, ['dark', 'light']);
    for (const trial of checked.ledger) {
      assert.deepEqual(
        trial.visited,
        journeys.map((j) => j.id),
      );
    }
    assert.equal(
      checked.operations,
      tools.reduce((n, t) => n + t.operations.length, 0),
    );
    assert.equal(
      checked.branches,
      docs.reduce((n, d) => n + d.routes.length, 0),
    );
    assert.equal(checked.returned.length, docs.length * 2 + 4);
    assert.equal(checked.examples.length, 2);
    for (const diagram of diagramRows) {
      const r = run.diagrams.find((d) => d.route === diagram.route);
      assert(
        r &&
          r.width >= 250 &&
          r.height >= 90 &&
          !r.overlap &&
          !r.clipped.length &&
          !r.broken &&
          r.minText >= 11,
        `${diagram.route} ${key}`,
      );
      if (r.nodes) {
        assert(
          r.inside === r.nodes &&
            r.inside >= 2 &&
            r.arrows >= 1 &&
            r.expanded === diagram.displayed &&
            r.mismatched === 0,
        );
        if (diagram.route === 'flow/01') {
          assert.equal(r.visible, r.nodes, '检索职责图需在初始位置显示全部角色');
        }
        if (diagram.route.startsWith('flow/')) {
          assert.equal(
            r.linked,
            diagram.ids.filter((id) => flowIndex.get(id)?.check).length,
            `断言未完整渲染 ${diagram.route}`,
          );
        }
        if (diagram.route.startsWith('files/')) {
          assert.equal(r.full, diagram.ids.length, `全图缺边 ${diagram.route}`);
        }
      } else {
        assert(diagram.route.startsWith('journey/') && r.arrows === 4);
      }
    }
    assert(receipt.screens[`home-${key}.png`]);
  }
  for (const [file, hash] of Object.entries(receipt.screens)) {
    assert(/^[\w-]+\.png$/.test(file));
    assert.equal(sha(readFileSync(`proof/${file}`)), hash, `截图变化 ${file}`);
  }
  console.log(
    `回执核验通过 · ${sizes.length * diagramRows.length} 张图形视图 · ${Object.keys(receipt.screens).length} 张留档截图`,
  );
}
