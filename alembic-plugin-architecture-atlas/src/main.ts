import { marked } from 'marked';
import { graphShell, mountGraph } from './graph';
import { hero } from './hero';
import { library, mountLibrary } from './library';
import {
  all,
  btn,
  type Doc,
  db,
  edgeText,
  esc,
  icon,
  match,
  notify,
  proof,
  q,
  short,
  stamp,
} from './model';
import { registerReading, resume } from './reading';
import { mountWalk, shareWalk, walkEntry, walkIndex, walkPage } from './walks';

const home = '#/home',
  app = q('#app'),
  pop = q<HTMLDialogElement>('#pop');
const scenes = [
  'Layers',
  'Boxes',
  'Package',
  'SlidersHorizontal',
  'Terminal',
  'Braces',
  'Compass',
  'Activity',
  'Box',
  'Network',
  'ScanSearch',
  'ShieldCheck',
  'Notebook',
  'Workflow',
  'Database',
  'SquareCheck',
  'RefreshCcw',
  'History',
  'ShieldCheck',
  'GitBranch',
  'Package',
  'Orbit',
  'FlaskConical',
];
const groups = [...new Set(db.topics.map((t) => t.group))];
const guides = [
  ['start', '项目总览', '从安装到第一次查询'],
  ['journey', '业务主线', '给网络请求加上超时'],
  ['objects', '核心对象', '从回执追到原始证据'],
  ['principles', '设计原则', '七个容易混淆的判断'],
];
const links = [
  ['home', '图谱首页'],
  ['topics', '专题目录'],
  ['tools', 'MCP 工具'],
  ['journeys', '业务旅程'],
  ['flows', '业务推演'],
  ['cases', '情境对照'],
  ['index', '文件索引'],
  ['ledger', '证据台账'],
];
const saved = JSON.parse(localStorage.saved || '{}') as Record<string, string>;
let teardown: (() => void) | undefined;
const route = () => location.hash.slice(2).split('?')[0].split('/');
const a = (link: string, title: string, active = false) =>
  `<a href="#/${link}" class="${active ? 'active' : ''}">${title}</a>`;
