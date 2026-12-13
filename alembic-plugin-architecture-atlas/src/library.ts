import { marked } from 'marked';
import { mountOperation, operationPage } from './contract';
import {
  all,
  btn,
  type Case,
  db,
  type Edge,
  esc,
  icon,
  match,
  member,
  proof,
  q,
  short,
  stamp,
  type Tool,
} from './model';
import { sequence, shell } from './sequence';
import { relatedWalk } from './walks';

const a = (path: string, title: string) => `<a href="#/${path}">${esc(title)}</a>`;
const route = (path: string, line?: number) =>
  `index?path=${encodeURIComponent(path)}${line ? `&line=${line}` : ''}`;
const selectBox = (k: string, label: string, items: string[]) =>
  `<select data-key="${k}" aria-label="${label}"><option value="">${label}</option>${[...new Set(items)].map((s) => `<option>${esc(s)}</option>`).join('')}</select>`;
const tabs = (parts: string[][], v: string) =>
  `<nav class="tabs">${parts.map(([key, path, title]) => `<a class="${v === key ? 'active' : ''}" href="#/${path}">${esc(title)}</a>`).join('')}</nav>`;
const filterBar = (label: string, selects = '') =>
  `<div class="filtersBox"><input type="search" data-key="q" aria-label="${label}" placeholder="${label}">${selects}</div><div class="matchCount muted"></div><div id="matches"></div>`;
