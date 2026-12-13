import {
  all,
  db,
  esc,
  icon,
  proof,
  q,
  type Ref,
  type Walk,
  type WalkCase,
  type WalkStep,
} from './model';
import { remember } from './reading';

const tabs = {
  source: '本步源码',
  test: '关联测试',
  contract: '操作合同',
  payload: '返回字段',
  outcome: '结果边界',
};
type Tab = keyof typeof tabs;
const number = (i: number) => String(i + 1).padStart(2, '0');
const option = (value: string, label: string, active: boolean) =>
  `<option value="${value}" ${active ? 'selected' : ''}>${esc(label)}</option>`;
function partner(g: Walk, c: WalkCase) {
  const pairs: Record<string, string> = {
    get: 'expand',
    expand: 'get',
    uninitialized: 'rescan',
    rejected: 'rescan',
  };
  return g.cases.find((b) => b.id === pairs[c.id]) || g.cases.find((b) => b !== c)!;
}

// 显示两条有序路径的最长公共前缀之后的首个判断。共用关系也可能有不同判定。
function divergence(a: WalkCase, b: WalkCase) {
  return a.steps.findIndex(
    (step, i) =>
      b.steps[i]?.id !== step.id || b.steps[i].title !== step.title || b.steps[i].fact !== step.fact,
  );
}
const link = (
  g: Walk,
  a: WalkCase,
  b = partner(g, a),
  step = a.steps[divergence(a, b)],
  tab: Tab = 'source',
) => `flows/${g.id}/${a.id}/${step.id}?against=${b.id}&proof=${tab}`;
function readState() {
  const [base, query] = location.hash.split('?');
  const [, , group, item, edge] = base.split('/');
  const params = new URLSearchParams(query);
  const g = db.walks.find((w) => w.id === group) || db.walks[0];
  const a = g.cases.find((c) => c.id === item) || g.cases[0];
  const b = g.cases.find((c) => c.id === params.get('against') && c !== a) || partner(g, a);
  const fork = divergence(a, b);
  const step = a.steps.find((s) => s.id === edge) || a.steps[fork];
  const value = params.get('proof') || '';
  const tab = (Object.hasOwn(tabs, value) ? value : 'source') as Tab;
  return { g, a, b, step, tab, fork };
}
export function shareWalk() {
  const { g, a, b, step, tab } = readState();
  return new URL(`#/${link(g, a, b, step, tab)}`, location.href).href;
}
export function walkIndex(): [string, string, string][] {
  return db.walks.flatMap((g) =>
    g.cases.flatMap((c): [string, string, string][] => [
      [
        link(g, c),
        `业务推演 · ${g.name} / ${c.label} · ${c.outcome}`,
        [g.title, g.intro, g.tool, g.note, c.effect, ...g.fields, ...c.values].join(' '),
      ],
      ...c.steps.map((s): [string, string, string] => [
        link(g, c, partner(g, c), s, s.checks.length ? 'test' : 'source'),
        `${s.id} · ${c.label} / ${s.title}`,
        [
          g.name,
          g.tool,
          s.fact,
          s.scope,
          ...[...s.refs, ...s.checks].map((r) => `${r.path}:${r.line} ${r.symbol} ${r.test || ''}`),
        ].join(' '),
      ]),
    ]),
  );
}
export function relatedWalk(id?: string, branch?: string) {
  if (!id) {
    return '';
  }
  for (const g of db.walks) {
    const current = g.cases.find((c) =>
      c.steps.some((s) => s.id === id && (!branch || s.branch === branch)),
    );
    if (current) {
      const step = current.steps.find((s) => s.id === id)!;
      return `<a class="walkEntry" href="#/${esc(link(g, current, partner(g, current), step))}">独立推演 · ${g.name} ↗</a>`;
    }
  }
  return '';
}
export function walkEntry(topic: string) {
  const g = db.walks.find((w) => w.topic === topic || (w.id === 'job' && topic === '07'));
  return g
    ? `<a class="walkEntry" href="#/${esc(topic === '07' ? link(g, g.cases.find((c) => c.id === 'rejected')!) : `flows/${g.id}`)}">${icon('GitBranch')}业务推演</a>`
    : '';
}
function jumps(g: Walk, a: WalkCase, step: WalkStep) {
  const t = db.tools.find((x) => x.name === g.tool)!;
  const op = t.operations.find((x) => x.key === a.op)!;
  const field = /^[a-z]/i.test(t.field) ? t.field : 'option';
  return {
    op,
    tool: `#/tools/${g.tool}?${field}=${encodeURIComponent(op.key)}`,
    graph: `#/flow/${step.topic}?branch=${step.branch}&edge=${step.id}&walk=${g.id}.${a.id}`,
  };
}
function picker(g: Walk, c: WalkCase, side: 'current' | 'against') {
  const left = side === 'current';
  return `<section class="walkPick ${side}">
    <label>${left ? '当前' : '对照'}<select data-side="${side}" aria-label="${left ? '当前情境' : '对照情境'}">${g.cases.map((s) => option(s.id, s.label, c === s)).join('')}</select></label>
    <strong>${esc(c.outcome)}</strong>
  </section>`;
}

