import { strict as assert } from 'node:assert';
import { existsSync } from 'node:fs';
import { read, sha, source, topics } from './inventory.mjs';
export const files = JSON.parse(read('plans/inventory.json')),
  ast = JSON.parse(read('plans/static.json')),
  baseline = JSON.parse(read('plans/baseline.json'));
export const { edges, defs, tests, registry } = ast;
const aliases = {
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
const hashes = new Map(files.map((f) => [f.path, f.sha]));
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
export function cite(key, needle) {
  const path = pathOf(key),
    ls = lines(path);
  const line =
    typeof needle === 'number'
      ? needle
      : ls.findIndex((s) => s.includes(needle) && !/^\s*(\/\/|\*)/.test(s)) + 1;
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
  const schemaPaths = [...new Set([pathOf('mcp-tools'), pathOf('output-contract'), ...more])];
  const inputs = [...new Set([...sourcePaths, ...schemaPaths, ...testPaths])].sort();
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
    testPaths: [...new Set(testPaths)],
    refreshTriggers: ['入口、合同、消费者或断言变更', '宿主资产或包身份变化'],
    sourceFingerprint: sha(inputs.map((p) => `${p}=${hashes.get(p)}`).join('\n')),
  };
}
export function documentFor(topic) {
  const { id } = topic;
  const raw = read(`maps/${id}.md`).trim();
  const [spec, ...content] = raw.split('\n\n');
  const [header, ...rows] = spec.split('\n').slice(1, -1);
  const [, noteTitle, note, more, targets] = read('maps/notes.txt')
    .trim()
    .split('\n')
    .map((r) => r.split('|'))
    .find((r) => r[0] === id);
  const evidence = more.split(',').map((r) => {
    const [name, n] = r.split(':');
    return cite(name, Number(n));
  });
  const [type, question, focus, coverage] = header.slice(1).split('|');
  const checks = coverage.split(' ').flatMap((test) => {
    const [key, nums] = test.split(':');
    return nums.split(',').map((n) => assertion(`${key}:${n}`));
  });
  const flow = rows.map((r) => {
    const [code, from, to, label, key, snippet, why, branch] = r.split('|');
    assert(code && from && to && label && why, r);
    return {
      level: targets.split(',').includes(code) ? '相关断言见本专题' : '仅源码定位，未绑定专项断言',
      id: `R-${id}-${code}`,
      from,
      to,
      label,
      why,
      branch,
      ref: cite(key, snippet),
    };
  });
  const main = focus.split(' ').map(pathOf);
  const local = edges.filter((e) => main.includes(e.from) && main.includes(e.to));
  assert(local.length, `无直接依赖 ${id}`);
  const full = edges.filter((e) => main.includes(e.from));
  for (const code of targets.split(',')) {
    assert(
      flow.some((e) => e.id === `R-${id}-${code}`),
      `无匹配边 ${code}`,
    );
  }
  const paths = [
    ...main,
    ...evidence.map((e) => e.path),
    ...flow.map((r) => r.ref.path),
    ...full.map((e) => e.to),
  ];
  const metadata = meta(
    `${id}-flow`,
    type,
    '源码交接',
    paths,
    checks.map((c) => c.path),
  );
  const graph = meta(
    `${id}-files`,
    '文件依赖',
    'AST',
    paths,
    checks.map((c) => c.path),
  );
  const body = content.join('\n\n');
  return {
    ...topic,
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