export function library(r: string, id: string, p: URLSearchParams) {
  if (r === 'guide') {
    const g = db.guides.find((s) => s.id === id) || db.guides[0];
    return (
      '<h1>' +
      g.title +
      '</h1>' +
      marked
        .parse(g.body, { async: false })
        .replaceAll('<table>', '<div class="scroll"><table>')
        .replaceAll('</table>', '</table></div>') +
      (g.id === 'journey' ? journeyCards() : '') +
      '<h2>可追溯的专题</h2><div class="next">' +
      g.related
        .map((key) => a(`flow/${key}`, `${key} ${db.topics.find((t) => t.id === key)!.title} ↗`))
        .join('') +
      '</div>' +
      stamp(g.metadata)
    );
  }
  if (r === 'journeys') {
    return `<h1>业务旅程</h1><p>从一次具体问题进入。每条交接都可回查参数、源码和测试范围。不同的测试样本不代表同一次运行。</p>${journeyCards()}`;
  }
  if (r === 'journey') {
    const j = db.journeys.find((j) => j.id === id)!;
    if (j) {
      return `${tabs(
        db.journeys.map((t) => [t.id, `journey/${t.id}`, `${t.id} ${t.title}`]),
        id,
      )}<h1>${j.title}</h1><p>${j.scope}</p>${shell(j)}<h2>如何读交接图</h2><p>左右键推进。角色列代表承担动作的一方，箭头表示教学路径中的交接。自环是同一角色内部的判断或实际工作。选择步骤可核对来源。</p>${stamp(j.metadata)}<div class="next">${a('guide/journey', '← 业务主线')}</div>`;
    }
  }
  if (r === 'tools') {
    const t = db.tools.find((t) => t.name === id);
    if (t) {
      return p.get('scope') === 'all' ? toolPage(t) : operationPage(t, p);
    }
    return `<h1>MCP 工具地图</h1><p>按源码合并后的 ${db.tools.length} 个工具。先选任务目标，再核对输入、实际分发和结果。${a('topic/22', '为什么保存的会话清单里只有 18 个？')}</p>${filterBar(
      '工具、功能、处理器或 Core 子路径',
      selectBox(
        'module',
        '全部模块',
        db.tools.map((t) => t.module),
      ) +
        selectBox('host', '全部宿主', ['Codex', 'Claude Code', 'Codex 名称快照']) +
        selectBox(
          'effect',
          '读写行为',
          db.tools.map((t) => t.effect),
        ),
    )}`;
  }
  if (r === 'cases') {
    const c = db.cases.find((c) => c.id === id);
    return `<h1>情境对照</h1><p>切换一个条件，核对能从源码、测试和当前观察中得出的结论。对照仅用于阅读。</p><div class="casePicker">${tabs([['all', 'cases', '全部对照'], ...db.cases.map((s) => [s.id, `cases/${s.id}`, s.title])], id || 'all')}</div>${c ? caseCard(c) + (['strict', 'rule-failed', 'still-pending', 'retry', 'bad-root'].includes(c.id) ? relatedWalk(c.edge, c.branch) : '') : filterBar('搜索条件、结果或错误码')}`;
  }
  if (r === 'index') {
    const path = p.get('path');
    if (path) {
      return filePage(path, Number(p.get('line')), p.get('back'));
    }
    return `<h1>逐文件索引</h1><p>${db.files.length} 个受控文件与 ${db.edges.length} 条静态引用。包含两套插件资源，Core 只到公开包入口。每项可查看定义、使用行与反向引用。</p>${filterBar(
      '相对路径、符号、包名或导入编号',
      selectBox(
        'kind',
        '全部目录',
        db.files.map((f) => f.kind),
      ),
    )}`;
  }
  if (r === 'ledger') {
    return ledger();
  }
  return `<h1>没有找到这个入口</h1>${a('home', '回到首页')}`;
}
export function journeyCards() {
  return `<div class="tiles">${db.journeys.map((j) => `<a href="#/journey/${j.id}"><b>${j.id}　${j.title}</b><p>${j.scope}</p><small>${j.items.length} 步　开始阅读 →</small></a>`).join('')}</div>`;
}
function toolCard(t: Tool) {
  return `<a href="#/tools/${t.name}"><div class="row"><small>${t.module}</small><span class="badge">${t.effect}</span></div><h3>${esc(t.name)}</h3><p>${t.title}</p><small>${esc(t.handlers.map((h) => h.symbol).join(' · '))} ↗</small></a>`;
}
function toolPage(t: Tool) {
  const fn = t.handlers.map((h) => h.symbol).join(' / ');
  return `<div class="next">${a('tools', '← 工具地图')}${a(`tools/${t.name}`, '按操作阅读')}${a(`topic/${t.topic}`, `${t.topic} 关联专题`)}${a(`files/${t.topic}`, '文件依赖图')}</div>
 <h1>${esc(t.name)}</h1><p>${t.title}　<span class="badge">${t.effect}</span></p>
 <div class="facts">${[
   ['调用方', t.skill],
   ['请求与默认值', t.input],
   [
     '项目定位',
     `外层接受 projectRoot。省略时使用可信的宿主工作区。显式异根需独立通过检查。${['本地控制', '公开查询'].includes(t.module) ? '走专用分发分支。' : '进入嵌入容器前需要已有知识数据库。'}`,
   ],
   ['实际处理器', fn],
   ['内部服务', t.service],
   ['Core 边界', t.core],
   ['结果判据', t.success],
   ['拒绝与恢复', t.failure],
   ['宿主差异', `Codex 和 Claude Code 共用此定义。${t.host}`],
 ]
   .map(([k, v]) => `<div><b>${k}</b><div>${esc(v)}</div></div>`)
   .join('')}</div>
 <h2>输入合同</h2><p class="muted">这里列出输入定义。目录还会为每个工具提供可选的 projectRoot。处理器可能对某一操作增加限制。</p><details class="proof"><summary>展开输入定义</summary><pre>${esc(t.schema)}</pre></details>
 <h2>从注册到返回</h2><p class="muted">每组给出实际文件和行号。${t.name === 'alembic_status' ? '两个声明按名称合并，执行时优先进入本地分发。' : ''}另见 ${a('flow/19', '返回结果如何进入 MCP')}。</p>
 ${t.refs.map((r, i) => (t.labels[i] !== t.labels[i - 1] ? `<h3>${t.labels[i]}</h3>` : '') + proof(r)).join('')}<h2>测试覆盖</h2><p>${t.level}。断言仅证明列出的条件，没有在此运行桌面客户端。</p>${proof(t.sample)}${stamp(t.metadata)}`;
}
function caseCard(c: Case) {
  const e = db.docs.find((d) => d.id === c.topic)!.flow.find((e) => e.id === c.edge)!;
  return `<section class="case"><h2>${c.title}</h2><div class="row"><div><small>已知条件</small><p>${c.condition}</p></div>${icon('ArrowRight')}<div><small>可以得出的结论</small><p>${c.result}</p></div></div><div class="wrap">${a(`cases/${c.id}`, '单独查看 ↗')}${a(`flow/${c.topic}?branch=${c.branch}&edge=${e.id}`, `定位 ${e.id}`)}${a(`topic/${c.topic}`, `专题 ${c.topic}`)}${btn('casecopy', '复制情境链接', 'Link')}</div>${proof(e.ref!)}${proof(c.check)}</section>`;
}
function importRow(e: Edge, line: number) {
  const d =
    db.docs.find((t) => t.edgeIds.includes(e.id)) ?? db.docs.find((t) => t.allIds.includes(e.id));
  const hit = e.line === line || e.members?.some((m) => m.uses.includes(line));
  return `<div class="rel ${hit ? 'match' : ''}"><div><code>${e.id}</code><br>${e.kind} · L${e.line}</div><div>${a(route(e.from, e.line), e.from)} → ${a(route(e.to), e.to)}<p>${esc(e.spec)}<br>${esc(member(e))}</p>${d ? a(`files/${d.id}?edge=${e.id}`, '在文件画布定位 ↗') : ''}</div></div>`;
}
function filePage(path: string, line: number, back: string | null) {
  const backTo =
    back &&
    /^(?:flows(?:\/[\w-]+){0,3}|(?:flow|files|tools|journey|cases|topic|guide)\/[\w-]+)(?:\?.*)?$/.test(
      back,
    )
      ? back
      : null;
  const f = db.files.find((f) => f.path === path);
  const to = db.edges.filter((e) => e.to === path),
    from = db.edges.filter((e) => e.from === path);
  const related = db.docs.filter(
    (d) =>
      d.metadata.sourcePaths.includes(path) ||
      d.metadata.testPaths.includes(path) ||
      d.main.includes(path),
  );
  const text = db.sampleLines[path]?.[line];
  return (
    '<div class="next">' +
    (backTo
      ? `<a class="returnPath" data-back href="#/${esc(backTo)}">← 返回${backTo.startsWith('flows') ? '推演' : /^(files|flow)/.test(backTo) ? '原图' : '原处'}</a>`
      : '') +
    a('index', '文件索引') +
    '</div><h1>' +
    esc(short(path)) +
    '</h1><div class="mono">' +
    esc(path) +
    '</div><p class="muted">' +
    (f
      ? `${f.size} 字节 · SHA-256 ${f.sha}`
      : path.startsWith('alembic-plugin-architecture-atlas/plans/')
        ? `图谱保存的历史采样。${a('ledger', '查看原始采样集合')}`
        : '外部包、内置模块或生成制品边界。仅列消费位置。') +
    '</p>' +
    (line ? `<pre class="match">L${line}　${esc(text || '请按相对路径和行号回查源码')}</pre>` : '') +
    (line
      ? `<div class="wrap">${db.docs.flatMap((d) => d.flow.filter((e) => [e.ref, e.check, ...(e.related || [])].some((r) => r?.path === path && r.line === line)).map((e) => a(`flow/${d.id}?edge=${e.id}`, `${e.id} · ${e.label} ↗`))).join('')}</div>`
      : '') +
    '<div class="next">' +
    related
      .map((d) =>
        a(
          (d.allIds.some((id) => [...to, ...from].some((e) => e.id === id)) ? 'files/' : 'topic/') +
            d.id,
          `${d.id} ${d.title}`,
        ),
      )
      .join('') +
    '</div>' +
    (db.defs[path]?.length ? '<h2>符号定义</h2>' : '') +
    '<div class="wrap">' +
    (db.defs[path] || []).map(([s, n]) => a(route(path, n), `${s} · ${n}`)).join('') +
    '</div>' +
    '<h2>直接依赖 · ' +
    from.length +
    '</h2>' +
    from.map((e) => importRow(e, line)).join('') +
    '<h2>反向引用 · ' +
    to.length +
    '</h2>' +
    to.map((e) => importRow(e, 0)).join('')
  );
}
function ledger() {
  const a1 = db.artifacts;
  const relations = db.docs.flatMap((d) => d.flow);
  const { direct, indirect, sourceOnly, linked } = db.coverage;
  return `<h1>证据与审阅台账</h1><p>基线 <code>${db.baseline.commit.slice(0, 10)}</code> · ${db.baseline.date}。Git 清单记录受控文件。TypeScript AST 提取导入、定义和使用位置。工具调用与条件分支逐项核对源码。这里展示测试断言，未运行产品测试。</p>
 <h2>哪些关系有测试依据？</h2><p>在 ${relations.length} 条专题关系中，有 ${linked} 条能回查测试断言。直接和间接证据分别统计。其余关系只标出源码，不能据此推断整个仓库缺少测试。</p>
 <div class="ledger-counts">${[
   ['直接断言', direct],
   ['间接证据', indirect],
   ['仅源码', sourceOnly],
 ]
   .map(([k, n]) => `<div><b>${n}</b> ${k}</div>`)
   .join('')}</div>
 <details class="proof"><summary>按专题定位断言与对应源码</summary>
 ${db.docs
   .map(
     (d) =>
       `<h3>${d.id}　${d.title}</h3>${d.flow
         .filter((e) => e.check)
         .map((e) => a(`flow/${d.id}?edge=${e.id}`, `${e.id} · ${e.level}　${e.scope}`))
         .join('')}`,
   )
   .join('')}</details>
 <h2>声明与可见性</h2><p>采样于 ${db.observed.date}。源码 ${db.tools.length} 项 · dist 声明 ${a1.dist.names.length} 项 · 安装目录声明 ${a1.cache.names.length} 项 · 会话快照可见 ${db.observed.names.length} 项。缺少 <code>${db.tools
   .filter((t) => !db.observed.names.includes(t.name))
   .map((t) => t.name)
   .join(', ')}</code>。</p>
 <p>安装样本缺少插件提交号，也没有运行进程与安装文件的对应记录。仅凭名称差异无法锁定本次加载的包。${a('topic/22', '查看证据边界 ↗')}</p>
 ${[
   ['基线采样时的会话名称', db.observed],
   ['构建清单与采样', a1.dist],
   ['安装包与过滤条件', a1.cache],
 ]
   .map(
     ([label, data]) =>
       `<details class="proof"><summary>${label}</summary><pre>${esc(JSON.stringify(data, null, 2))}</pre></details>`,
   )
   .join('')}
 <h2>逐图核对</h2><p>选择关系数量可进入图中查验。源码行、成员使用位置和测试内容在各图下方。</p><div class="scroll"><table><thead><tr><th>专题</th><th>关系</th><th>依赖概览 / 全图</th><th>断言</th></tr></thead><tbody>
 ${db.docs.map((d) => `<tr><td>${a(`topic/${d.id}`, `${d.id} ${d.title}`)}</td><td>${a(`flow/${d.id}`, `${d.type} · ${d.flow.length}`)}</td><td>${a(`files/${d.id}`, `${d.edgeIds.length} / ${d.allIds.length}`)}</td><td>${d.checks.length}</td></tr>`).join('')}</tbody></table></div>
 <section id="ledger-walks"><h2>业务推演</h2><p>${db.walks.length} 组独立问题，${db.walks.flatMap((g) => g.cases).length} 个固定情境。步骤复用原图关系，不重复计入覆盖。每一步单列适用断言或仅源码的判断。</p><div class="next">${db.walks.map((g) => a(`flows/${g.id}`, `${g.name} · ${g.cases.length} 例`)).join('')}</div></section>
 <section id="ledger-journeys" aria-labelledby="business"><h2 id="business">沿业务旅程复核</h2>
 <p class="muted">选择一次交接，查看谁提供输入、谁返回结果，以及哪些效果还需要在宿主中确认。</p>
 ${journeyCards()}</section>`;
}
export function mountLibrary(r: string, id: string, p: URLSearchParams) {
  const tool = r === 'tools' && id ? db.tools.find((t) => t.name === id) : undefined;
  if (tool && p.get('scope') !== 'all') {
    mountOperation(tool);
  }
  if (r === 'journey' && db.journeys.some((j) => j.id === id)) {
    return sequence(db.journeys.find((j) => j.id === id)!);
  }
  if (r === 'cases') {
    const bar = q('.casePicker .tabs'),
      active = q('.casePicker .tabs a.active');
    if (bar && active) {
      bar.scrollLeft = active.offsetLeft - bar.offsetLeft - 8;
    }
    all('[data-act=casecopy]').forEach(bindCopy);
  }
  if (!q('#matches')) {
    return;
  }
  const fields = [...document.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-key]')];
  let max = 80;
  function bindCopy(b: HTMLElement) {
    b.onclick = async () => {
      const url = b.closest('section')!.querySelector('a')!.href;
      try {
        await navigator.clipboard.writeText(url);
        b.innerHTML = icon('Check');
      } catch {
        b.outerHTML = `<input readonly value="${esc(url)}">`;
      }
    };
  }
  function update() {
    const filters = Object.fromEntries(fields.map((f) => [f.dataset.key!, f.value]));
    const term = filters.q;
    const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    history.replaceState(null, '', `#/${r}${params.size ? `?${params}` : ''}`);
    window.dispatchEvent(new Event('atlasfilter'));
    let items: string[] = [];
    if (r === 'tools') {
      items = db.tools
        .filter(
          (t) =>
            (!filters.host ||
              (filters.host === 'Codex 名称快照'
                ? db.observed.names.includes(t.name)
                : t.hosts.includes(filters.host))) &&
            (!filters.module || t.module === filters.module) &&
            (!filters.effect || t.effect === filters.effect) &&
            match(
              [
                t.name,
                t.title,
                t.handler,
                t.service,
                t.skill,
                t.input,
                t.core,
                t.operations.map((o) => `${o.key} ${o.handler} ${o.title}`).join(' '),
                t.host,
                'Codex Claude Code',
              ].join(' '),
              term,
            ),
        )
        .map((t) =>
          toolCard(t).replace(t.module, filters.host ? `${filters.host} · ${t.module}` : t.module),
        );
    }
    if (r === 'cases') {
      items = db.cases
        .filter((c) => match([c.title, c.condition, c.result, c.edge].join(' '), term))
        .map(caseCard);
    }
    if (r === 'index') {
      const matching = new Set(
        db.edges
          .filter((e) => term && match(`${e.id} ${e.spec} ${member(e)}`, term))
          .map((e) => e.from),
      );
      items = db.files
        .filter(
          (f) =>
            (!filters.kind || f.kind === filters.kind) &&
            (matching.has(f.path) ||
              match(`${f.path} ${(db.defs[f.path] || []).flat().join(' ')}`, term)),
        )
        .map(
          (f) =>
            `<a class="file" href="#/${route(f.path)}">${icon('FileCode')}${esc(f.path)}<small>${f.kind}</small></a>`,
        );
    }
    q('#matches').classList.toggle('tiles', r === 'tools');
    q('#matches').innerHTML =
      items.slice(0, max).join('') +
      (max < items.length ? btn('more', '继续展开', '', '继续展开 ↓') : '');
    q('.matchCount').textContent = `${items.length} 项${items.length ? '' : ' · 没有匹配，请更换条件'}`;
    all('[data-act=casecopy]').forEach(bindCopy);
    if (q('[data-act=more]')) {
      q('[data-act=more]').onclick = () => {
        max += 120;
        update();
      };
    }
  }
  fields.forEach((f) => {
    f.value = p.get(f.dataset.key!) || '';
    f.oninput = () => {
      max = 80;
      update();
    };
  });
  update();
}