const nav = (r: string) => links.map(([k, v]) => a(k, v, k === r)).join('');
function header() {
  q('header').innerHTML =
    `<div class="top">${btn('menu', '导航', 'Menu')}<a class="brand" href="${home}"><svg viewBox="0 0 36 36" aria-hidden="true"><path d="M3 24 18 32 33 24" fill="none" stroke="#55e2cd" stroke-width="3"/><path d="M3 17 18 25 33 17" fill="none" stroke="#788bff" stroke-width="3"/><path d="M2 11 18 2 34 11 18 20Z" fill="#a79aff"/><path d="M11 11 18 7 25 11 18 15Z" fill="#f3f2ff"/></svg>Alembic<span>Plugin</span></a><nav>${nav(route()[0])}</nav><div class="actions">${btn('search', '搜索图谱', 'Search', '<span>搜索图谱</span><kbd>⌘ K</kbd>') + btn('saved', '我的收藏', 'BookMarked') + btn('theme', '切换主题', localStorage.light === 'yes' ? 'Moon' : 'Sun')}</div></div>`;
  document.documentElement.classList.toggle('light', localStorage.light === 'yes');
}
function routeCards(compact = false) {
  return `<nav class="paths ${compact ? 'compact' : ''}">${guides.map(([id, title, desc], i) => a(`guide/${id}`, `<span class="num">0${i + 1}</span><div><strong>${title}</strong>${compact ? '' : `<small>${desc}</small>`}</div>${!compact ? icon('ArrowUpRight') : ''}`, route()[1] === id)).join('')}</nav>`;
}
function topics(grid = true) {
  return `<div class="filterbar"><h2>浏览专题</h2><div class="filters">${['全部', ...groups].map((g, i) => `<button class="${i === 0 ? 'active' : ''}" data-group="${g}">${g}</button>`).join('')}</div><div class="view">${btn('grid', '网格视图', 'LayoutGrid') + btn('list', '列表视图', 'List')}</div></div><section class="cards ${grid ? '' : 'list'}">${db.topics.map((t, i) => `<a data-category="${t.group}" href="#/topic/${t.id}" style="--color:var(--c${i % 4})"><div class="emblem">${icon(scenes[i])}</div><span class="num">${t.id}</span><h3>${t.title}</h3><p>${t.question}</p><small>${t.group}　·　2 图 ${icon('ArrowRight')}</small></a>`).join('')}</section>`;
}
function landing() {
  return `<main class="home" id="article"><section class="hero"><div class="intro"><div class="eyebrow">ARCHITECTURE ATLAS <code>v${db.baseline.version}</code></div><h1>架构与代码图谱</h1><p>跟随一次查询超时规范的工具请求，看 Codex 与 Claude Code 如何借助 Alembic 查找项目规范、检查代码、沉淀知识。</p><div class="stats">${a('topics', `<b>${db.topics.length}</b> 专题`)}${a('tools', `<b>${db.tools?.length || 19}</b> MCP 工具`)}${a('index', `<b>${db.files.length}</b> 文件`)}${a('ledger', `<b>${db.edges.length}</b> 引用`)}</div><div class="ctas"><a class="primary" href="#/guide/start">开始阅读 ${icon('ArrowRight')}</a><a class="secondary" href="#/topic/02">${icon('Layers')}双宿主架构</a><a class="aqua" href="#/flows">${icon('GitBranch')}业务推演</a><a class="caseLink" href="#/cases">情境对照</a></div></div><div class="art">${hero()}</div></section>${routeCards()}${topics()}<footer>${a('ledger', '审阅台账')}<span>核验基线　${db.baseline.commit.slice(0, 8)} · ${db.baseline.date}</span></footer></main>`;
}
function sidebar() {
  const [r, id] = route();
  const inDoc = ['flow', 'files', 'topic'].includes(r);
  return `<aside><label>图谱导航</label>
 <details ${r === 'guide' ? 'open' : ''}><summary>${icon('BookOpen')} 初读路线</summary>
 ${guides.map(([k, v], i) => a(`guide/${k}`, `0${i + 1}　${v}`, r === 'guide' && id === k)).join('')}</details>
 ${groups
   .map((group, i) => {
     const members = db.topics.filter((t) => t.group === group);
     return `<details class="topicGroup" ${inDoc && members.some((t) => t.id === id) ? 'open' : ''}><summary>${icon(['Layers', 'Network', 'Workflow', 'ShieldCheck'][i])} ${group}</summary>
  ${members.map((t) => `<details ${inDoc && t.id === id ? 'open' : ''}><summary><span class="num">${t.id}</span>${t.title}</summary>${['topic', 'flow', 'files'].map((k, i) => a(`${k}/${t.id}`, ['专题解读', '关系与调用', '文件依赖'][i], t.id === id && r === k)).join('')}</details>`).join('')}</details>`;
   })
   .join('')}
 <hr><details ${r === 'journey' ? 'open' : ''}><summary>${icon('Route')} 业务旅程</summary>${db.journeys.map((j) => a(`journey/${j.id}`, `${j.id}　${j.title}`, r === 'journey' && j.id === id)).join('')}</details>
 ${links
   .filter(([k]) => ['tools', 'flows', 'cases', 'index', 'ledger'].includes(k))
   .map(([k, v]) => a(k, v, r === k))
   .join('')}</aside>`;
}
const md = (s: string) =>
  (marked.parse(s, { async: false }) as string)
    .replaceAll('<table>', '<div class="scroll"><table>')
    .replaceAll('</table>', '</table></div>');