function matrix(g: Walk, a: WalkCase, b: WalkCase) {
  const differences = a.values.filter((v, i) => v !== b.values[i]).length;
  return `<section class="walkMatrix" tabindex="-1"><h2>输入与结果 <small>${differences} 项不同</small></h2>
    <div class="walkTable" role="table" aria-label="当前与对照字段">
      <div class="walkRow labels" role="row"><b role="columnheader">字段</b><b role="columnheader">${a.label}</b><b role="columnheader">${b.label}</b></div>
      ${g.fields
        .map((field, i) => {
          const different = a.values[i] !== b.values[i];
          return `<div class="walkRow" data-different="${different}" role="row">
          <span role="rowheader"><i>${different ? '≠ 不同' : '= 相同'}</i>${esc(field)}</span>
          <strong role="cell">${esc(a.values[i])}</strong><strong role="cell">${esc(b.values[i])}</strong>
        </div>`;
        })
        .join('')}
    </div><p>${esc(g.note)}</p></section>`;
}
function showRefs(list: Ref[]) {
  return list.map((r, i) => (i ? proof(r) : proof(r).replace('<details ', '<details open '))).join('');
}
function evidence(g: Walk, a: WalkCase, step: WalkStep, tab: Tab) {
  const { op, tool, graph } = jumps(g, a, step);
  const next = a.steps.findLast((s) => s.checks.length)!;
  const fields = (indices: number[]) =>
    `<dl class="walkFacts">${indices.map((i) => `<div><dt>${esc(g.fields[i])}</dt><dd>${esc(a.values[i])}</dd></div>`).join('')}</dl>`;
  let material: string;
  if (tab === 'test') {
    material = step.checks.length
      ? `<p>${esc(step.scope)}</p>${showRefs(step.checks)}`
      : `<p>未定位直接核对此步的断言。可另看同一情境中有测试的步骤。</p><button class="relatedProof" data-go="${next.id}">${next.id} · ${next.title} →</button>`;
  } else if (tab === 'contract') {
    material = `<p><b>${g.tool} · ${esc(op.title)}</b></p><p>${esc(op.input)}</p><p>${esc(op.success)} ${esc(op.failure)}</p>${showRefs([op.target])}`;
  } else if (tab === 'payload') {
    material = `<p>本次回包 · ${esc(a.label)}</p>${fields(g.wire)}`;
  } else if (tab === 'outcome') {
    material = `<p><b>${esc(a.outcome)}</b>　${esc(a.effect)}</p><p>${esc(g.note)}</p>`;
  } else {
    material = showRefs(step.refs);
  }
  return `<section class="walkProof" tabindex="-1" aria-label="本步依据">
    <div class="walkLocator"><span>${esc(step.actor)} · ${step.id}</span><small>${step.level}</small></div>
    <h2>${esc(step.title)}</h2><p class="judgement">${esc(step.fact)}</p>
    ${!step.phase && tab === 'source' ? fields(g.request) : ''}<div class="walkOut"><a data-walk-jump href="${esc(graph)}">${icon('Workflow')}原图 · ${step.id} ↗</a>
    <a data-walk-jump href="${esc(tool)}">${icon('Braces')}${esc(g.tool)} / ${esc(op.key)} ↗</a></div>
    <div class="walkTabs" aria-label="选择证据">${Object.entries(tabs)
      .map(([k, v]) => `<button data-proof="${k}" aria-pressed="${k === tab}">${v}</button>`)
      .join('')}</div>
    <div class="walkMaterial">${material}</div>
    <button class="walkCompare">两列对照输入与结果 ↓</button><button class="walkBack">${icon('ArrowLeft')}返回本步</button>
  </section>`;
}

