import { db, esc, icon, type Operation, proof, q, type Tool } from './model';
import { setReading } from './reading';

function facts(rows: string[][]) {
  return `<div class="facts">${rows.map(([k, v]) => `<div><b>${esc(k)}</b><div>${esc(v)}</div></div>`).join('')}</div>`;
}
function narrow(t: Tool, op: Operation) {
  const d = db.docs.find((d) => op.topic === d.id)!;
  const graph = `#/flow/${op.topic}?branch=${op.branch}&edge=${op.edge}`;
  const project = ['本地控制', '公开查询'].includes(t.module)
    ? '使用本次调用的可信根。'
    : '先确认目标项目已经初始化。';
  const actions =
    t.name === 'alembic_graph' && ['cursor', 'cancelCursor'].includes(op.key) ? '分页控制' : t.field;
  const label = /^[a-z]/i.test(actions) && op.key !== 'overview' ? `${actions} = ${op.key}` : op.title;
  return `<section class="operation" data-operation="${esc(op.key)}">
 <div class="op-summary"><div><small>${esc(label)}</small><h2>${esc(op.title)}</h2></div><span class="badge">${esc(op.effect)}</span></div>
 ${facts([
   ['输入与默认值', op.input],
   ['实际处理器', `${op.target.path.split('/').at(-1)} → ${op.handler}`],
   ['读写与回执', op.success],
   ['拒绝与恢复', op.failure],
 ])}
 <div class="next"><a class="opFlow" href="${graph}">${icon('Workflow')}${esc(d.title)} · 定位实现 →</a><a href="#/topic/${d.id}">专题解读</a></div>
 <h2>实现与验证</h2><p class="muted">${esc(project)}${esc(op.bound)}</p>
 <div class="opProof"><div><h3>处理函数和使用位置</h3>${[op.target, ...op.refs].map(proof).join('')}</div>
 <div><h3>匹配的断言</h3>${op.samples.length ? op.samples.map(proof).join('') : '<p class="muted">仅定位了源码。本次没有能单独证明这项操作结果的断言。</p>'}</div></div>
 </section>`;
}
export function operationPage(t: Tool, p: URLSearchParams) {
  const active = p.get(t.field) || p.get('option');
  const op = t.operations.find((o) => o.key === active) ?? t.operations[0];
  const inputs =
    t.operations.length > 5
      ? `<select aria-label="选择 ${esc(t.field)}" data-opselect>${t.operations.map((o) => `<option value="${esc(o.key)}" ${o === op ? 'selected' : ''}>${esc(o.key)} · ${esc(o.title)}</option>`).join('')}</select>`
      : t.operations
          .map(
            (o) =>
              `<button type="button" data-opkey="${esc(o.key)}" aria-pressed="${o === op}" title="${esc(o.title)}">${esc(o.key === 'overview' ? '省略' : /^[a-z]/i.test(t.field) ? o.key : o.title)}</button>`,
          )
          .join('');
  return `<nav class="tabs"><a href="#/tools">← 工具地图</a><a href="#/tools/${t.name}?scope=all">完整合同与注册依据</a></nav>
 <h1>${esc(t.name)}</h1><p class="muted">${esc(t.title)} · ${esc(t.skill)}</p>
 <div class="opControls"><span>${esc(t.field)}</span>${inputs}</div>
 <div id="opContent">${narrow(t, op)}</div>`;
}
export function mountOperation(t: Tool) {
  const choose = (value: string) => {
    const op = t.operations.find((o) => o.key === value);
    if (!op) {
      return;
    }
    setReading({ [t.field]: op.key, option: '', scope: '' });
    for (const b of document.querySelectorAll<HTMLElement>('[data-opkey]')) {
      b.setAttribute('aria-pressed', String(b.dataset.opkey === value));
    }
    q('#opContent').innerHTML = narrow(t, op);
  };
  for (const b of document.querySelectorAll<HTMLElement>('[data-opkey]')) {
    b.onclick = () => choose(b.dataset.opkey!);
  }
  const select = q<HTMLSelectElement>('[data-opselect]');
  if (select) {
    select.onchange = () => choose(select.value);
  }
}
