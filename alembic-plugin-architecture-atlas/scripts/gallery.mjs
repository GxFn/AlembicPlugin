// 从真实浏览器截取逐图缩览供人工看图。缩览只在 .tmp 下使用，不代替独立的尺寸与交互回执。

import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { read } from './inventory.mjs';
import { serve } from './serve.mjs';

const db = JSON.parse(read('dist/atlas.json'));
const server = await serve();
const host = `http://127.0.0.1:${server.address().port}`;
mkdirSync('.tmp', { recursive: true });
process.env.TMPDIR = resolve('.tmp');
const browser = await chromium.launch({
  headless: true,
  ...(process.env.ATLAS_CHROME ? { executablePath: process.env.ATLAS_CHROME } : { channel: 'chrome' }),
});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const sheet = await browser.newPage({ viewport: { width: 1452, height: 920 } });
  for (const view of ['flow', 'files', 'journey']) {
    const items = view === 'journey' ? db.journeys : db.docs;
    let html = '';
    for (const item of items) {
      await page.goto(`${host}/#/${view}/${item.id}`);
      await page.waitForFunction(
        (id) => location.hash.endsWith(id) && document.querySelector('.diagram[data-ready="1"]'),
        item.id,
      );
      const graph = page.locator(view === 'journey' ? '.seqbox' : '.plot');
      if (view === 'files' && (await page.locator('[data-expand=topic]').count())) {
        await page.locator('[data-expand=topic]').click();
        await page.waitForSelector('.diagram[data-ready="1"]');
      }
      if (view === 'flow') {
        await page.locator('[data-act=mode1]').click();
        await page.waitForSelector('.diagram[data-ready="1"]');
      }
      if (view !== 'journey') {
        await page.locator('[data-act="fit"]').click();
      }
      const bytes = await graph.screenshot();
      html += `<div><label>${item.id} ${item.title}</label><img src="data:image/png;base64,${bytes.toString('base64')}"></div>`;
      if (+item.id === 12 || item === items.at(-1)) {
        await sheet.setContent(
          `<body style="margin:0;background:#151824;color:white;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font:15px sans-serif"><style>label{padding:5px;display:block}img{width:100%;height:201px;object-fit:contain;background:#0c101a}</style>${html}`,
        );
        await sheet.screenshot({ path: `.tmp/${view}${item.id}.png`, fullPage: true });
        html = '';
      }
    }
  }
  // 先等待页面及其 ELK Worker 退出，避免最后一张截图的页面还持有传输。
  await Promise.all([page.close(),sheet.close()]);
  console.log(`已生成 ${db.docs.length * 2+db.journeys.length} 幅图的五张缩览`);
} finally {
  server.close();
  server.closeAllConnections();
  await browser.close();
}