export function walkPage() {
  const { g, a, b, step, tab, fork } = readState();
  const index = db.walks.indexOf(g);
  const active =
    tab === 'outcome'
      ? 3
      : tab === 'payload'
        ? 2
        : step.phase === 2 && !a.steps.some((s) => s.phase === 1)
          ? 1
          : step.phase;
  const changed = g.fields.slice(0, g.inputs).filter((_, i) => a.values[i] !== b.values[i]);
  const first = a.steps[fork],
    other = b.steps[fork];
  const main = a.steps.find((s) => s.phase === 1) || a.steps.at(-1)!;
  const last = a.steps.at(-1)!;
  const stageNames = ['请求', '路由与处理', '插件返回', '业务结果'];
  const summaries = [a.values[0], (step.phase === 1 ? step : main).title, last.title, a.outcome];
  return `<div class="walk" data-walk="${g.id}" data-scenario="${a.id}" data-against="${b.id}" data-proof-tab="${tab}">
    <nav class="walkGroups" aria-label="业务推演流程">${db.walks.map((w, i) => `<a href="#/flows/${w.id}" ${w === g ? 'aria-current="page"' : ''}><small>${number(i)}</small>${w.name}</a>`).join('')}</nav>
    <nav class="walkSmall"><a href="#/flows/${db.walks.at(index - 1)!.id}">${icon('ArrowLeft')}上组</a>
    <select aria-label="选择推演流程">${db.walks.map((w, i) => option(w.id, `${number(i)} ${w.name}`, g === w)).join('')}</select>
    <a href="#/flows/${db.walks[(index + 1) % db.walks.length].id}">下组${icon('ArrowRight')}</a></nav>
    <div class="walkHeading"><div><h1>${esc(g.title)}</h1><p>${esc(g.intro)}</p></div>
    <button data-act="walk-search">${icon('Search')}查找情境</button></div>
    <div class="walkChoices">${picker(g, a, 'current')}<button data-swap aria-label="互换当前与对照情境">⇄<span>互换</span></button>${picker(g, b, 'against')}</div>
    <div class="walkDiff" data-fork="${first.id}" aria-live="polite">
      <span>${changed.length ? `改变 ${esc(changed.join('、'))}` : '输入相同'}</span>
      <button data-go="${first.id}">首处分歧 · 第 ${fork + 1} 步</button>
      <b>${esc(first.title)}</b><span>与</span><b>${esc(other.title)}</b>
    </div>
    <div class="walkStages" aria-label="四个阅读位置">
    ${stageNames.map((name, i) => `<button data-position="${i}" aria-pressed="${i === active}"><span>${number(i)}　${name}</span><b>${esc(summaries[i])}</b></button>`).join('')}
    </div>
    <div class="walkGrid">
      <section class="walkTrace"><h2>调用顺序 <small>${a.steps.indexOf(step) + 1} / ${a.steps.length}</small></h2>
      <ol>${a.steps
        .map(
          (s, i) => `<li><button data-edge="${s.id}" aria-current="${s === step ? 'step' : 'false'}">
        <i>${number(i)}</i><span>${esc(s.title)}<small>${esc(s.actor)}</small></span>${i === fork ? '<em>分歧</em>' : ''}</button></li>`,
        )
        .join('')}</ol>
      <p><b>本次结局</b>　${esc(a.effect)}</p></section>
      ${evidence(g, a, step, tab)}
    </div>
    ${matrix(g, a, b)}
    <div class="walkFooter">只读推演 · 独立样例 · 产品基线 ${db.baseline.commit.slice(0, 8)} · 只核读测试，未执行产品调用。<a href="#/ledger">证据台账 ↗</a></div>
  </div>`;
}

