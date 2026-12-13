// 便携版使用和预览完全相同的数据与 JS。内联 JSON 和 Worker 不能依赖 file: 下的跨文件 fetch。
import { mkdirSync } from 'node:fs';
import { read, save } from './inventory.mjs';
export function portable() {
  const css = read('dist/style.css');
  const js = read('dist/main.js').replaceAll(/<\/script/gi, '<\\/script');
  const data = read('dist/atlas.json').replaceAll('<', '\\u003c');
  const worker = Buffer.from(read('dist/elk-worker.min.js')).toString('base64');
  const html = read('dist/index.html')
    .replace('<link rel="stylesheet" href="./style.css">', () => `<style>${css}</style>`)
    .replace(
      '<script type="module" src="./main.js"></script>',
      () =>
        `<script type="application/json" id="atlas-inline">${data}</script><script type="application/octet-stream" id="layout-inline">${worker}</script><script type="module">${js}</script>`,
    );
  if (/(?:127\.0\.0\.1|localhost):\d+|\/Users\/[^/]+\//.test(html)) {
    throw new Error('便携版检测到本机地址或机器路径，请复核数据摘录。');
  }
  mkdirSync('static', { recursive: true });
  save('static/AlembicPlugin-Atlas.html', html);
}
