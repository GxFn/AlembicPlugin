import type { ElkNode } from 'elkjs/lib/elk-api.js';
import type { Edge } from './model';

// 成对的请求/返回若直接交给通用分层，环会打散调用次序。只对完全成对的职责图使用双向分道。
// 端点从图源计算。增删分支后不满足约束即回到 ELK；文件图始终走 ELK。
export function roundtrip(edges: Edge[], nodes: string[], vertical: boolean): ElkNode | undefined {
  const count = nodes.length;
  if (count < 2 || edges.length !== (count - 1) * 2) {
    return;
  }
  const pairs = new Set(edges.map((e) => `${e.from}→${e.to}`));
  for (let i = 1; i < count; i++) {
    if (!pairs.has(`${nodes[i - 1]}→${nodes[i]}`) || !pairs.has(`${nodes[i]}→${nodes[i - 1]}`)) {
      return;
    }
  }
  const width = vertical ? 168 : 134,
    height = vertical ? 52 : 90,
    gap = vertical ? 54 : 100;
  const children = nodes.map((_, i) => ({
    id: `v${i}`,
    width,
    height,
    x: vertical ? 70 : 12 + i * (width + gap),
    y: vertical ? 12 + i * (height + gap) : 40,
  }));
  const all = edges.map((e) => {
    const a = nodes.indexOf(e.from),
      b = nodes.indexOf(e.to);
    const from = children[a],
      to = children[b],
      out = a < b;
    const offset = out ? -1 : 1;
    // 水平图向右请求、向左返回。窄屏同时显示两条向下/向上的通道。
    const origin = vertical
      ? { x: from.x + width / 2 + offset * 22, y: from.y + (out ? height : 0) }
      : { x: from.x + (out ? width : 0), y: from.y + height / 2 + offset * 22 };
    const target = vertical
      ? { x: origin.x, y: to.y + (out ? 0 : height) }
      : { x: to.x + (out ? 0 : width), y: origin.y };
    const x = (origin.x + target.x) / 2 + (vertical ? offset * 59 : 0);
    const y = (origin.y + target.y) / 2 + (vertical ? 0 : offset * 17);
    return {
      id: e.id,
      sources: [from.id],
      targets: [to.id],
      sections: [{ id: `${e.id}-path`, startPoint: origin, endPoint: target }],
      labels: [{ text: e.label, x: x - 47, y: y - 11, width: 94, height: 22 }],
    };
  });
  return {
    id: 'roundtrip',
    children,
    edges: all,
    width: vertical ? 308 : count * width + (count - 1) * gap + 24,
    height: vertical ? count * height + (count - 1) * gap + 45 : 170,
  };
}
