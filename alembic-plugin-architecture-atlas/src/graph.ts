import { select } from 'd3-selection';
import { zoom, zoomIdentity } from 'd3-zoom';
import ELK, { type ElkNode } from 'elkjs/lib/elk-api.js';
import {
  all,
  btn,
  type Doc,
  db,
  type Edge,
  edgeText,
  esc,
  icon,
  kind,
  match,
  member,
  proof,
  q,
  short,
} from './model';
import { resume, setReading } from './reading';

import { roundtrip } from './roundtrip';

const layoutBytes = document.querySelector('#layout-inline')?.textContent;
const workerUrl = layoutBytes
  ? URL.createObjectURL(
      new Blob([Uint8Array.from(atob(layoutBytes), (ch) => ch.charCodeAt(0))], {
        type: 'text/javascript',
      }),
    )
  : './elk-worker.min.js';
const elk = new ELK({ workerUrl });
const roles = [
  '宿主运行时',
  'MCP 合同',
  '服务',
  '生成管线',
  'Core 包',
  '构建',
  '外部依赖',
  '制品',
  'Codex',
  'Claude Code',
];
const palette = [
  '#9894ff',
  '#79acff',
  '#53d9be',
  '#e5ab61',
  '#52cee7',
  '#e299bc',
  '#a7b3cd',
  '#ecbe82',
  '#b89afa',
  '#67e0bf',
];
const tone = (file: string) => palette[roles.indexOf(kind(file))] || palette[0];
const ids = (edges: Edge[]) => [...new Set(edges.flatMap((e) => [e.from, e.to]))];
const ctx = document.createElement('canvas').getContext('2d')!;
ctx.font = '500 15px -apple-system, BlinkMacSystemFont, sans-serif';
function split(text: string, limit: number): string[] {
  const width = (s: string) => ctx.measureText(s).width;
  if (width(text) <= limit) {
    return [text];
  }
  const points = Array.from({ length: text.length - 1 }, (_, i) => i + 1);
  const score = (p: number) =>
    Math.abs(width(text.slice(0, p)) - width(text.slice(p))) +
    (/[A-Z]/.test(text[p]) || /[-/]/.test(text[p - 1]) ? 0 : 48);
  const i = points.sort((a, b) => score(a) - score(b))[0];
  return [...split(text.slice(0, i), limit), ...split(text.slice(i), limit)];
}
// 本专题诱导子图中的双向导入成对列出。运行时的调用和容器注入不能由这些边直接推出。
function fileReading(d: Doc) {
  const here = db.edges.filter((e) => d.edgeIds.includes(e.id));
  const pairs = here.flatMap((a) =>
    here.filter((b) => a.from < b.from && a.to === b.from && a.from === b.to).map((b) => [a, b]),
  );
  const cross = pairs
    .map(
      ([a, b]) =>
        `<p><a href="#/files/${d.id}?edge=${a.id}">${esc(short(a.from))} → ${esc(short(a.to))} · ${a.kind}</a>　<a href="#/files/${d.id}?edge=${b.id}">回边 · ${b.kind}</a></p>`,
    )
    .join('');
  return `<details class="proof fileGuide"><summary>如何读成员、回边和间接协作</summary><p>这组入口之间有 ${here.length} 条直接引用。箭头从导入方指向依赖，展开条目可按成员查看使用行。再导出提供可见入口，动态导入标出潜在加载点，均不能单独证明请求已经执行。</p>
 ${cross ? `<h3>这组文件里的双向引用</h3>${cross}<p>如果回边只导入类型，编译后未必有对应调用。</p>` : '<p>专题内没有发现成对的反向导入。这里只检查两份文件彼此直接引用，不能排除长环或运行时协作。</p>'}
 <p>没有直接导入时，沿再导出、注册或服务取值点核对实际消费者。<a href="#/flow/${d.id}">查看带条件的关系图 ↗</a></p></details>`;
}
export function graphShell(d: Doc, file: boolean) {
  const tabs = file ? ['入口概览', '全图', '相邻', '上游', '下游'] : ['逐步读', '全图'];
  const layer = file ? '文件依赖' : `${d.type}图`;
  return `<section class="diagram ${file ? 'files' : 'flow'}" aria-label="${esc(file ? d.title : d.questionGraph)}" tabindex="0">
  <div class="gtitle">${icon(file ? 'Network' : 'Workflow')}<b>${layer}</b><span class="badge counts"></span>${file ? '' : `<label class="branchpick">条件<select aria-label="选择路径条件">${d.routes.map((path) => `<option value="${path.key}">${esc(path.label)}</option>`).join('')}</select></label>`}</div>
  ${file ? '' : '<div class="stageRow" aria-label="阶段概览"></div><div class="routeSummary" aria-live="polite"></div>'}
  <div class="toolbar">
  ${file ? '<input type="search" placeholder="文件、路径、符号或编号" aria-label="检索图中关系">' : `${btn('prev', '上一条关系', 'ArrowLeft')}<span class="progress" aria-live="polite"></span>${btn('next', '下一条关系', 'ArrowRight')}`}
  <div class="modes">${tabs.map((m, i) => btn(`mode${i}`, m, '', m)).join('')}</div>
  <div class="ops">${btn('out', '缩小', 'ZoomOut') + btn('in', '放大', 'ZoomIn') + btn('fit', '适配视图', 'Scan') + btn('reset', '恢复入口视图', 'RotateCcw') + btn('layout', '重新布局', 'RefreshCcw') + btn('full', '全屏', 'Maximize')}</div></div>
  <div class="plot"><svg class="canvas" role="group" aria-label="${file ? '导入方指向依赖。虚线为仅类型引用。' : '沿当前条件阅读；按左右键在这条路径内切换。'}"></svg><div class="hint"></div></div>
  ${file ? '' : '<div class="stepstrip" aria-label="当前路径步骤"></div>'}<div class="legend"></div><div class="inspect" aria-live="polite"></div></section>
  <h2 id="relations">关系与证据</h2><p class="muted">${file ? '箭头从引用方指向依赖。上游引用当前文件，下游是当前文件使用的模块。类型边不表示函数调用。' : '点击编号回到对应箭头。紫色为选中关系，青色为当前条件的路径。灰色分支仅供对照。'}</p>
  ${file ? fileReading(d) : ''}<div class="relations"></div>`;
}
export function mountGraph(d: Doc, file: boolean, deep = '') {
  const root = q('.diagram'),
    plot = q('.plot'),
    svg = plot.querySelector('svg')!,
    side = q('.inspect'),
    rows = q('.relations');
  const params = new URLSearchParams(location.hash.split('?')[1]);
  const universe = file ? db.edges.filter((e) => d.allIds.includes(e.id)) : d.flow;
  const byKey = new Map(universe.map((e) => [e.id, e]));
  const overview = universe.filter((e) => d.edgeIds.includes(e.id));
  const entry = universe.filter((e) => d.entryIds.includes(e.id));
  let edge = byKey.has(deep) ? deep : '';
  let path =
    d.routes.find((r) => r.key === params.get('branch') && (!edge || r.ids.includes(edge))) ||
    d.routes.find((r) => r.ids.includes(edge)) ||
    d.routes[0];
  let selected = file ? params.get('node') || '' : '',
    term = file ? params.get('q') || '' : '';
  let mode = Number(params.get('mode') || 0);
  if (!(file ? [0, 1, 2, 3, 4, 5] : [0, 1]).includes(mode)) {
    mode = 0;
  }
  if (selected && !universe.some((e) => e.from === selected || e.to === selected)) {
    selected = '';
  }
  let pivot = params.get('pivot') || selected;
  if (mode >= 2 && mode <= 4 && !pivot) {
    mode = 0;
  }
  if (file && edge && mode === 0 && !d.entryIds.includes(edge)) {
    mode = d.edgeIds.includes(edge) ? 5 : 1;
  }
  const requestedStage = Number(params.get('stage')) - 1;
  const requestedEdge = d.stages[requestedStage]?.ids.find((key) => path.ids.includes(key));
  if (!file && !edge && requestedEdge) {
    edge = requestedEdge;
  }
  let stage = Math.max(
    0,
    d.stages.findIndex((s) => s.ids.includes(edge || path.ids[0])),
  );
  let vertical = params.get('flip') === '1',
    generation = 0,
    current: Edge[] = [],
    W = 0,
    H = 0;
  let centers = new Map<string, { x: number; y: number }>();
  const coords = params.get('view')?.split(',').map(Number);
  let initial = true,
    restoring = false,
    view = '',
    disposed = false;
  const stageEdges = () => path.ids.filter((id) => d.stages[stage].ids.includes(id));
  // 从推演进入时，同一原图分支还可能对应两种业务结论。按情境收窄证据，切到其他条件即恢复原图说明。
  const [walkId, caseId] = (params.get('walk') || '').split('.');
  const scene = !file
    ? db.walks.find((w) => w.id === walkId)?.cases.find((c) => c.id === caseId)
    : undefined;
  const scoped = (e: Edge): Edge => {
    const point = scene?.steps.find((s) => s.branch === path.key && s.id === e.id);
    if (point) {
      return {
        ...e,
        why: point.fact,
        branch: undefined,
        check: point.checks[0],
        scope: point.scope,
        level: point.level,
        ref: point.refs[0],
        related: [...point.refs.slice(1), ...point.checks.slice(1)],
      };
    }
    const spec = d.conditions.find((c) => c.branch === path.key && c.edge === e.id);
    if (!spec) {
      return e;
    }
    const secondary = [e.ref!, ...(e.related || [])].filter(
      (ref) => ref.path !== spec.at.path || ref.line !== spec.at.line,
    );
    return {
      ...e,
      label: spec.label,
      why: spec.why,
      check: spec.check,
      ref: spec.at,
      related: secondary,
      branch: undefined,
      level: `${spec.scope.split(' · ')[0]}断言`,
      scope: spec.scope.split(' · ')[1],
    };
  };
  const pathSequence = () => path.ids.map((id) => scoped(byKey.get(id)!));
  const stepNo = () => Math.max(0, path.ids.indexOf(edge));
  const selectKey = (e: Edge) => {
    edge = e.id;
    selected = '';
    if (!file) {
      if (!path.ids.includes(edge)) {
        path = d.routes.find((p) => p.ids.includes(edge))!;
      }
      stage = d.stages.findIndex((s) => s.ids.includes(edge));
    }
  };
  function keep() {
    if (initial || restoring || disposed) {
      return;
    }
    setReading({
      branch: !file ? path.key : undefined,
      stage: !file ? String(stage + 1) : undefined,
      edge,
      node: selected,
      mode: mode ? String(mode) : '',
      q: term,
      flip: vertical ? '1' : '',
      view,
      pivot: mode >= 2 && mode <= 4 ? pivot : '',
    });
  }
  function showStages() {
    if (file) {
      return;
    }
    q<HTMLSelectElement>('.branchpick select', root).value = path.key;
    const sr = q('.stageRow', root);
    const previousFocus = (document.activeElement as HTMLElement)?.dataset?.stage;
    sr.innerHTML = d.stages
      .map((s, i) => {
        const n = s.ids.filter((id) => path.ids.includes(id)).length;
        return `<button data-stage="${i + 1}" aria-current="${i === stage ? 'step' : 'false'}" ${n ? '' : 'disabled'}><small>0${i + 1}</small><span>${esc(s.title)}</span><em>${n || '跳过'}</em></button>`;
      })
      .join('');
    all('[data-stage]', root).forEach(
      (b, i) =>
        (b.onclick = () => {
          const first = path.ids.find((id) => d.stages[i].ids.includes(id));
          if (first) {
            mode = 0;
            moveTo(byKey.get(first)!);
            q<HTMLButtonElement>(`[data-stage="${i + 1}"]`, root).focus({ preventScroll: true });
          }
        }),
    );
    if (previousFocus) {
      q<HTMLButtonElement>(`[data-stage="${previousFocus}"]`, sr)?.focus({ preventScroll: true });
    }
    const scenario = scene?.steps.some((s) => s.topic === d.id && s.branch === path.key)
      ? `${scene.label} · `
      : '';
    q('.routeSummary', root).innerHTML =
      `<strong>${esc(scenario + path.label)}</strong>　${esc(path.summary)}`;
    q('.progress', root).textContent = `${stepNo() + 1} / ${path.ids.length}`;
    root.dataset.branch = path.key;
    root.dataset.stage = String(stage + 1);
  }
  function localEdges() {
    if (file) {
      if (term) {
        return universe.filter((e) =>
          match([edgeText(e), symbolText(e.from), symbolText(e.to)].join(' '), term),
        );
      }
      if (mode === 0) {
        return plot.clientWidth < 570
          ? [entry.find((e) => e.id === edge) ?? entry.find((e) => e.from === d.main[0]) ?? entry[0]]
          : entry;
      }
      if (mode === 5) {
        return overview;
      }
      return universe.filter(
        (e) => mode === 1 || (mode !== 4 && e.to === pivot) || (mode !== 3 && e.from === pivot),
      );
    }
    if (mode === 1 || d.id === '01') {
      return universe.map(scoped);
    }
    const group = stageEdges(),
      selectedIndex = Math.max(0, group.indexOf(edge));
    const size = plot.clientWidth < 570 ? 1 : 2;
    const start = Math.min(selectedIndex, Math.max(0, group.length - size));
    return group.slice(start, start + size).map((id) => scoped(byKey.get(id)!));
  }
  function moveTo(e: Edge) {
    selectKey(e);
    if (!file) {
      showStages();
      controls();
    }
    const next = localEdges();
    const update = scoped(e);
    if (
      current.map((e) => e.id + e.label).join() === next.map((e) => e.id + e.label).join() &&
      root.dataset.ready === '1' &&
      (file || root.dataset.drawn === path.key)
    ) {
      choose(update);
    } else {
      void render();
    }
  }
  const el = select(svg);
  const nav = zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.035, 3.2])
    .filter((evt) => evt.type !== 'wheel' || evt.ctrlKey || evt.metaKey)
    .on('zoom', (evt) => {
      el.select('.viewport').attr('transform', evt.transform.toString());
    });
  nav.on('end', (event) => {
    if (restoring || !W || root.dataset.ready !== '1') {
      return;
    }
    const t = event.transform;
    const [x, y] = t.invert([plot.clientWidth / 2, plot.clientHeight / 2]);
    view = [t.k, x, y].map((n) => n.toFixed(6)).join(',');
    keep();
  });
  el.call(nav).on('dblclick.zoom', null);
  function center(x: number, y: number, k: number) {
    el.call(
      nav.transform,
      zoomIdentity.translate(plot.clientWidth / 2 - x * k, plot.clientHeight / 2 - y * k).scale(k),
    );
  }
  function fit(reading = false) {
    const k = Math.min(1.12, (plot.clientWidth - 34) / W, (plot.clientHeight - 32) / H);
    if (reading && k < (file ? 0.84 : 0.88)) {
      const start = centers.get(d.main.find((n) => centers.has(n)) || current[0].from)!;
      const clamp = (v: number, max: number, frame: number) =>
        max <= frame ? max / 2 : Math.min(Math.max(v, frame / 2), max - frame / 2);
      center(clamp(start.x, W, plot.clientWidth), clamp(start.y, H, plot.clientHeight), 1);
    } else {
      center(W / 2, H / 2, k);
    }
  }
  const symbolText = (name: string) => db.defs[name]?.map((a) => a[0]).join(' ') || '';
  function info(e: Edge) {
    if (file) {
      const uses = [...new Set(e.members?.flatMap((m) => m.uses) || [])].sort((a, b) => a - b);
      const excerpts = uses.length
        ? `<details class="proof"><summary>查看 ${uses.length} 处使用行</summary>${uses.map((n) => `<a class="use" href="#/index?path=${encodeURIComponent(e.from)}&line=${n}">L${n}　${esc(db.sampleLines[e.from]?.[n])}</a>`).join('')}</details>`
        : '';
      return `<div class="mono">${esc(e.from)}:${e.line} → ${esc(e.to)}</div><p><b>${e.kind}</b> · ${esc(e.spec)}<br>${esc(member(e) || '整模块引用，未绑定具名成员')}</p><a href="#/index?path=${encodeURIComponent(e.from)}&line=${e.line}">查看导入位置与文件索引 ↗</a>${excerpts}`;
    }
    const bound = e.check
      ? `<div class="bound"><strong>${esc(e.level)}</strong> ${esc(e.scope)}${proof(e.check)}</div>`
      : '';
    return `<p>${esc(e.why)}</p>${e.branch ? `<p><b>其他情况</b>　${esc(e.branch)}</p>` : ''}${proof(e.ref!)}${(e.related || []).map(proof).join('')}${bound || `<small>${esc(e.level)}</small>`}`;
  }
  function hint(text: string) {
    q('.hint').textContent = text;
  }
  function highlight(node: string, id: string) {
    const near = current.filter((e) => (id ? e.id === id : e.from === node || e.to === node));
    const activeNodes = file ? [] : ids(pathSequence());
    const around = ids(near);
    all('[data-node]', plot).forEach((a) => {
      a.classList.toggle(
        'dim',
        file
          ? !!(node || id) && !around.includes(a.dataset.node!)
          : !activeNodes.includes(a.dataset.node!) && !around.includes(a.dataset.node!),
      );
      a.classList.toggle('picked', a.dataset.node === selected);
      a.classList.toggle('lit', a.dataset.node === node || (!!id && around.includes(a.dataset.node!)));
    });
    all('[data-e]', plot).forEach((a) => {
      const active = near.some((e) => e.id === a.dataset.e);
      const onPath = !file && path.ids.includes(a.dataset.e!);
      a.classList.toggle('pathEdge', onPath);
      a.classList.toggle('dim', file ? !!(node || id) && !active : !onPath && !active);
      a.classList.toggle('lit', active);
    });
  }
  function choose(e: Edge, move = true) {
    selectKey(e);
    showStages();
    root.dataset.anchor = `edge=${e.id}`;

    highlight('', edge);
    if (move && centers.has(e.from) && centers.has(e.to)) {
      const a = centers.get(e.from)!,
        b = centers.get(e.to)!;
      const k = Math.min(
        1.1,
        (plot.clientWidth - 28) / (Math.abs(b.x - a.x) + 200),
        (plot.clientHeight - 22) / (Math.abs(b.y - a.y) + 90),
      );
      center((a.x + b.x) / 2, (a.y + b.y) / 2, Math.max(0.08, k));
    }
    side.innerHTML = `<div class="row"><b>${esc(file ? short(e.from) : e.from)} → ${esc(file ? short(e.to) : e.to)}</b><span class="badge">${e.id}</span></div>${info(e)}<button class="txt" data-act="evidence">在证据表定位 ↓</button>`;
    q('[data-act=evidence]', side).onclick = async () => {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
      root.classList.remove('expanded');
      q(`#${edge}`).scrollIntoView({ block: 'center' });
      q(`#${edge} button`).focus({ preventScroll: true });
    };
    all('.rel', rows).forEach((a) => a.classList.toggle('active', a.id === edge));
    if (!file) {
      const strip = q('.stepstrip', root);
      all('[data-pick]', strip).forEach((b) => {
        const current = b.dataset.pick === edge;
        b.classList.toggle('active', current);
        if (current) {
          strip.scrollLeft = b.offsetLeft - strip.offsetLeft - 20;
        }
      });
    }
    keep();
    hint(e.label || e.spec || '');
    controls();
  }
  function pick(node: string) {
    selected = node;
    delete root.dataset.anchor;
    edge = '';
    highlight(node, '');
    const near = current.filter((e) => e.from === node || e.to === node);
    if (file && mode < 2) {
      pivot = node;
    }
    side.innerHTML = `<b class="mono">${esc(node)}</b> ${file && db.defs[node] ? `<a href="#/index?path=${encodeURIComponent(node)}">逐文件索引 ↗</a>` : ''}<div class="wrap">${near.map((e) => `<button class="txt" data-ref="${e.id}">${e.id} · ${esc(e.label || short(e.from === node ? e.to : e.from))}</button>`).join('')}</div>`;
    all('[data-ref]', side).forEach(
      (b) => (b.onclick = () => moveTo(near.find((e) => e.id === b.dataset.ref)!)),
    );
    controls();
    keep();
  }
  function controls() {
    all('.modes button', root).forEach((b, i) => {
      b.classList.toggle('active', i === mode);
      (b as HTMLButtonElement).disabled = i > 1 && !selected;
      b.setAttribute('aria-pressed', String(mode === i));
    });
  }
  function table() {
    rows.innerHTML = (file ? current : mode === 1 ? universe : pathSequence())
      .map(
        (e) =>
          `<div class="rel" id="${e.id}"><button class="txt" title="定位到图中" data-edge="${e.id}">${icon('Scan')}${e.id}</button><div><b>${esc(file ? short(e.from) : e.from)} → ${esc(file ? short(e.to) : e.to)}</b>　${esc(e.label)}${info(e)}</div></div>`,
      )
      .join('');
    all('[data-edge]', rows).forEach(
      (b) =>
        (b.onclick = () => {
          if (document.fullscreenElement) {
            void document.exitFullscreen();
          }
          root.scrollIntoView({ block: 'start' });
          moveTo(byKey.get(b.dataset.edge!)!);
        }),
    );
  }
  async function render() {
    const seq = ++generation;
    const focusToken = root.contains(document.activeElement)
      ? (document.activeElement as HTMLElement)?.dataset?.pick
      : undefined;
    root.dataset.ready = '0';
    root.dataset.mode = String(mode);
    root.dataset.topic = d.id;
    delete root.dataset.anchor;
    view = '';
    controls();
    showStages();
    current = localEdges();
    if (edge && !current.some((e) => e.id === edge)) {
      if (file) {
        mode = 1;
        term = '';
        pivot = '';
        current = localEdges();
      } else {
        edge = '';
      }
    }
    const nodes = ids(current);
    q('.counts').textContent = `${nodes.length} 节点 · ${current.length} 关系`;
    table();
    svg.innerHTML = '';
    side.textContent = '';

    if (!current.length) {
      q('.legend').textContent = '';
      hint('此范围没有匹配关系，请更换关键词或范围');
      root.dataset.ready = 'empty';
      initial = false;
      keep();
      if (selected) {
        pick(selected);
      }
      return;
    }
    hint('正在计算正交布局…');
    const column = plot.clientWidth < 570 !== vertical;
    // 紧凑屏幕优先让整条往返关系同时出现。重新布局时仍可切换方向。
    const paired = file ? undefined : roundtrip(current, nodes, plot.clientWidth < 869 !== vertical);
    const labels = nodes.map((n) => {
      // 最短无歧义后缀。两端的 bin/alembic-start.mjs 也要能区分。
      let name = short(n);
      const parts = n.split('/');
      for (
        let depth = 2;
        depth <= parts.length && nodes.some((b) => b !== n && (b === name || b.endsWith(`/${name}`)));
        depth++
      ) {
        name = parts.slice(-depth).join('/');
      }
      return split(file ? name : n, file ? 169 : 160);
    });
    const id = (p: string) => `v${nodes.indexOf(p)}`;
    root.classList.toggle('horizontal-pair', !!paired && paired.width! > paired.height!);
    const result: ElkNode =
      paired ??
      (await elk.layout({
        id: 'root',
        layoutOptions: {
          'elk.algorithm': 'layered',
          'elk.direction': column ? 'DOWN' : 'RIGHT',
          'elk.edgeRouting': 'ORTHOGONAL',
          'elk.spacing.nodeNode': mode === 0 ? '34' : '54',
          'elk.layered.spacing.nodeNodeBetweenLayers':
            mode === 0 ? (file ? '59' : '26') : file ? '92' : '54',
          'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
          'elk.layered.spacing.edgeNodeBetweenLayers': '22',
          'elk.spacing.edgeEdge': '16',
        },
        children: nodes.map((n, i) => ({
          id: id(n),
          width: file
            ? 188
            : Math.max(
                122,
                Math.min(
                  182,
                  Math.ceil(Math.max(...labels[i].map((l) => ctx.measureText(l).width))) + 26,
                ),
              ),
          height: Math.max(64, labels[i].length * 19 + 18),
        })),
        edges: current.map((e) => ({
          id: e.id,
          sources: [id(e.from)],
          targets: [id(e.to)],
          labels: file
            ? []
            : [{ text: e.label!, width: Math.max(64, (e.label?.length || 1) * 13 + 12), height: 22 }],
        })),
      }));
    if (seq !== generation || !root.isConnected) {
      return;
    }
    W = result.width!;
    H = result.height!;
    centers = new Map();
    // 布局器有权重排边和节点。显示内容、点击命中和证据编号必须按身份关联。
    const byId = new Map(current.map((e) => [e.id, e]));
    const links = result
      .edges!.map((p) => {
        const s = p.sections![0],
          e = byId.get(p.id)!,
          l = p.labels?.[0];
        const points = [s.startPoint, ...(s.bendPoints || []), s.endPoint]
          .map((a) => `${a.x},${a.y}`)
          .join(' ');
        return `<g data-e="${e.id}" data-from="${esc(e.from)}" data-to="${esc(e.to)}" data-kind="${e.kind || (paired ? e.role : 'flow') || 'flow'}" tabindex="0" role="button" aria-label="${esc(`${e.id} ${e.from} 到 ${e.to}`)}"><title>${esc(edgeText(e))}</title><polyline class="hit" points="${points}"/><polyline class="line" points="${points}" marker-end="url(#tip)"/>${l ? `<rect x="${l.x}" y="${l.y}" width="${l.width}" height="22" rx="4" fill="#131927"/><text x="${l.x! + l.width! / 2}" y="${l.y! + 15}">${esc(l.text)}</text>` : ''}</g>`;
      })
      .join('');
    const boxes = result
      .children!.map((p) => {
        const i = Number(p.id.slice(1)),
          n = nodes[i],
          w = p.width!,
          h = p.height!,
          x = p.x! + w / 2,
          y = p.y! + h / 2;
        centers.set(n, { x, y });
        return `<g role="button" tabindex="0" data-node="${esc(n)}" aria-label="${esc(n)}" transform="translate(${x} ${y})" style="color:${file ? tone(n) : palette[i % 5]}"><title>${esc(n)}</title><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="10"/>${labels[i].map((line, j) => `<text y="${5 + (j - (labels[i].length - 1) / 2) * 19}">${esc(line)}</text>`).join('')}</g>`;
      })
      .join('');
    svg.innerHTML = `<defs><marker id="tip" markerWidth="7" markerHeight="7" orient="auto" refX="6" refY="3"><path d="M0 0 L6 3 0 6Z" fill="#acbddb"/></marker></defs><g class="viewport">${links}${boxes}</g>`;
    all('[data-node],[data-e]', plot).forEach((a) => {
      const { node = '', e = '' } = a.dataset,
        r = current.find((b) => b.id === e);
      a.onpointerenter = () => {
        highlight(node, e);
        hint(r ? `${r.label || r.spec} · ${r.id} ${member(r)}` : node);
      };
      a.onpointerleave = () => {
        highlight(selected, edge);
        hint('拖动画布 · ⌘ / Ctrl + 滚轮缩放 · 点选查看证据');
      };
      a.onclick = () => (r ? moveTo(r) : pick(node));
      a.onkeydown = (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          if (r) {
            moveTo(r);
          } else {
            pick(node);
          }
        }
      };
    });
    q('.legend').innerHTML = file
      ? [...new Set(nodes.map(kind))]
          .map((k) => `<span><i style="background:${palette[roles.indexOf(k)]}"></i>${k}</span>`)
          .join('')
      : '<span>按 ← → 沿所选条件阅读 · 点选箭头查看依据</span>';
    if (paired) {
      q('.legend').insertAdjacentHTML('beforeend', '<span class="replyMark">↩ 绿色虚线为返回</span>');
    }
    if (file && current.some((e) => e.kind?.includes('type'))) {
      q('.legend').insertAdjacentHTML('beforeend', '<span>┄ 仅类型引用</span>');
    }
    const hidden = universe.length - current.length;
    const legend = q('.legend', root);
    if (hidden > 0) {
      legend.insertAdjacentHTML(
        'beforeend',
        `<button data-expand="all">展开其余 ${hidden} 条 →</button>`,
      );
      q('[data-expand=all]', root).onclick = () => {
        mode = 1;
        term = '';
        selected = pivot = '';
        edge = '';
        if (file) {
          q<HTMLInputElement>('input', root).value = '';
        }
        void render();
      };
    }
    if (file && mode === 0 && overview.length > entry.length) {
      legend.insertAdjacentHTML(
        'beforeend',
        `<button data-expand="topic">专题内 ${overview.length} 条</button>`,
      );
      q('[data-expand=topic]', root).onclick = () => {
        mode = 5;
        edge = '';
        void render();
      };
    }
    if (!file) {
      const detail = q('.stepstrip', root);
      detail.innerHTML = pathSequence()
        .map(
          (e, i) =>
            `<button data-pick="${e.id}" title="${esc(`${e.from} → ${e.to}`)}">${i + 1} ${esc(e.label)}</button>`,
        )
        .join('');
      all('[data-pick]', detail).forEach(
        (b) => (b.onclick = () => moveTo(byKey.get(b.dataset.pick!)!)),
      );
    }
    legend.insertAdjacentHTML(
      'beforeend',
      '<span class="gesture">拖动平移 · ⌘ / Ctrl + 滚轮缩放</span>',
    );
    hint(paired ? '点选箭头查证据' : '拖动画布 · 点选查看依据');
    fit(mode !== 1 || !!term);
    restoreChoice();
    root.dataset.drawn = path.key;
    root.dataset.ready = '1';
    if (focusToken) {
      q(`[data-pick="${focusToken}"]`, root)?.focus({ preventScroll: true });
    }
    if (initial) {
      if (
        coords?.length === 3 &&
        coords.every(Number.isFinite) &&
        coords[0] > 0.034 &&
        coords[0] <= 3.2
      ) {
        restoring = true;
        center(coords[1], coords[2], coords[0]);
        view = coords.join(',');
        restoring = false;
        keepVisible();
      }
      initial = false;
      resume();
    } else {
      keep();
    }
  }
  function keepVisible() {
    const active = all('[data-e]', root).find((el) => el.dataset.e === edge);
    if (!active) {
      return;
    }
    const r = active.getBoundingClientRect(),
      v = plot.getBoundingClientRect();
    if (r.left < v.left || r.right > v.right || r.top < v.top || r.bottom > v.bottom) {
      const e = byKey.get(edge)!;
      const a = centers.get(e.from)!,
        b = centers.get(e.to)!;
      const k = Number(view.split(',')[0]) || 1;
      center(
        (a.x + b.x) / 2,
        (a.y + b.y) / 2,
        Math.min(k, (v.width - 24) / (r.width / k + 1), (v.height - 22) / (r.height / k + 1)),
      );
    }
  }
  function restoreChoice() {
    const target = current.find((e) => e.id === edge);
    if (target) {
      choose(target, mode !== 0 || (!!file && !!deep));
    } else if (selected && centers.has(selected)) {
      pick(selected);
    } else if (!file) {
      highlight('', '');
      side.innerHTML = `<b>${esc(d.stages[stage].title)}</b>　${esc(current[0].why)}`;
    } else {
      side.innerHTML = `<b>从 ${esc(short(d.main[0]))} 读起</b>　上游是引用者，下游是被引用的文件。`;
    }
  }
  function go(delta: number) {
    const sequence = pathSequence();
    moveTo(
      sequence[((edge ? stepNo() : delta < 0 ? 0 : -1) + delta + sequence.length) % sequence.length],
    );
  }
  if (!file) {
    q<HTMLSelectElement>('.branchpick select', root).onchange = (e) => {
      path = d.routes.find((p) => p.key === (e.target as HTMLSelectElement).value)!;
      const unique = path.ids.find(
        (id) => !d.routes.filter((r) => r !== path).some((r) => r.ids.includes(id)),
      );
      const goal = path.ids.find((id) => d.stages[stage].ids.includes(id));
      const focus =
        d.conditions.find((c) => c.branch === path.key)?.edge || unique || goal || path.ids[0];
      mode = 0;
      moveTo(byKey.get(focus)!);
    };
  }
  all('.toolbar button', root).forEach(
    (b) =>
      (b.onclick = () => {
        const op = b.dataset.act!;
        if (op.startsWith('mode')) {
          mode = +op.slice(-1);
          edge = '';
          term = '';
          pivot = selected;
          if (mode < 2) {
            selected = '';
          }
          if (!file && mode === 0) {
            stage = d.stages.findIndex((s) => s.ids.includes(path.ids[0]));
          }
          if (file) {
            q<HTMLInputElement>('input', root).value = '';
          }
          void render();
        }
        if (op === 'prev' || op === 'next') {
          go(op === 'prev' ? -1 : 1);
        }
        if (op === 'reset') {
          mode = 0;
          term = '';
          selected = edge = pivot = '';
          vertical = false;
          path = d.routes[0];
          stage = d.stages.findIndex((s) => s.ids.includes(path.ids[0]));
          if (file) {
            q<HTMLInputElement>('input', root).value = '';
          }
          void render();
        }
        if (op === 'fit') {
          fit();
        }
        if (op === 'in' || op === 'out') {
          el.call(nav.scaleBy, op === 'in' ? 1.25 : 0.8);
        }
        if (op === 'layout') {
          vertical = !vertical;
          void render();
        }
        if (op === 'full') {
          if (document.fullscreenElement) {
            void document.exitFullscreen();
          } else if (root.requestFullscreen) {
            void root.requestFullscreen().catch(() => root.classList.toggle('expanded'));
          } else {
            root.classList.toggle('expanded');
          }
        }
      }),
  );
  if (file) {
    q<HTMLInputElement>('input', root).oninput = (e) => {
      term = (e.target as HTMLInputElement).value;
      mode = term ? 1 : 0;
      selected = edge = '';
      void render();
    };
  }
  if (file) {
    q<HTMLInputElement>('input', root).value = term;
  }
  if (!file && !edge && d.id !== '01' && mode === 0) {
    edge = path.ids[0];
  }
  root.onkeydown = (e) => {
    if (
      !file &&
      !(e.target instanceof HTMLSelectElement) &&
      ['ArrowRight', 'ArrowLeft'].includes(e.key)
    ) {
      e.preventDefault();
      go(e.key === 'ArrowRight' ? 1 : -1);
    }
  };
  let compact = plot.clientWidth < 869;
  let lastWidth = plot.clientWidth;
  const resize = new ResizeObserver(() => {
    if (!W || Math.abs(lastWidth - plot.clientWidth) < 1) {
      return;
    }
    const before = lastWidth;
    lastWidth = plot.clientWidth;
    if (before < 570 !== lastWidth < 570) {
      void render();
      return;
    }
    if (!file && d.id === '01' && compact !== plot.clientWidth < 869) {
      compact = plot.clientWidth < 869;
      void render();
      return;
    }
    if (W && root.dataset.ready === '1') {
      const chosen = current.find((e) => e.id === edge);
      if (chosen) {
        choose(chosen);
      } else {
        fit(mode !== 1 || !!term);
      }
    }
  });
  resize.observe(plot);
  void render();
  return () => {
    disposed = true;
    generation++;
    resize.disconnect();
  };
}
