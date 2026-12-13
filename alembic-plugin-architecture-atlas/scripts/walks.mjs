import assert from 'node:assert/strict';
import { walks } from '../maps/walks.mjs';
import { assertion, cite, meta } from './compile.mjs';

const words = (text) => text.split(' ').filter(Boolean);

// 推演是关系图的有序摘读。交接到另一专题时必须显式指定其条件，不能靠首个分支兜底。
export function compileWalks(docs, tools) {
  assert.equal(new Set(walks.map((g) => g.id)).size, walks.length);
  return walks.map((group) => {
    const tool = tools.find((t) => t.name === `alembic_${group.tool}`);
    assert(tool, group.tool);
    for (const index of [...group.request, ...group.wire]) {
      assert(group.fields[index], group.id);
    }
    const paths = [];
    const tests = [];
    assert(
      group.cases.length >= 2 && new Set(group.cases.map((c) => c.id)).size === group.cases.length,
    );
    const cases = group.cases.map((item) => {
      const op = tool.operations.find((o) => o.key === item.op);
      assert(op, item.op);
      paths.push(op.target.path, ...op.refs.map((r) => r.path));
      assert.equal(item.values.length, group.fields.length, item.id);
      const order = new Map();
      const steps = item.steps.map((point, index) => {
        const [topic, branch, key] = point.edge.includes('.')
          ? point.edge.split('.')
          : [group.topic, item.branch || item.id, point.edge];
        const doc = docs.find((d) => d.id === topic);
        const id = `R-${topic}-${key}`;
        const route = doc.routes.find((r) => r.key === branch);
        const edge = doc.flow.find((e) => e.id === id);
        const position = route?.ids.indexOf(id) ?? -1;
        const prev = order.get(topic);
        assert(
          edge && position >= 0 && (!prev || (prev.branch === branch && position > prev.position)),
          [group.id, item.id, id, branch].join(' / '),
        );
        order.set(topic, { branch, position });
        assert(!index || item.steps[index - 1].phase <= point.phase);
        const condition = doc.conditions.find((c) => c.branch === branch && c.edge === id);
        const refs = [
          edge.ref,
          ...words(point.refs).map((pair) => {
            const [file, line] = pair.split(':');
            return cite(file, Number(line));
          }),
        ];
        if (condition) {
          refs.push(condition.at);
        }
        const unique = [...new Map(refs.map((r) => [`${r.path}#${r.line}`, r])).values()];
        const checks = words(point.checks).map(assertion);
        assert.equal(Boolean(checks.length), Boolean(point.scope), id);
        paths.push(...unique.map((r) => r.path));
        tests.push(...checks.map((r) => r.path));
        return {
          id,
          topic,
          branch,
          phase: point.phase,
          actor: edge.from,
          title: point.title,
          fact: point.fact,
          refs: unique,
          checks,
          scope: point.scope,
          level: !checks.length ? '仅源码' : point.indirect ? '间接证据' : '直接断言',
        };
      });
      assert.equal(steps[0].phase, 0);
      assert.equal(steps.at(-1).phase, 2);
      assert(steps.some((s) => s.checks.length));
      return { ...item, steps };
    });
    // 任意一对都必须有首个不同判断。即使复用关系编号，仍要分别注明本步结论。
    for (const a of cases) {
      for (const b of cases) {
        if (a !== b) {
          assert(
            a.steps.some(
              (s, i) =>
                b.steps[i] &&
                (s.id !== b.steps[i].id || s.fact !== b.steps[i].fact || s.title !== b.steps[i].title),
            ),
            `${a.id} / ${b.id}`,
          );
        }
      }
    }
    return {
      ...group,
      cases,
      tool: tool.name,
      metadata: meta(`flows-${group.id}`, '业务推演', '独立条件对照', paths, tests),
    };
  });
}
