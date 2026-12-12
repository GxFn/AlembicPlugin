// 等距投影的两块启动板与共享实现。图中位置表达职责，实际依赖可点击进入专题。
export function hero() {
  const layer = (
    x: number,
    y: number,
    w: number,
    h: number,
    color: string,
    label: string,
    id: string,
    slot: number,
  ) => {
    const path = `M ${-w + 9} -4 L -10 ${-h + 4} Q 0 ${-h} 10 ${-h + 4} L ${w - 9} -4 Q ${w} 0 ${w - 9} 4 L 10 ${h - 4} Q 0 ${h} -10 ${h - 4} L ${-w + 9} 4 Q ${-w} 0 ${-w + 9} -4 Z`;
    const line = 402 - x,
      top = slot < 0;
    return `<a href="#/topic/${id}" aria-label="${label}"><g class="deck" transform="translate(${x} ${y})" style="color:${color}">
   <path d="${path}" transform="translate(0 7)" fill="#111632" stroke="currentColor" opacity=".9"/>
   <path d="${path}" fill="url(#grad${id})" stroke="currentColor" stroke-width="1.4"/>
   <path d="${path}" fill="url(#wire)" opacity=".65"/>
   <path d="${path}" fill="none" transform="scale(.88)" stroke="currentColor" stroke-width=".6" opacity=".6"/>
   ${top ? `<text text-anchor="middle" y="4" fill="#fff" font-weight="600" font-size="14">${label}</text>` : `<path d="M ${w - 28} 11 H ${line - 10} " stroke="currentColor" stroke-dasharray="3 4"/><circle cx="${line - 9}" cy="11" r="2.6" fill="currentColor"/><text class="deckname" x="${line}" y="16" font-size="13">${label}</text>`}
   <path d="M ${-w * 0.71} 0 l ${w * 0.22} ${h * 0.22} h ${w * 0.15} L 0 ${h * 0.68} l ${w * 0.36} ${-h * 0.36} h ${w * 0.16} l ${w * 0.2} ${-h * 0.2}" fill="none" stroke="currentColor" opacity=".9"/>
   ${[-1, 1].map((i) => `<circle cx="${i * w * 0.7}" cy="${i > 0 ? 5 : 1}" r="2.4" fill="currentColor"/>`).join('')}
  </g></a>`;
  };
  const data: [number, number, number, number, string, string, string, number][] = [
    [210, 293, 164, 70, '#41e5cc', '@alembic/core', '09', 0],
    [210, 246, 164, 70, '#56c2ec', 'Recipe Pipeline', '14', 1],
    [210, 199, 164, 70, '#769aff', 'Services', '10', 2],
    [210, 152, 164, 70, '#a493ff', 'MCP Server', '05', 3],
    [210, 105, 164, 70, '#c2acff', 'HostAdapter', '04', 4],
    [126, 56, 85, 40, '#b49dff', 'Codex', '02', -1],
    [294, 56, 85, 40, '#6de2d1', 'Claude Code', '03', -1],
  ];
  return `<svg class="iso" viewBox="0 0 545 377" role="group" aria-label="双宿主架构，各层可进入专题"><defs>
 <pattern id="wire" width="32" height="14" patternUnits="userSpaceOnUse"><path d="M0 7 L16 0 32 7 16 14Z" stroke="currentColor" stroke-width=".46" opacity=".65" fill="none"/></pattern>
 ${data.map((d, i) => `<linearGradient id="grad${d[6]}" x2=".9" y2=".65"><stop stop-color="${d[4]}" stop-opacity="${i > 4 ? '.64' : '.34'}"/><stop offset="1" stop-color="#131734" stop-opacity=".85"/></linearGradient>`).join('')}</defs>
 <g stroke="var(--muted)" fill="none" opacity=".38"><path d="M12 159h38l108 47M24 283h38l66-30M266 95l121-54h66M292 292l112 49h58"/>${[
   [12, 159],
   [24, 283],
   [453, 41],
   [462, 341],
 ]
   .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3"/>`)
   .join('')}</g>
 ${data.map((d) => layer(...d)).join('')}
 <path d="M126 94v12l84 36 84-36V94" fill="none" stroke="#c5c4ff" stroke-width="1.5"/><path d="m199 140 11-5 11 5-11 5Z" fill="#d6d1ff"/></svg>`;
}
