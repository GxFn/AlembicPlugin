import { all, btn, icon, type Journey, proof, q } from './model';
import { setReading } from './reading';
import { relatedWalk } from './walks';
export function shell(j: Journey) {
  return `<section class="diagram sequence" aria-label="${j.title}交接时序" tabindex="0"><div class="gtitle">${icon('Route')}<b>${j.id} · ${j.title}</b><span class="badge counts"></span></div><div class="toolbar">
 ${btn('prev', '上一步', 'ArrowLeft') + btn('next', '下一步', 'ArrowRight')}<div class="modes">${btn('reading', '阅读', '', '阅读') + btn('whole', '全图', '', '全图')}</div>
 <div class="ops">${btn('out', '缩小', 'ZoomOut') + btn('in', '放大', 'ZoomIn') + btn('full', '全屏', 'Maximize')}</div></div>
 <div class="seqbox"></div><div class="handoff"></div><div class="steps"></div></section>`;
}
export function sequence(j: Journey) {
  const actors = j.actors,
    root = q('.sequence'),
    box = q('.seqbox');
  const initial = new URLSearchParams(location.hash.split('?')[1]).get('step');
  const opts = new URLSearchParams(location.hash.split('?')[1]);
  let mounted = false;
  let step = Math.max(
      0,
      j.items.findIndex((s) => s.id === initial),
    ),
    scale = Math.min(2.4, Math.max(0.55, Number(opts.get('scale')) || 1)),
    whole = opts.get('whole') === '1';
  const x = (s: string) => 95 + actors.indexOf(s) * 174;
  const w = actors.length * 174 + 16,
    h = j.items.length * 61 + 67;
  function draw() {
    const current = j.items[step];
    if (mounted) {
      setReading({
        step: current.id,
        whole: whole ? '1' : '',
        scale: scale === 1 ? '' : String(scale),
      });
    }
    root.dataset.anchor = `step=${current.id}`;
    q('.counts').textContent = `${step + 1} / ${j.items.length}`;
    all('.modes button', root).forEach((b, i) => b.classList.toggle('active', Boolean(i) === whole));
    const start = whole ? 0 : Math.max(0, Math.min(step - 1, j.items.length - 4)),
      end = whole ? j.items.length : start + 4;
    const height = whole ? h : 315;
    const width = Math.max(whole ? 0 : w, box.clientWidth) * scale;
    box.innerHTML = `<svg viewBox="0 0 ${w} ${height}" style="width:${width}px;height:${(height * width) / w}px" role="group" aria-label="从上到下读交接，绿色为当前步骤">
    <defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#9cb8d7"/></marker></defs>
    ${actors.map((s) => `<g transform="translate(${x(s)} 14)" class="${s === current.from || s === current.to ? 'involved' : ''}"><rect x="-73" width="146" height="34" rx="8"/><text y="22">${s}</text><path d="M0 35 V${height - 25}" stroke="#546283" stroke-dasharray="5 6"/></g>`).join('')}
    ${j.items
      .slice(start, end)
      .map((s, i) => {
        const a = x(s.from),
          b = x(s.to),
          self = a === b,
          y = 91 + i * 61,
          m = self ? a + (a > w / 2 ? -62 : 62) : (a + b) / 2;
        return `<g data-step="${i + start}" transform="translate(0 ${y})" class="${i + start === step ? 'now' : ''}" role="button" tabindex="0" aria-label="${s.from} 向 ${s.to} ${s.label}"><rect width="${w - 10}" height="55" x="5" y="-35" rx="7"/><path d="M${a} 0 ${self ? `h${m - a}v12H${a}` : `H${b}`}" marker-end="url(#arrow)"/><circle r="4" cx="${a}" cy="0"/><text x="${m}" y="-10">${i + start + 1} · ${s.label}</text></g>`;
      })
      .join('')}</svg>`;
    if (!whole) {
      box.scrollLeft = Math.max(
        0,
        (((x(current.from) + x(current.to)) / 2) * width) / w - box.clientWidth / 2,
      );
    }
    q('.handoff').innerHTML =
      `<small>${current.id}　·　${current.from} → ${current.to}</small><h3>${current.label}</h3><p>${current.why}</p><p><strong>可确认</strong>　${current.fact}</p><p><strong>后续分支</strong>　${current.branch}</p>${proof(current.ref)}${current.check ? `<details class="proof"><summary>${current.level} · 能证明哪一步？</summary><p>${current.scope}</p>${proof(current.check)}</details>` : ''}${current.edge ? `<a href="#/flow/${current.edge.split('-')[1]}?edge=${current.edge}">打开关联图 ${current.edge} ↗</a>` : ''}${relatedWalk(current.edge)}`;
    const steps = q('.steps');
    steps.innerHTML = j.items
      .map(
        (s, i) =>
          `<button class="${step === i ? 'active' : ''}" data-step="${i}"><span class="num">${String(i + 1).padStart(2, '0')}</span><span>${s.label}<small>${s.from} → ${s.to}</small></span></button>`,
      )
      .join('');
    all('[data-step]', root).forEach((b) => {
      b.onclick = () => {
        step = +b.dataset.step!;
        draw();
        if (innerWidth < 670) {
          q('.handoff').scrollIntoView({ block: 'nearest' });
        }
      };
      b.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          step = +b.dataset.step!;
          draw();
        }
      };
    });
    root.dataset.ready = '1';
  }
  all('.toolbar button', root).forEach(
    (b) =>
      (b.onclick = () => {
        const op = b.dataset.act;
        if (op === 'prev' || op === 'next') {
          step = (step + (op === 'next' ? 1 : -1) + j.items.length) % j.items.length;
        }
        if (op === 'whole' || op === 'reading') {
          whole = op === 'whole';
          scale = 1;
        }
        if (op === 'in' || op === 'out') {
          scale = Math.min(2.4, Math.max(0.55, scale * (op === 'in' ? 1.2 : 1 / 1.2)));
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
        draw();
      }),
  );
  root.onkeydown = (e) => {
    if (['ArrowRight', 'ArrowLeft'].includes(e.key)) {
      e.preventDefault();
      q(`[data-act=${e.key === 'ArrowRight' ? 'next' : 'prev'}]`, root).click();
    }
  };
  let last = 0;
  const ro = new ResizeObserver(() => {
    if (box.clientWidth !== last) {
      last = box.clientWidth;
      draw();
    }
  });
  last = box.clientWidth;
  ro.observe(box);
  draw();
  mounted = true;
  return () => ro.disconnect();
}