export function mountWalk() {
  const root = q('.walk');
  const { g, a, b, step, tab } = readState();
  const redraw = (url: string, focus: string, align = false) => {
    const hash = `#/${url}`;
    if (location.hash !== hash) {
      remember();
      history.pushState({}, '', hash);
      window.dispatchEvent(new Event('atlasfilter'));
    }
    root.outerHTML = walkPage();
    mountWalk();
    const target = q(focus);
    target.focus({ preventScroll: true });
    if (align) {
      target.scrollIntoView({ block: 'start' });
    }
    if (target.matches('[data-edge]')) {
      const top = q('.walkProof').getBoundingClientRect().top;
      if (top < q('header').offsetHeight || top > innerHeight - 190) {
        q('.walkGrid').scrollIntoView({ block: 'start' });
      }
      target.scrollIntoView({ block: 'nearest' });
    }
  };
  q<HTMLSelectElement>('.walkSmall select').onchange = (e) =>
    (location.hash = `#/flows/${(e.target as HTMLSelectElement).value}`);
  const pick = (x: WalkCase, y: WalkCase, selector: string) =>
    redraw(link(g, x, y, undefined, tab), selector);
  for (const select of root.querySelectorAll<HTMLSelectElement>('[data-side]')) {
    select.onchange = () => {
      const c = g.cases.find((s) => s.id === select.value)!;
      const current = select.dataset.side === 'current';
      const x = current ? c : c === a ? b : a;
      const y = current ? (c === b ? a : b) : c;
      pick(x, y, `[data-side="${select.dataset.side}"]`);
    };
  }
  q('[data-swap]').onclick = () => pick(b, a, '[data-swap]');
  const show = (s: WalkStep, next: Tab, evidence = false) => {
    const narrow = window.matchMedia('(max-width:760px)').matches;
    redraw(
      link(g, a, b, s, next),
      narrow || evidence ? '.walkProof' : `[data-edge="${s.id}"]`,
      narrow || evidence,
    );
  };
  for (const button of all('[data-edge],[data-go]', root)) {
    button.onclick = () =>
      show(
        a.steps.find((s) => s.id === (button.dataset.edge || button.dataset.go))!,
        tab === 'outcome' || tab === 'payload' ? 'source' : tab,
        !!button.dataset.go,
      );
    button.onkeydown = (e) => {
      if (!button.dataset.edge || !['ArrowUp', 'ArrowDown'].includes(e.key)) {
        return;
      }
      e.preventDefault();
      const target =
        a.steps[
          a.steps.findIndex((s) => s.id === button.dataset.edge) + (e.key === 'ArrowUp' ? -1 : 1)
        ];
      if (target) {
        show(target, tab === 'outcome' || tab === 'payload' ? 'source' : tab);
      }
    };
  }
  for (const button of all('[data-position]', root)) {
    button.onclick = () => {
      const i = Number(button.dataset.position);
      show(
        a.steps.find((s) => s.phase === i) || a.steps.at(-1)!,
        i === 3 ? 'outcome' : i === 2 ? 'payload' : 'source',
        true,
      );
    };
  }
  for (const button of all('[data-proof]', root)) {
    const v = button.dataset.proof as Tab;
    button.onclick = () => redraw(link(g, a, b, step, v), `[data-proof="${v}"]`);
  }
  q('.walkCompare').onclick = () => {
    const matrix = q('.walkMatrix');
    matrix.focus({ preventScroll: true });
    matrix.scrollIntoView({ block: 'start' });
  };
  q('.walkBack').onclick = () => {
    const el = q('[data-edge][aria-current="step"]');
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'center' });
  };
}