function tabStrip(d: Doc, r: string) {
  return `<nav class="tabs">${[
    ['topic', '专题解读'],
    ['flow', `${d.type}图`],
    ['files', '文件依赖图'],
  ]
    .map(([k, title]) => a(`${k}/${d.id}`, title, k === r))
    .join('')}${walkEntry(d.id)}</nav>`;
}
function readDoc(d: Doc, r: string) {
  const file = r === 'files',
    isTopic = r === 'topic',
    title = file ? `${d.title} · 文件依赖` : isTopic ? d.title : d.questionGraph;
  const intro = d.body.split('\n\n')[0];
  return (
    tabStrip(d, r) +
    '<h1>' +
    title +
    '</h1><p class="lead">' +
    marked.parseInline(file ? d.filesIntro : isTopic ? intro : d.flowIntro, { async: false }) +
    '</p>' +
    (isTopic
      ? `${md(d.body.slice(intro.length))}<h2>继续追踪</h2><div class="next">${a(`flow/${d.id}`, icon('Workflow') + d.questionGraph)}${a(`files/${d.id}`, `${icon('Network')} 文件依赖与使用位置`)}</div>`
      : graphShell(d, file)) +
    '<h2>' +
    d.noteTitle +
    '</h2><p>' +
    d.note +
    '</p>' +
    d.evidence.map(proof).join('') +
    '<div class="next">' +
    db.tools
      .filter((t) => t.topic === d.id)
      .map((t) => a(`tools/${t.name}`, `${t.name} ↗`))
      .join('') +
    db.cases
      .filter((c) => c.topic === d.id)
      .map((c) => a(`cases/${c.id}`, `对照 · ${c.title}`))
      .join('') +
    '</div>' +
    '<h2>核对测试断言</h2><p class="muted">仅覆盖各断言所列条件。测试源码经静态核读，未在此运行插件测试。</p>' +
    d.checks.map(proof).join('') +
    stamp(file ? d.graph : d.metadata) +
    '<div class="next">' +
    a(`topic/${String(+d.id === 1 ? 23 : +d.id - 1).padStart(2, '0')}`, '← 上一专题') +
    a(`topic/${String((+d.id % 23) + 1).padStart(2, '0')}`, '下一专题 →') +
    '</div>'
  );
}
function modal(content: string) {
  pop.innerHTML = `<div class="modalTop">${btn('close', '关闭', 'X')}</div>${content}`;
  if (!pop.open) {
    pop.showModal();
  }
  pop.querySelector('input')?.focus();
}
function find(onlyWalks = false) {
  const list: [string, string, string][] = onlyWalks
    ? walkIndex().filter(([, title]) => title.startsWith('业务推演'))
    : [
        ...db.guides.map((g) => [`guide/${g.id}`, g.title, g.body] as [string, string, string]),
        ...db.journeys.map((j) => [`journey/${j.id}`, j.title, j.scope] as [string, string, string]),
        ...db.journeys.flatMap((j) =>
          j.items.map(
            (item) =>
              [
                `journey/${j.id}?step=${item.id}`,
                `${item.id}　${item.label}`,
                [item.why, item.fact, item.branch].join(' '),
              ] as [string, string, string],
          ),
        ),
        ...db.docs.map(
          (d) =>
            [
              `topic/${d.id}`,
              `${d.id}　${d.title}`,
              `${d.question} ${d.body} ${d.note} ${d.filesIntro} ${d.flowIntro}`,
            ] as [string, string, string],
        ),
        ...(db.tools || []).map(
          (t) =>
            [`tools/${t.name}`, `${t.name} · ${t.title}`, JSON.stringify(t)] as [
              string,
              string,
              string,
            ],
        ),
        ...(db.cases || []).map(
          (c) => [`cases/${c.id}`, c.title, `${c.condition} ${c.result}`] as [string, string, string],
        ),
        ...db.docs.flatMap((d) =>
          d.flow.map(
            (e) =>
              [`flow/${d.id}?edge=${e.id}`, `${e.id}　${e.from} → ${e.to}`, edgeText(e)] as [
                string,
                string,
                string,
              ],
          ),
        ),
        ...db.files.map(
          (f) =>
            [
              `index?path=${encodeURIComponent(f.path)}`,
              f.path,
              db.defs[f.path]?.flat().join(' ') || '',
            ] as [string, string, string],
        ),
        ...db.edges.map(
          (e) =>
            [
              db.docs.some((d) => d.allIds.includes(e.id))
                ? `files/${db.docs.find((d) => d.allIds.includes(e.id))!.id}?edge=${e.id}`
                : `index?path=${encodeURIComponent(e.from)}&line=${e.line}`,
              `${e.id} · ${short(e.from)} → ${short(e.to)}`,
              edgeText(e),
            ] as [string, string, string],
        ),
        ...walkIndex(),
      ];
  modal(
    '<h2>搜索图谱</h2><input placeholder="专题、工具、符号、文件或证据编号" aria-label="全局搜索"><div class="results"></div>',
  );
  const input = q<HTMLInputElement>('input', pop);
  if (onlyWalks) {
    q('h2', pop).textContent = '查找业务推演';
    input.placeholder = '业务问题、情境、字段、错误码或关系编号';
  }
  const run = () => {
    const term = input.value;
    const entries = onlyWalks && term.trim() ? walkIndex() : list;
    const hits = entries
      .filter(([, title, s]) => match(`${title} ${s}`, term))
      .sort((x, y) => Number(match(y[1], term)) - Number(match(x[1], term)));
    q('.results', pop).innerHTML =
      hits
        .slice(0, 55)
        .map(([link, title]) => a(link, esc(title)))
        .join('') || '<p>没有匹配，试试 SearchEngine。</p>';
  };
  input.onkeydown = (e) => {
    if (e.key === 'Enter') {
      q<HTMLAnchorElement>('.results a', pop)?.click();
    }
  };
  input.oninput = run;
  run();
}
let last = '';
const positions = new Map<string, number>();
history.scrollRestoration = 'manual';
function render() {
  if (pop.open) {
    pop.close();
  }
  if (last) {
    positions.set(last, scrollY);
  }
  last = location.hash;
  if (history.state?.reading?.hash === last) {
    document.body.classList.toggle('focus', !!history.state.reading.focus);
  }
  document.body.classList.remove('drawer');
  teardown?.();
  teardown = undefined;
  header();
  const [r, id] = route(),
    params = new URLSearchParams(location.hash.split('?')[1]);
  const doc = ['topic', 'flow', 'files'].includes(r) ? db.docs.find((d) => d.id === id) : undefined;
  let title = '架构与代码图谱';
  if (!r || r === 'home') {
    app.innerHTML = landing();
  } else {
    const content =
      doc && ['topic', 'flow', 'files'].includes(r)
        ? readDoc(doc, r)
        : r === 'topics'
          ? `<h1>专题目录</h1>${routeCards()}${topics(false)}`
          : r === 'flows'
            ? walkPage()
            : library(r, id, params);
    app.innerHTML = `${sidebar()}<main class="reader"><article id="article"><div class="crumb">${a('home', '首页')}${icon('ChevronRight')}<span>${doc ? `${doc.id}　${doc.title}` : links.find((x) => x[0] === r)?.[1] || '阅读与证据'}</span><div class="actions">${btn('save', '收藏本文', saved[location.hash] ? 'Star' : 'Bookmark') + btn('copy', '复制深链接', 'Link') + btn('focus', '专注模式', 'Focus') + btn('toc', '页面目录', 'List')}</div></div>${r === 'guide' ? routeCards(true) : ''}${content}</article></main>`;
    const back = params.get('back');
    if (back && /^flows(?:\/[\w-]+){0,3}(?:\?.*)?$/.test(back) && (r === 'tools' || r === 'flow')) {
      const target = q(r === 'flow' ? '.diagram' : 'article .tabs');
      target.insertAdjacentHTML(
        'afterbegin',
        `<a class="walkReturn" data-back href="#/${esc(back)}">← 返回推演</a>`,
      );
    }
    title = q('h1')?.textContent || title;
    if (doc && (r === 'flow' || r === 'files')) {
      teardown = mountGraph(doc, r === 'files', params.get('edge') || '');
    } else {
      if (r === 'flows') {
        mountWalk();
      } else {
        teardown = mountLibrary(r, id, params);
      }
    }
    q('aside a.active')?.scrollIntoView({ block: 'nearest' });
    all('article h2').forEach((h, i) => (h.id ||= `part-${i}`));
  }
  document.title = `${title} · AlembicPlugin`;
  const pos = positions.get(last) || 0;
  window.scrollTo(0, pos);
  if (
    (params.has('edge') || params.has('step') || params.has('stage')) &&
    history.state?.reading?.hash !== location.hash
  ) {
    q('.diagram')?.scrollIntoView({ block: 'start' });
  }
  if (params.has('line')) {
    q('.match')?.scrollIntoView({ block: 'center' });
  }
  if (!doc || r === 'topic' || q('.diagram')?.dataset.ready === '1') {
    resume();
  }
  all('.view button').forEach((b) =>
    b.classList.toggle(
      'active',
      (b.dataset.act === 'list') === q('.cards')?.classList.contains('list'),
    ),
  );
}
document.addEventListener('click', async (ev) => {
  const el = ev.target as Element;
  if (el.closest('.skip')) {
    ev.preventDefault();
    q('#article').tabIndex = -1;
    q('#article').focus();
    return;
  }
  const b = el.closest<HTMLElement>('[data-act]'),
    op = b?.dataset.act;
  if (el.closest('a') && pop.open) {
    pop.close();
  }
  if (el === pop || op === 'close') {
    pop.close();
  }
  if (op === 'search' || op === 'walk-search') {
    find(op === 'walk-search');
  }
  if (op === 'theme') {
    localStorage.light = localStorage.light === 'yes' ? 'no' : 'yes';
    header();
  }
  if (op === 'focus') {
    document.body.classList.toggle('focus');
  }
  if (op === 'menu') {
    modal(`<h2>导航</h2>${nav(route()[0])}${sidebar()}`);
  }
  if (op === 'toc') {
    modal(
      `<h2>本页目录</h2>${all('article h1, article h2')
        .map((h, i) => `<button data-jump="${i}">${esc(h.textContent)}</button>`)
        .join('')}`,
    );
    all('[data-jump]', pop).forEach(
      (a, i) =>
        (a.onclick = () => {
          pop.close();
          all('article h1, article h2')[i].scrollIntoView();
        }),
    );
  }
  if (op === 'save') {
    if (saved[location.hash]) {
      delete saved[location.hash];
    } else {
      saved[location.hash] = q('h1').innerText;
    }
    localStorage.saved = JSON.stringify(saved);
    b!.innerHTML = icon(saved[location.hash] ? 'Star' : 'Bookmark');
    notify(saved[location.hash] ? '已收藏' : '已取消收藏');
  }
  if (op === 'saved') {
    modal(
      `<h2>我的收藏</h2>${
        Object.entries(saved)
          .map(([k, v]) => `<a href="${esc(k)}">${esc(v)}</a>`)
          .join('') || '<p>阅读时点书签即可保存到当前浏览器。</p>'
      }`,
    );
  }
  if (op === 'copy') {
    const target = route()[0] === 'flows' ? shareWalk() : location.href;
    try {
      await navigator.clipboard.writeText(target);
      notify('链接已复制');
    } catch {
      modal(`<h2>复制此地址</h2><input readonly value="${esc(target)}">`);
    }
  }
  if (op === 'grid' || op === 'list') {
    q('.cards').classList.toggle('list', op === 'list');
    all('.view button').forEach((a) => a.classList.toggle('active', a === b));
  }
  if (el instanceof HTMLElement && el.dataset.group) {
    all('[data-group]').forEach((a) => a.classList.toggle('active', a === el));
    all('[data-category]').forEach(
      (a) => (a.hidden = el.dataset.group !== '全部' && a.dataset.category !== el.dataset.group),
    );
  }
});
document.onkeydown = (e) => {
  if (
    ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') ||
    (e.key === '/' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName))
  ) {
    e.preventDefault();
    find();
  }
  if (e.key === 'Escape') {
    q('.expanded')?.classList.remove('expanded');
  }
  if (
    !pop.open &&
    ['ArrowRight', 'ArrowLeft'].includes(e.key) &&
    !['INPUT', 'SELECT'].includes((e.target as HTMLElement).tagName) &&
    !q('.diagram')?.contains(e.target as Node)
  ) {
    q(`[data-act=${e.key === 'ArrowLeft' ? 'prev' : 'next'}]`)?.click();
  }
};
window.addEventListener(
  'scroll',
  () => {
    if (last === location.hash) {
      positions.set(last, scrollY);
    }
  },
  { passive: true },
);
window.addEventListener('atlasfilter', () => {
  last = location.hash;
});
registerReading();
window.onhashchange = render;
render();
