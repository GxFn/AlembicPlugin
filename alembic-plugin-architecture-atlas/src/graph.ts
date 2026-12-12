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

import { roundtrip } from './roundtrip';

const elk = new ELK({ workerUrl: './elk-worker.min.js' });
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
export function graphShell(d: Doc, file: boolean) {
  const tabs = file ? ['入口概览', '全图', '相邻', '上游', '下游'] : ['阅读', '全图'];
  return `<section class="diagram" aria-label="${file ? '文件依赖' : d.questionGraph}" tabindex="0">
 <div class="gtitle">${icon(file ? 'Network' : 'Workflow')}<b>${file ? `文件依赖 · ${d.title}` : d.questionGraph}</b><span class="badge counts"></span></div>
 <div class="toolbar">
 ${file ? '<input type="search" placeholder="文件、路径、符号或编号" aria-label="检索图中关系">' : `${btn('prev', '上一步', 'ArrowLeft')}<span class="progress" aria-live="polite"></span>${btn('next', '下一步', 'ArrowRight')}`}
 <div class="modes">${tabs.map((m, i) => btn(`mode${i}`, m, '', m)).join('')}</div>
 <div class="ops">${btn('out', '缩小', 'ZoomOut') + btn('in', '放大', 'ZoomIn') + btn('fit', '适配', 'Scan') + btn('layout', '重新布局', 'RefreshCcw') + btn('full', '全屏', 'Maximize')}</div></div>
 <div class="plot"><svg class="canvas" role="group" aria-label="${file ? '箭头从导入文件指向依赖，类型引用没有运行时调用含义。' : '选择交接关系或使用左右键逐步阅读。'}"></svg><div class="hint"></div></div>
 <div class="legend"></div><div class="inspect" aria-live="polite"></div></section>
 <h2 id="relations">关系与证据</h2>
 <p class="muted">${file ? '上游指直接引用选中文件的文件，下游指该文件直接引用的依赖。全图展开专题入口的直接依赖，含类型、日志和外部包。L 后是使用行。' : '编号可以定位图中关系。左右键按讲解顺序浏览，条件分支不一定在同一次请求中执行。展开路径可看源码行。直接断言检查指定行为，间接断言只覆盖关联结果。'}</p>
 <div class="relations"></div>`;
}
export function mountGraph(d: Doc, file: boolean, deep = '') {
  const root = q('.diagram'),
    plot = q('.plot'),
    svg = plot.querySelector('svg')!,
    side = q('.inspect'),
    rows = q('.relations');
  const universe = file ? db.edges.filter((e) => d.allIds.includes(e.id)) : d.flow;
  const overview = file ? universe.filter((e) => d.edgeIds.includes(e.id)) : d.flow;
  let mode = 0,
    selected = '',
    edge = '',
    term = '',
    current: Edge[] = [],
    generation = 0,
    vertical = false;
  let W = 0,
    H = 0,
    step = 0;
  let centers = new Map<string, { x: number; y: number }>();
  const el = select(svg);
  const nav = zoom<SVGSVGElement, unknown>()
    .scaleExtent([0.035, 3.2])
    .filter((evt) => evt.type !== 'wheel' || evt.ctrlKey || evt.metaKey)
    .on('zoom', (evt) => {
      el.select('.viewport').attr('transform', evt.transform.toString());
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
    if (reading && k < (file ? 0.89 : 1.0)) {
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
    const around = ids(near);
    all('[data-node]', plot).forEach((a) => {
      a.classList.toggle('dim', !!(node || id) && !around.includes(a.dataset.node!));
      a.classList.toggle('lit', a.dataset.node === node || (!!id && around.includes(a.dataset.node!)));
    });
    all('[data-e]', plot).forEach((a) => {
      const active = near.some((e) => e.id === a.dataset.e);
      a.classList.toggle('dim', !!(node || id) && !active);
      a.classList.toggle('lit', active);
    });
  }
  function choose(e: Edge, move = true) {
    selected = '';
    edge = e.id;
    root.dataset.anchor = `edge=${e.id}`;
    step = universe.indexOf(e);
    highlight('', edge);
    if (move && centers.has(e.from) && centers.has(e.to)) {
      const a = centers.get(e.from)!,
        b = centers.get(e.to)!;
      const k = Math.min(
        1.1,
        (plot.clientWidth - 28) / (Math.abs(b.x - a.x) + 200),
        (plot.clientHeight - 22) / (Math.abs(b.y - a.y) + 90),
      );
      center((a.x + b.x) / 2, (a.y + b.y) / 2, Math.max(0.61, k));
    }
    side.innerHTML = `<div class="row"><b>${esc(file ? short(e.from) : e.from)} → ${esc(file ? short(e.to) : e.to)}</b><span class="badge">${e.id}</span></div>${info(e)}<button class="txt" data-act="evidence">在证据表定位 ↓</button>`;
    q('[data-act=evidence]', side).onclick = () => q(`#${edge}`).scrollIntoView({ block: 'center' });
    all('.rel', rows).forEach((a) => a.classList.toggle('active', a.id === edge));
    if (!file) {
      q('.progress').textContent = `${step + 1} / ${universe.length}`;
    }
    hint(e.label || e.spec || '');
    controls();
  }
  function pick(node: string) {
    selected = node;
    delete root.dataset.anchor;
    edge = '';
    highlight(node, '');
    const near = current.filter((e) => e.from === node || e.to === node);
    side.innerHTML = `<b class="mono">${esc(node)}</b> ${file && db.defs[node] ? `<a href="#/index?path=${encodeURIComponent(node)}">逐文件索引 ↗</a>` : ''}<div class="wrap">${near.map((e) => `<button class="txt" data-ref="${e.id}">${e.id} · ${esc(e.label || short(e.from === node ? e.to : e.from))}</button>`).join('')}</div>`;
    all('[data-ref]', side).forEach(
      (b) => (b.onclick = () => choose(near.find((e) => e.id === b.dataset.ref)!)),
    );
    controls();
  }
  function controls() {
    all('.modes button', root).forEach((b, i) => {
      b.classList.toggle('active', i === mode);
      (b as HTMLButtonElement).disabled = i > 1 && !selected;
    });
  }
  function table() {
    rows.innerHTML = current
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
          choose(current.find((e) => e.id === b.dataset.edge)!);
        }),
    );
  }
  async function render() {
    const seq = ++generation;
    delete root.dataset.anchor;
    controls();
    current =
      mode === 0 && !term
        ? overview
        : universe.filter(
            (e) => mode < 2 || (mode < 4 && e.to === selected) || (mode !== 3 && e.from === selected),
          );
    if (term) {
      current = current.filter((e) =>
        match([edgeText(e), symbolText(e.from), symbolText(e.to)].join(' '), term),
      );
    }
    const nodes = ids(current);
    q('.counts').textContent = `${nodes.length} 节点 · ${current.length} 关系`;
    table();
    svg.innerHTML = '';
    side.textContent = '';
    root.dataset.ready = '0';
    if (!current.length) {
      q('.legend').textContent = '';
      hint('此范围没有匹配关系，请更换关键词或范围');
      root.dataset.ready = 'empty';
      if (selected) {
        pick(selected);
      }
      return;
    }
    hint('正在计算正交布局…');
    const column = plot.clientWidth < 565 !== vertical;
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
          'elk.spacing.nodeNode': '54',
          'elk.layered.spacing.nodeNodeBetweenLayers': file ? '92' : '54',
          'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
          'elk.layered.spacing.edgeNodeBetweenLayers': '22',
          'elk.spacing.edgeEdge': '16',
        },
        children: nodes.map((n, i) => ({
          id: id(n),
          width: file ? 192 : 182,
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
      a.onclick = () => (r ? choose(r, false) : pick(node));
      a.onkeydown = (ev) => {
        if (ev.key === 'Enter') {
          if (r) {
            choose(r);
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
      : '<span>按 ← → 逐步读图 · 点击节点查看相连证据</span>';
    if (paired) {
      q('.legend').insertAdjacentHTML('beforeend', '<span class="replyMark">↩ 绿色虚线为返回</span>');
    }
    if (file && current.some((e) => e.kind?.includes('type'))) {
      q('.legend').insertAdjacentHTML('beforeend', '<span>┄ 仅类型引用</span>');
    }
    hint(paired ? '点选箭头查证据' : '拖动画布 · 点选查看依据');
    fit(mode !== 1 || !!term);
    const target = current.find((e) => e.id === edge);
    if (target) {
      choose(target);
    } else if (selected && nodes.includes(selected)) {
      pick(selected);
    } else if (!file) {
      q('.progress').textContent = `共 ${universe.length} 条`;
      side.innerHTML = `<b>从 ${esc(current[0].from)} 开始</b>　${paired ? '实线是请求，绿色虚线是返回。' : '可按左右键切换关系，也可以点选感兴趣的分支。'}`;
    }
    root.dataset.ready = '1';
  }
  function go(delta: number) {
    choose(universe[((edge ? step : delta < 0 ? 0 : -1) + delta + universe.length) % universe.length]);
  }
  all('.toolbar button', root).forEach(
    (b) =>
      (b.onclick = () => {
        const op = b.dataset.act!;
        if (op.startsWith('mode')) {
          mode = +op.slice(-1);
          edge = '';
          term = '';
          if (file) {
            q<HTMLInputElement>('input', root).value = '';
          }
          void render();
        }
        if (op === 'prev' || op === 'next') {
          go(op === 'prev' ? -1 : 1);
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
  if (deep && universe.some((e) => e.id === deep)) {
    edge = deep;
    if (!overview.some((e) => e.id === deep)) {
      mode = 1;
    }
  }
  root.onkeydown = (e) => {
    if (!file && ['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault();
      go(e.key === 'ArrowRight' ? 1 : -1);
    }
  };
  let compact = plot.clientWidth < 869;
  const resize = new ResizeObserver(() => {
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
  return () => resize.disconnect();
}
