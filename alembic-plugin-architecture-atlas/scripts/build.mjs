import { copyFileSync, mkdirSync } from 'node:fs';
import { build } from 'esbuild';
import { baseline, defs, documents, edges, files } from './compile.mjs';
import { save, source, topics } from './inventory.mjs';
import { portable } from './portable.mjs';
import { clean } from './privacy.mjs';

mkdirSync('dist', { recursive: true });
for (const file of ['index.html', 'style.css']) {
  copyFileSync(`src/${file}`, `dist/${file}`);
}
copyFileSync('node_modules/elkjs/lib/elk-worker.min.js', 'dist/elk-worker.min.js');
const docs = documents();
const extra = (await import('./content.mjs')).extras();
// 离线索引只发出定义、引用和已选择的证据行，服务器不接受外部文件路径。
const collect = new Map();
const add = (file, n) => {
  if (!collect.has(file)) {
    collect.set(file, new Set());
  }
  collect.get(file).add(n);
};
for (const e of edges) {
  add(e.from, e.line);
  for (const member of e.members) {
    for (const use of member.uses) {
      add(e.from, use);
    }
  }
}
for (const [path, list] of Object.entries(defs)) {
  for (const d of list) {
    add(path, d[1]);
  }
}
function refs(v) {
  if (v && typeof v === 'object') {
    if (v.path && v.line && v.snippet) {
      add(v.path, v.line);
    }
    for (const item of Object.values(v)) {
      refs(item);
    }
  }
}
refs([docs, extra]);
const sampleLines = {};
for (const [file, nums] of collect) {
  const lines = source(file).split('\n');
  sampleLines[file] = Object.fromEntries(
    [...nums].map((n) => [n, clean(lines[n - 1].trim().slice(0, 215))]),
  );
}
save(
  'dist/atlas.json',
  JSON.stringify({ docs, topics, files, edges, defs, baseline, sampleLines, ...extra }),
);
await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  format: 'esm',
  target: 'es2022',
  outfile: 'dist/main.js',
  minify: true,
});
portable();
console.log(`${docs.length} topics · ${edges.length} imports · dist/`);
