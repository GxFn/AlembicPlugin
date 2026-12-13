import { strict as assert } from 'node:assert';
import { assertion, cite, defs, documents, edges, meta, pathOf, registry } from './compile.mjs';
import { read, source } from './inventory.mjs';
import { operationsFor } from './operations.mjs';
import { compileWalks } from './walks.mjs';

const rows = (file) =>
  read(`maps/${file}.txt`)
    .trim()
    .split('\n')
    .map((row) => row.split('|'));
function ref(input) {
  const [key, anchor] = input.split(':');
  const path = pathOf(key);
  const line = Number(anchor) || defs[path]?.find((a) => a[0] === anchor)?.[1];
  assert(line, `定义不存在 ${input}`);
  return cite(path, line);
}
const schemaPath = pathOf('mcp-tools');
export function tools() {
  return rows('tools').map(
    ([
      stem,
      topic,
      module,
      title,
      effect,
      skill,
      input,
      handler,
      service,
      core,
      success,
      failure,
      host,
      test,
      level,
      sites,
    ]) => {
      const name = `alembic_${stem}`,
        occ = registry[name];
      assert(occ, `未登记工具 ${name}`);
      // tool-catalog.ts 明确按 LOCAL_TOOLS → TOOLS 的顺序合并，不能把目录扫描顺序当作覆盖顺序。
      const decl = occ.find((o) => o.file === pathOf('tools')) ?? occ[0];
      const isLocal = module === '本地控制',
        isRead = module === '公开查询';
      const route = isLocal ? 'local-tool-dispatcher' : isRead ? 'embedded-executor' : 'McpServer';
      const schemaName = decl.schema.match(/zodToMcpSchema\((\w+)\)/)?.[1];
      const symbol =
        {
          _RescanSchema: 'RescanInput',
          _EvolveSchema: 'EvolveInput',
          _ConsolidateSchema: 'ConsolidateInput',
        }[schemaName] || schemaName;
      const handlers = handler.split(',').map(ref);
      const refs = [
        ...occ.map((o) => cite(o.file, o.line)),
        cite(route, isLocal ? `case '${name}'` : isRead ? `name === '${name}'` : `${name}: (ctx`, true),
        ...handlers,
        ...sites.split(',').map(ref),
      ];
      let schema = decl.schema;
      if (symbol) {
        const def = defs[schemaPath].find((d) => d[0] === symbol);
        assert(def, `Schema 缺失 ${name}`);
        refs.push(cite(schemaPath, def[1]));
        schema = source(schemaPath)
          .split('\n')
          .slice(def[1] - 1, def[2])
          .join('\n');
      }
      const sample = assertion(test);
      const output = isLocal
        ? 'localOut'
        : ['work', 'code_guard', 'prime'].includes(stem)
          ? 'publicOut'
          : isRead
            ? { search: 'search-output', recipe_map: 'recipe-map-output', graph: 'graph-output' }[stem]
            : 'coreOut';
      refs.push(cite(output, `'${name}'`));
      // 目录上公布的合同、分支选择和 Handler 的实际输入要能分别定位。
      const fields = occ.length;
      const responsibilities = [
        '声明位置',
        '分发条件',
        '处理器定义',
        '执行与校验',
        '输入 Schema',
        '输出投影',
        'Core 导入',
      ];
      const labels = refs.map((r, i) =>
        i < fields
          ? responsibilities[0]
          : i === fields
            ? responsibilities[1]
            : i < fields + 1 + handlers.length
              ? responsibilities[2]
              : i === refs.length - 1
                ? responsibilities[5]
                : symbol && i === refs.length - 2
                  ? responsibilities[4]
                  : responsibilities[3],
      );
      const corePath = core.match(/^[\w/-]+$/) ? `@alembic/core/${core}` : core;
      if (corePath.startsWith('@alembic/')) {
        const relevant = new Set(refs.map((r) => r.path));
        const candidate = edges.find(
          (e) => e.to === corePath && relevant.has(e.from) && e.kind !== 'type',
        );
        assert(candidate, `缺少 Core 入口 ${corePath}`);
        refs.push(cite(candidate.from, candidate.line));
        labels.push(responsibilities[6]);
      }
      const { field, operations } = operationsFor(name, schema);
      const opPaths = operations.flatMap((op) => [op.target, ...op.refs].map((site) => site.path));
      const metadata = meta(
        name,
        'MCP 合同',
        '静态声明与行为',
        refs
          .map((r) => r.path)
          .concat([
            ...opPaths,
            pathOf('tool-catalog'),
            pathOf('HostMcpServer'),
            pathOf('PluginToolSurfaceCatalog'),
            pathOf('skillDoc'),
          ]),
        [sample.path, ...operations.flatMap((op) => op.samples.map((s) => s.path))],
        [decl.file, pathOf(output)],
      );
      return {
        field,
        operations,
        hosts: ['Codex', 'Claude Code'],
        name,
        topic,
        module,
        title,
        effect,
        skill,
        input,
        handler,
        handlers,
        service,
        core: corePath,
        success,
        failure,
        host,
        level,
        refs,
        labels,
        schema,
        sample,
        metadata,
      };
    },
  );
}
export function extras() {
  const docs = documents(),
    flow = docs.flatMap((d) => d.flow);
  const observations = JSON.parse(read('plans/observed.json')),
    artifacts = JSON.parse(read('plans/artifacts.json'));
  const cases = rows('cases').map(([id, title, condition, result, link, test, branch]) => {
    const edge = `R-${link}`,
      topic = link.slice(0, 2);
    assert(
      flow.some((e) => e.id === edge),
      edge,
    );
    const check = assertion(test);
    assert(
      docs.find((d) => d.id === topic).routes.some((p) => p.key === branch && p.ids.includes(edge)),
      `情境路径不符 ${id}`,
    );
    return {
      id,
      title,
      condition,
      branch,
      result,
      topic,
      edge,
      check,
      metadata: meta(
        `case-${id}`,
        '情境',
        '条件推断',
        docs.find((d) => d.id === topic).metadata.sourcePaths,
        [check.path],
      ),
    };
  });
  const journeys = ['A', 'B', 'C'].map((id) => {
    const [kind, head, ...raw] = read(`maps/${id}.mmd`)
      .trim()
      .split('\n')
      .map((s) => s.trim());
    assert.equal(kind, 'sequenceDiagram');
    const [title, scope] = head.slice(3).split('|'),
      actors = new Map(),
      steps = [];
    while (raw[0]?.startsWith('participant ')) {
      const [, code, actor] = raw.shift().match(/^participant (P\d+) as (.+)$/);
      actors.set(code, actor);
    }
    while (raw.length) {
      const [step, why, fact, branch, key] = raw.shift().slice(3).split('|');
      const [, from, to, label] = raw.shift().match(/^(P\d+)->>(P\d+): (.+)$/);
      steps.push([step, actors.get(from), actors.get(to), label, why, fact, branch, key]);
    }
    const items = steps.map(([step, from, to, label, why, fact, branch, key]) => {
      const found = flow.find((e) => e.id === `R-${key}`);
      const r = found ? found.ref : ref(key);
      assert(from && to && why && branch && fact && step, `交接字段缺失 ${step}`);
      return {
        id: `J-${id}-${step}`,
        from,
        to,
        label,
        why,
        fact,
        branch,
        ref: r,
        edge: found?.id,
        check: found?.check,
        scope: found?.scope,
        level: found?.level,
      };
    });
    const checks = [
      ...new Set(
        items.flatMap(
          (item) => docs.find((d) => item.edge?.startsWith(`R-${d.id}-`))?.metadata.testPaths || [],
        ),
      ),
    ];
    return {
      id,
      title,
      scope,
      items,
      actors: [...actors.values()],
      metadata: meta(
        id,
        '交接时序',
        '可选教学路径',
        items.map((s) => s.ref.path),
        checks,
      ),
    };
  });
  const guides = ['start', 'journey', 'objects', 'principles'].map((id) => {
    const [head, ...parts] = read(`maps/${id}.md`).split('\n');
    const [title, ...ids] = head.split('|'),
      related = ids.map((key) => docs.find((d) => d.id === key));
    return {
      id,
      title,
      body: parts.join('\n'),
      related: ids,
      metadata: meta(
        `guide-${id}`,
        '初读',
        '跨专题解释',
        related.flatMap((d) => d.metadata.sourcePaths),
        related.flatMap((d) => d.metadata.testPaths),
      ),
    };
  });
  const direct = flow.filter((e) => e.level === '直接断言').length;
  const indirect = flow.filter((e) => e.level === '间接断言').length;
  const linked = flow.filter((e) => e.check).length;
  assert.equal(linked, direct + indirect);
  const coverage = { total: flow.length, direct, indirect, linked, sourceOnly: flow.length - linked };
  const catalog = tools();
  return {
    tools: catalog,
    walks: compileWalks(docs, catalog),
    cases,
    journeys,
    guides,
    observed: observations,
    artifacts,
    coverage,
  };
}
if (import.meta.main) {
  console.log(tools().map((t) => t.name));
}
