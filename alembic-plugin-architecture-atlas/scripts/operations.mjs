import assert from 'node:assert/strict';
import ts from 'typescript';
import { assertion, cite, defs, documents, pathOf, registry } from './compile.mjs';
import { read, source } from './inventory.mjs';

// 分操作列出默认值和有效输入，避免把另一条分支的写权限、结果或测试带过来。
const operations = new Map();
let tool;
for (const row of read('maps/operations.txt').trim().split('\n')) {
  if (!row || row.startsWith('#')) {
    continue;
  }
  const cells = row.split('|');
  if (row.startsWith('@')) {
    const name = `alembic_${cells[0].slice(1)}`;
    assert(registry[name] && !operations.has(name), name);
    tool = { name, field: cells[1], operations: [] };
    operations.set(name, tool);
    continue;
  }
  const [key, title, effect, input, entry, sites, success, failure, checks, bound, link] = cells;
  assert(tool && cells.length === 11 && cells.every(Boolean), row);
  const [file, handler] = entry.split(':'),
    p = pathOf(file);
  const matches = defs[p].filter((d) => d[0] === handler);
  assert.equal(matches.length, 1, `处理器不唯一 ${entry}`);
  const target = cite(p, matches[0][1]);
  const refs = sites.split(',').map((site) => {
    const [f, n] = site.split(':');
    return cite(f, Number(n));
  });
  const samples = [];
  if (checks !== '-') {
    const [name, ns] = checks.split(':');
    for (const n of ns.split(',')) {
      samples.push(assertion(`${name}:${n}`));
    }
  }
  assert(!tool.operations.some((o) => o.key === key), key);
  const [topic, branch, edgeKey] = link.split(':'),
    edge = `R-${topic}-${edgeKey}`;
  const doc = documents().find((d) => d.id === topic);
  assert(
    doc?.routes.some((s) => s.key === branch && s.ids.includes(edge)),
    `${tool.name} ${link}`,
  );
  tool.operations.push({
    key,
    title,
    effect,
    input,
    handler,
    target,
    refs,
    success,
    failure,
    samples,
    bound,
    topic,
    branch,
    edge,
  });
}
assert.equal(operations.size, Object.keys(registry).length);
export function operationsFor(name, schema) {
  const { field, operations: items } = operations.get(name);
  // 校验公开枚举。条件视图、兼容别名和分页控制字段另列，不伪造 wire 值。
  if (
    ['operation', 'phase', 'op', 'aspect', 'action', 'queryKind', 'decisions[].action'].includes(field)
  ) {
    const code =
      field === 'decisions[].action' || name === 'alembic_graph' ? source(pathOf('mcp-tools')) : schema;
    const sf = ts.createSourceFile('contract.ts', code, ts.ScriptTarget.Latest, true);
    const values = [];
    function extract(node) {
      if (ts.isArrayLiteralExpression(node)) {
        for (const entry of node.elements) {
          assert(ts.isStringLiteralLike(entry), `枚举成员不是字面量 ${name}`);
          values.push(entry.text);
        }
      } else {
        ts.forEachChild(node, extract);
      }
    }
    const declaration =
      name === 'alembic_graph'
        ? 'GRAPH_QUERY_KINDS'
        : field === 'decisions[].action'
          ? name === 'alembic_evolve'
            ? 'EvolveDecisionSchema'
            : 'ConsolidateDecisionSchema'
          : null;
    function walk(node) {
      if (declaration && ts.isVariableDeclaration(node) && node.name.getText(sf) === declaration) {
        if (field === 'decisions[].action') {
          function findAction(n) {
            if (ts.isPropertyAssignment(n) && n.name.getText(sf) === 'action') {
              extract(n.initializer);
            } else {
              ts.forEachChild(n, findAction);
            }
          }
          findAction(node.initializer);
        } else {
          extract(node.initializer);
        }
      } else if (!declaration && ts.isPropertyAssignment(node) && node.name.getText(sf) === field) {
        extract(node.initializer);
      } else {
        ts.forEachChild(node, walk);
      }
    }
    walk(sf);
    const selectors = items
      .map((op) => op.key)
      .filter((k) => !['overview', 'cursor', 'cancelCursor'].includes(k));
    assert.deepEqual(selectors.sort(), values.sort(), `操作枚举与源码不符 ${name}`);
  }
  return { field, operations: items };
}
