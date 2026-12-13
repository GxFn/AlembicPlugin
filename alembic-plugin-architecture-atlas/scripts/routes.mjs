import assert from 'node:assert/strict';
import { read } from './inventory.mjs';

const focus = JSON.parse(read('maps/file-focus.json'));
const scenarios = new Map();
for (const line of read('maps/routes.txt').trim().split('\n')) {
  if (!line || line.startsWith('#')) {
    continue;
  }
  const [key, ...fields] = line.split('|');
  if (key.startsWith('@')) {
    const id = key.slice(1);
    assert(!scenarios.has(id), `专题重复 ${key}`);
    scenarios.set(id, {
      stages: fields.map((spec) => {
        const [title, ...parts] = spec.split(' ');
        return { title, ids: parts.map((k) => `R-${id}-${k}`) };
      }),
      routes: [],
    });
  } else {
    const [id, plan] = [...scenarios].at(-1);
    const [label, seq, summary] = fields;
    assert(label && seq && summary && fields.length === 3 && /^[a-zA-Z-]+$/.test(key), line);
    assert(!plan.routes.some((v) => v.key === key), line);
    const ids = seq.split(' ').map((k) => `R-${id}-${k}`);
    assert.equal(new Set(ids).size, ids.length, line);
    plan.routes.push({ key, label, ids, summary });
  }
}
// 检查每条关系的阶段归属与选择条件，保持原始关系编号为唯一事实源。
export function pathsFor(id, flow, local, cite, assertion) {
  const plan = scenarios.get(id);
  const ids = flow.map((e) => e.id).sort();
  assert.deepEqual(plan.stages.flatMap((s) => s.ids).sort(), ids, `${id} 阶段必须不重不漏`);
  assert.deepEqual(
    [...new Set(plan.routes.flatMap((s) => s.ids))].sort(),
    ids,
    `${id} 条件没有覆盖全部关系`,
  );
  for (const path of plan.routes) {
    const order = path.ids.map((k) => plan.stages.findIndex((s) => s.ids.includes(k)));
    assert(
      order.every((i, n) => !n || order[n - 1] <= i),
      `${id} 路径倒序 ${path.key}`,
    );
  }
  const entries = focus[id];
  const entryEdges = local.filter((e) => entries.includes(e.from) && entries.includes(e.to));
  assert(
    entryEdges.length && entries.every((n) => entryEdges.some((e) => e.from === n || e.to === n)),
    `${id} 入口节点没有证据`,
  );
  const conditions = [];
  for (const line of read('maps/conditions.txt').trim().split('\n')) {
    if (line.startsWith('#')) {
      continue;
    }
    const [key, branch, suffix, label, why, site, test, scope] = line.split('|');
    if (key !== id) {
      continue;
    }
    const edge = `R-${id}-${suffix}`;
    assert(
      plan.routes.some((p) => p.key === branch && p.ids.includes(edge)),
      line,
    );
    const [file, n] = site.split(':');
    conditions.push({
      branch,
      edge,
      label,
      why,
      at: cite(file, Number(n)),
      check: assertion(test),
      scope,
    });
  }
  return { ...plan, entryIds: entryEdges.map((e) => e.id), conditions };
}
