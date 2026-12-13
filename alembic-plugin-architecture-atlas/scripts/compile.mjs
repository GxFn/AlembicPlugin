import { strict as assert } from 'node:assert';
import { existsSync } from 'node:fs';
import { read, sha, source, topics } from './inventory.mjs';
import { pathsFor } from './routes.mjs';
export const files = JSON.parse(read('plans/inventory.json')),
  ast = JSON.parse(read('plans/static.json')),
  baseline = JSON.parse(read('plans/baseline.json'));
export const { edges, defs, tests, registry } = ast;
// 只引用已经脱敏的历史记录，独立计入图谱指纹，不扩大产品文件库存。
export const samples = ['artifacts', 'observed'].map((key) => {
  const file = `plans/${key}.json`;
  return { path: `alembic-plugin-architecture-atlas/${file}`, sha: sha(read(file)) };
});
const aliases = {
  artifactLog: samples[0].path,
  observedLog: samples[1].path,
  claudeSkill: 'plugins/alembic-claude-code/skills/alembic/SKILL.md',
  README_CN: 'README_CN.md',
  indexHost: 'lib/host-runtime/index.ts',
  ccConfig: 'plugins/alembic-claude-code/.claude-plugin/plugin.json',
  codexConfig: 'plugins/alembic-codex/.mcp.json',
  codexBin: 'plugins/alembic-codex/bin/alembic-start.mjs',
  ccBin: 'plugins/alembic-claude-code/bin/alembic-start.mjs',
  runtimePkg: 'packages/alembic-runtime/package.json',
  pkg: 'package.json',
  ci: '.github/workflows/ci.yml',
  release: '.github/workflows/release.yml',
  skillDoc: 'plugins/alembic-codex/skills/alembic/SKILL.md',
  manifest: 'plugins/alembic-codex/.codex-plugin/plugin.json',
  market: '.agents/plugins/marketplace.json',
  publicOut: 'lib/host-runtime/mcp/public-tools/output.ts',
  coreOut: 'lib/host-runtime/mcp/core-tools/output.ts',
  localOut: 'lib/host-runtime/mcp/local-tools/output.ts',
};
const hashes = new Map([...files, ...samples].map((f) => [f.path, f.sha]));
const names = new Set(edges.map((e) => e.to));
const stems = new Map();
for (const f of files) {
  const name = f.path
    .split('/')
    .at(-1)
    .replace(/\.(?:m?js|ts|md)$/, '');
  if (!stems.has(name)) {
    stems.set(name, []);
  }
  stems.get(name).push(f);
}
export function pathOf(name) {
  if (names.has(name) || hashes.has(name)) {
    return name;
  }
  if (aliases[name]) {
    return aliases[name];
  }
  const found = stems.get(name) || [];
  assert.equal(found.length, 1, `路径不明确 ${name} ${found.map((f) => f.path).join()}`);
  return found[0].path;
}
const cache = new Map();
function lines(path) {
  if (!cache.has(path)) {
    cache.set(path, source(path).split('\n'));
  }
  return cache.get(path);
}
export function cite(key, needle, strict = false) {
  const path = pathOf(key),
    ls = lines(path);
  const anchored = typeof needle === 'string' && /^(\d+)@(.+)$/.exec(needle);
  let line = Number(needle);
  if (anchored) {
    line = Number(anchored[1]);
    assert(ls[line - 1]?.includes(anchored[2]), `${key} 行号与源码片段不符 ${needle}`);
  } else if (typeof needle === 'string') {
    const matches = ls.flatMap((s, i) =>
      s.includes(needle) && !/^\s*(\/\/|\*)/.test(s) ? [i + 1] : [],
    );
    assert(matches.length, `${key} 缺少 ${needle}`);
    if (strict) {
      assert.equal(
        matches.length,
        1,
        `${key} 存在重复定位串 ${needle}，请指定 行号@片段，匹配行 ${matches.join(',')}`,
      );
    }
    line = matches[0];
  }
  assert(line && ls[line - 1]?.trim(), `${key} 缺少 ${needle}`);
  const def = defs[path]?.filter((d) => d[1] <= line && line <= d[2]).at(-1);
  return {
    path,
    line,
    symbol: def?.[0] || '',
    snippet: ls.slice(Math.max(line - 2, 0), line + 2).join('\n'),
  };
}
export function assertion(s) {
  const [k, ln] = s.split(':'),
    path = pathOf(`${k}.test`),
    line = Number(ln);
  const t = tests[path]?.find((t) => t.assertions.some((a) => a[0] === line));
  assert(t, `请核对断言 ${s}`);
  return { ...cite(path, line), test: t.title, assertion: t.assertions.find((a) => a[0] === line)[1] };
}
export function meta(id, viewType, truthKind, paths, testPaths, more = []) {
  const sourcePaths = [...new Set(paths.filter((p) => hashes.has(p) && !p.startsWith('test/')))];
  const referencedTests = [...new Set([...testPaths, ...paths.filter((p) => p.startsWith('test/'))])];
  const schemaPaths = [...new Set([pathOf('mcp-tools'), pathOf('output-contract'), ...more])];
  const inputs = [...new Set([...sourcePaths, ...schemaPaths, ...referencedTests])].sort();
  assert(
    inputs.every((p) => hashes.has(p)),
    `未知来源 ${id}`,
  );
  return {
    diagramId: id,
    viewType,
    truthKind,
    reviewDepth: 'L5',
    verifiedAt: baseline.date,
    baselineCommit: baseline.commit,
    sourcePaths,
    schemaPaths,
    testPaths: referencedTests,
    refreshTriggers: ['入口、合同、消费者或断言变更', '宿主资产或包身份变化'],
    sourceFingerprint: sha(inputs.map((p) => `${p}=${hashes.get(p)}`).join('\n')),
  };
}
// 测试证据按边绑定。不能只因为同一专题引用过某个测试，就声称它覆盖图中的每一条边。
function keyedRows(file, width) {
  const rows = read(`maps/${file}.txt`)
    .trim()
    .split('\n')
    .map((row) => row.split('|'));
  assert(
    rows.every((r) => r.length === width),
    `${file} 的列数与合同不符`,
  );
  const map = new Map(rows.map(([key, ...values]) => [key, values]));
  assert.equal(map.size, rows.length, `${file} 含重复键`);
  return map;
}
const anchors = keyedRows('anchors', 6);
const notes = keyedRows('notes', 4);
const reading = keyedRows('reading', 3);
for (const table of [notes, reading]) {
  assert.deepEqual(
    [...table.keys()],
    topics.map((t) => t.id),
  );
}
function citeLocation(pair) {
  const [name, n] = pair.split(':');
  return cite(name, Number(n));
}
function relationProof(key) {
  const mapped = anchors.get(key);
  if (!mapped) {
    return { level: '源码定位 · 未绑定专项断言' };
  }
  const [role, grade, test, scope, links] = mapped;
  assert(['直接', '间接'].includes(grade) && scope && role, `缺少断言说明 ${key}`);
  return {
    role,
    level: `${grade}断言`,
    scope,
    check: assertion(test),
    related: links.split(',').filter(Boolean).map(citeLocation),
  };
}
export function documentFor(topic) {
  const { id } = topic;
  const raw = read(`maps/${id}.md`).trim();
  const [spec, ...content] = raw.split('\n\n');
  const [header, ...rows] = spec.split('\n').slice(1, -1);
  const [noteTitle, note, more] = notes.get(id);
  const [filesIntro, flowIntro] = reading.get(id);
  const evidence = more.split(',').map(citeLocation);
  const [type, question, focus, coverage] = header.slice(1).split('|');
  const checks = coverage.split(' ').flatMap((test) => {
    const [key, nums] = test.split(':');
    return nums.split(',').map((n) => assertion(`${key}:${n}`));
  });
  const flow = rows.map((r) => {
    const fields = r.split('|');
    assert(fields.length === 7 || fields.length === 8, `关系字段数错误 ${r}`);
    const [code, from, to, label, key, snippet, why, branch] = fields;
    assert(code && from && to && label && why, r);
    return {
      ...relationProof(`${id}-${code}`),
      id: `R-${id}-${code}`,
      from,
      to,
      label,
      why,
      branch,
      ref: cite(key, snippet, true),
    };
  });
  const main = focus.split(' ').map(pathOf);
  const local = edges.filter((e) => main.includes(e.from) && main.includes(e.to));
  assert(local.length, `无直接依赖 ${id}`);
  const full = edges.filter((e) => main.includes(e.from));
  for (const e of flow) {
    if (e.check && !checks.some((c) => c.line === e.check.line && c.path === e.check.path)) {
      checks.push(e.check);
    }
  }
  for (const key of anchors.keys()) {
    if (key.startsWith(`${id}-`)) {
      assert(
        flow.some((e) => e.id === `R-${key}`),
        `失效的关系锚点 ${key}`,
      );
    }
  }
  const routeBook = pathsFor(id, flow, local, cite, assertion);
  const paths = [
    ...routeBook.conditions.flatMap((c) => [c.at.path, c.check.path]),
    ...main,
    ...evidence.map((e) => e.path),
    ...flow.flatMap((r) => [r.ref, ...(r.related || [])].map((c) => c.path)),
    ...full.map((e) => e.to),
  ];
  const metadata = meta(
    `${id}-flow`,
    type,
    id === '22' ? '源码与历史采样' : '源码交接',
    paths,
    checks.map((c) => c.path),
  );
  const graph = meta(
    `${id}-files`,
    '文件依赖',
    'AST',
    [...main, ...full.map((e) => e.to), 'package.json'],
    checks.map((c) => c.path),
  );
  const body = content.join('\n\n');
  return {
    ...topic,
    ...routeBook,
    filesIntro,
    flowIntro,
    body,
    note,
    noteTitle,
    evidence,
    type,
    questionGraph: question,
    main,
    flow,
    checks,
    metadata,
    graph,
    edgeIds: local.map((e) => e.id),
    allIds: full.map((e) => e.id),
  };
}
let compiled;
export const documents = () =>
  (compiled ??= topics.filter((t) => existsSync(`maps/${t.id}.md`)).map(documentFor));
if (import.meta.main) {
  console.log(documents().map((d) => [d.id, d.flow.length, d.edgeIds.length, d.checks.length]));
}
