import { marked } from 'marked';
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
      return toolPage(t);
    }
    return `<h1>MCP 工具地图</h1><p>按源码合并后的 ${db.tools.length} 个工具。先选任务目标，再核对输入、实际分发和结果。${a('topic/22', '为什么会话只列出 18 个？')}</p>${filterBar(
      '工具、功能、处理器或 Core 子路径',
      selectBox(
        'module',
        '全部模块',
        db.tools.map((t) => t.module),
      ) +
        selectBox('host', '全部宿主', ['Codex', 'Claude Code', '本轮 Codex 可见']) +
        selectBox(
          'effect',
          '读写行为',
          db.tools.map((t) => t.effect),
        ),
    )}`;
  }
  if (r === 'cases') {
    const c = db.cases.find((c) => c.id === id);
    return `<h1>情境对照</h1><p>切换一个条件，核对能从源码、测试和当前观察中得出的结论。对照仅用于阅读。</p>${tabs([['all', 'cases', '全部对照'], ...db.cases.map((s) => [s.id, `cases/${s.id}`, s.title])], id || 'all')}${c ? caseCard(c) : filterBar('搜索条件、结果或错误码')}`;
  }
  if (r === 'index') {
    const path = p.get('path');
    if (path) {
      return filePage(path, Number(p.get('line')));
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
function journeyCards() {
  return `<div class="tiles">${db.journeys.map((j) => `<a href="#/journey/${j.id}"><b>${j.id}　${j.title}</b><p>${j.scope}</p><small>${j.items.length} 步　开始阅读 →</small></a>`).join('')}</div>`;
}
function toolCard(t: Tool) {
  return `<a href="#/tools/${t.name}"><div class="row"><small>${t.module}</small><span class="badge">${t.effect}</span></div><h3>${esc(t.name)}</h3><p>${t.title}</p><small>${esc(t.handler.split(':').at(-1))} ↗</small></a>`;
}
function toolPage(t: Tool) {
  const [file, fn] = t.handler.split(':');
  return `<div class="next">${a('tools', '← 工具地图')}${a(`topic/${t.topic}`, `${t.topic} 关联专题`)}${a(`files/${t.topic}`, '文件依赖图')}</div>
 <h1>${esc(t.name)}</h1><p>${t.title}　<span class="badge">${t.effect}</span></p>
 <div class="facts">${[
   ['调用方', t.skill],
   ['请求与默认值', t.input],
   [
     '项目定位',
     `外层接受 projectRoot。省略时使用可信的宿主工作区。显式异根需独立通过检查。${['本地控制', '公开查询'].includes(t.module) ? '走专用分发分支。' : '进入嵌入容器前需要已有知识数据库。'}`,
   ],
   ['实际处理器', `${file} → ${fn}`],
   ['内部服务', t.service],
   ['Core 边界', t.core],
   ['结果判据', t.success],
   ['拒绝与恢复', t.failure],
   ['宿主差异', `Codex 和 Claude Code 共用此定义。${t.host}`],
 ]
   .map(([k, v]) => `<div><b>${k}</b><div>${esc(v)}</div></div>`)
   .join('')}</div>
 <h2>输入合同</h2><details class="proof"><summary>展开原始声明和校验逻辑</summary><pre>${esc(t.schema)}</pre></details>
 <h2>从注册到返回</h2><p class="muted">依次核对登记处、路由、处理器、内部调用和合同。status 的两个登记点按名称合并。通用返回层另见 ${a('flow/19', '输出投影')}。</p>
 ${t.refs.map(proof).join('')}<h2>测试覆盖</h2><p>${t.level}。断言仅证明列出的条件，真实桌面执行未覆盖。</p>${proof(t.sample)}${stamp(t.metadata)}`;
}
function caseCard(c: Case) {
  const e = db.docs.find((d) => d.id === c.topic)!.flow.find((e) => e.id === c.edge)!;
  return `<section class="case"><h2>${c.title}</h2><div class="row"><div><small>已知条件</small><p>${c.condition}</p></div>${icon('ArrowRight')}<div><small>可以得出的结论</small><p>${c.result}</p></div></div><div class="wrap">${a(`cases/${c.id}`, '单独查看 ↗')}${a(`flow/${c.topic}?edge=${e.id}`, `定位 ${e.id}`)}${a(`topic/${c.topic}`, `专题 ${c.topic}`)}${btn('casecopy', '复制情境链接', 'Link')}</div>${proof(e.ref!)}${proof(c.check)}</section>`;
}
function importRow(e: Edge, line: number) {
  const d = db.docs.find((t) => t.allIds.includes(e.id));
  const hit = e.line === line || e.members?.some((m) => m.uses.includes(line));
  return `<div class="rel ${hit ? 'match' : ''}"><div><code>${e.id}</code><br>${e.kind} · L${e.line}</div><div>${a(route(e.from, e.line), e.from)} → ${a(route(e.to), e.to)}<p>${esc(e.spec)}<br>${esc(member(e))}</p>${d ? a(`files/${d.id}?edge=${e.id}`, '在文件画布定位 ↗') : ''}</div></div>`;
}
function filePage(path: string, line: number) {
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
    a('index', '← 文件索引') +
    '</div><h1>' +
    esc(short(path)) +
    '</h1><div class="mono">' +
    esc(path) +
    '</div><p class="muted">' +
    (f ? `${f.size} 字节 · SHA-256 ${f.sha}` : '外部包、内置模块或生成制品边界。仅列消费位置。') +
    '</p>' +
    (line ? `<pre class="match">L${line}　${esc(text || '请按相对路径和行号回查源码')}</pre>` : '') +
    '<div class="next">' +
    related.map((d) => a(`files/${d.id}`, `${d.id} ${d.title}`)).join('') +
    '</div>' +
    '<h2>符号定义</h2><div class="wrap">' +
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
  return `<h1>证据与审阅台账</h1><p>基线 <code>${db.baseline.commit.slice(0, 10)}</code> · ${db.baseline.date}。受控文件与静态导入由 TypeScript AST 扫描。流程边由人工核对调用点，测试只引用已定位断言。业务测试没有在图谱中执行。</p>
 <h2>声明与可见性</h2><p>源码 ${db.tools.length} 项 · dist 声明 ${a1.dist.names.length} 项 · 安装目录声明 ${a1.cache.names.length} 项 · 会话可见 ${db.observed.names.length} 项。缺少 <code>${db.tools
   .filter((t) => !db.observed.names.includes(t.name))
   .map((t) => t.name)
   .join(', ')}</code>。</p>
 <p>${db.observed.prior} ${a('topic/22', '查看证据边界 ↗')}</p>
 ${[
   ['本轮会话名称', db.observed],
   ['构建清单与采样', a1.dist],
   ['安装包与过滤条件', a1.cache],
 ]
   .map(
     ([label, data]) =>
       `<details class="proof"><summary>${label}</summary><pre>${esc(JSON.stringify(data, null, 2))}</pre></details>`,
   )
   .join('')}
 <h2>逐图核对</h2><p>选择关系数量可进入图中查验。源码行、成员使用位置和测试内容在各图下方。</p><div class="scroll"><table><thead><tr><th>专题</th><th>关系</th><th>依赖概览 / 全图</th><th>断言</th></tr></thead><tbody>
 ${db.docs.map((d) => `<tr><td>${a(`topic/${d.id}`, `${d.id} ${d.title}`)}</td><td>${a(`flow/${d.id}`, `${d.type} · ${d.flow.length}`)}</td><td>${a(`files/${d.id}`, `${d.edgeIds.length} / ${d.allIds.length}`)}</td><td>${d.checks.length}</td></tr>`).join('')}</tbody></table></div>'+journeyCards()`;
}
export function mountLibrary(r: string, id: string, p: URLSearchParams) {
  if (r === 'journey' && db.journeys.some((j) => j.id === id)) {
    return sequence(db.journeys.find((j) => j.id === id)!);
  }
  if (r === 'cases') {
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
              (filters.host === '本轮 Codex 可见'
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
