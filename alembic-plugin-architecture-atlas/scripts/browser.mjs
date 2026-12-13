import { checkReading } from './test-reading.mjs';
import { checkWalks, offlineWalks } from './test-walks.mjs';
// 仅启动本项目编译出的静态站与无持久用户资料的测试浏览器。全部请求限制到回环测试端口。

import { strict as assert } from 'node:assert';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { pageKey, readerHash, sizes } from './identity.mjs';
import { read, save, sha } from './inventory.mjs';
import { serve } from './serve.mjs';
import './build.mjs';
const db = JSON.parse(read('dist/atlas.json'));
const hash = readerHash();
const server = await serve();
const host = `http://127.0.0.1:${server.address().port}`;
const report = {
  date: new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Los_Angeles' }).format(new Date()),
  readerHash: hash,
  baseline: db.baseline.commit,
  browser: '',
  runs: [],
  screens: {},
  actions: [],
  compare: {},
  coverage: db.coverage,
  previous: '1927413',
};
const errors = [];
const expectedBefore = JSON.parse(read('proof/compare/before.json'));
for (const item of expectedBefore) {
  const file = `before-${item.route.replace('/', '-')}-${item.width}x${item.height}.png`;
  report.compare[file] = sha(readFileSync(`proof/compare/${file}`));
}
mkdirSync('.tmp', { recursive: true });
mkdirSync('proof', { recursive: true });
process.env.TMPDIR = resolve('.tmp');
const probe = process.argv.includes('--probe');
let browser;
try {
  browser = await chromium.launch({
    headless: true,
    ...(process.env.ATLAS_CHROME
      ? { executablePath: process.env.ATLAS_CHROME }
      : { channel: 'chrome' }),
  });
  report.browser = `Chromium ${browser.version()}`;
  const offline = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true });
  let externalRequests = 0;
  offline.on('request', (r) => {
    if (/^https?:/.test(r.url())) {
      externalRequests++;
    }
  });
  const single = 'static/AlembicPlugin-Atlas.html';
  await offline.goto(`${pathToFileURL(resolve(single)).href}#/flow/11?branch=strict&edge=R-11-project`);
  await offline.waitForSelector('.diagram[data-ready="1"]');
  await offline.locator('.inspect .bound summary').click();
  await offline.locator('.inspect .bound a').click();
  await offline.waitForSelector('pre.match');
  await offline.locator('.returnPath').click();
  await offline.waitForSelector('.diagram[data-ready="1"]');
  assert.equal(await offline.locator('.diagram').getAttribute('data-branch'), 'strict');
  const walk = await offlineWalks(offline, pathToFileURL(resolve(single)).href);
  assert.equal(externalRequests, 0);
  report.offline = { hash: sha(readFileSync(single)), externalRequests, walk, passed: true };
  await offline.close();
  const run = async ([width, height]) => {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
      locale: 'zh-CN',
      hasTouch: width < 500,
      reducedMotion: 'reduce',
    });
    await context.route('**/*', (route) =>
      route.request().url().startsWith(`${host}/`) ? route.continue() : route.abort(),
    );
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', (e) => {
      console.error('页面异常', e.message.slice(0, 160));
      errors.push(e.message.slice(0, 180));
    });
    const key = pageKey(width, height),
      run = { size: key, diagrams: [], pages: 0 };
    report.runs.push(run);
    const goto = async (route) => {
      await page.goto(`${host}/#/${route}`);
      await page.waitForFunction(
        (r) =>
          location.hash === `#/${r}` &&
          document.querySelector('main') &&
          document.title.includes('AlembicPlugin'),
        route,
      );
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      const info = await page.evaluate(() => [
        document.documentElement.scrollWidth - innerWidth,
        document.querySelector('h1')?.innerText,
      ]);
      if (info[0] > 1 || !info[1] || info[1] === '没有找到这个入口') {
        errors.push([key, route, info]);
      }
      run.pages++;
    };
    const screen = async (name) => {
      const file = `${name}-${key}.png`;
      const data = await page.screenshot({
        animations: 'disabled',
        path: (probe ? '.tmp/' : 'proof/') + file,
      });
      report.screens[file] = sha(data);
    };
    const shot = async (name) => {
      const file = `${name}-${key}.png`;
      const bytes = await page.screenshot({
        animations: 'disabled',
        path: (probe ? '.tmp/' : 'proof/compare/') + file,
      });
      report.compare[file] = sha(bytes);
    };
    const button = async (action) => page.locator(`[data-act="${action}"]`).first().click();
    const ready = () => page.waitForSelector('.diagram[data-ready="1"]');
    const target = async (route) => {
      await goto(route);
      await ready();
      await page.locator('.diagram').evaluate((e) => e.scrollIntoView({ block: 'start' }));
      const stats = await page.evaluate(() => {
        const svg = document.querySelector('.canvas,.seqbox svg'),
          view = svg.getBoundingClientRect();
        const nodes = [...svg.querySelectorAll('[data-node]')],
          arrows = [...svg.querySelectorAll('[data-e], [data-step]')];
        const overlap = nodes.some((n, i) =>
          nodes.slice(i + 1).some((b) => {
            const x = n.getBoundingClientRect(),
              y = b.getBoundingClientRect();
            return (
              Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 &&
              Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1
            );
          }),
        );
        const clipped = nodes
          .filter((n) =>
            [...n.querySelectorAll('text')].some(
              (t) => t.getComputedTextLength() > n.querySelector('rect').getBBox().width - 6,
            ),
          )
          .map((n) => n.dataset.node);
        const visible = nodes.filter((n) => {
          const r = n.getBoundingClientRect();
          return (
            r.left < view.right && r.right > view.left && r.top < view.bottom && r.bottom > view.top
          );
        }).length;
        const inside = nodes.filter((n) => {
          const b = n.getBoundingClientRect();
          return (
            b.left >= view.left - 1 &&
            b.top >= view.top - 1 &&
            b.right <= view.right + 1 &&
            b.bottom <= Math.min(view.bottom, innerHeight) + 1
          );
        }).length;
        const sizes = [...svg.querySelectorAll('text')].map(
          (t) => parseFloat(getComputedStyle(t).fontSize) * t.getScreenCTM().a,
        );
        return {
          nodes: nodes.length,
          arrows: arrows.length,
          visible,
          inside,
          overlap,
          clipped,
          minText: Math.round(Math.min(...sizes) * 10) / 10,
          width: Math.round(view.width),
          height: Math.round(view.height),
          broken: arrows.some((a) => !a.getBBox().width && !a.getBBox().height),
        };
      });
      if (
        stats.minText < 11 ||
        stats.overlap ||
        stats.clipped.length ||
        stats.width < 250 ||
        stats.height < 90 ||
        stats.broken ||
        stats.arrows < 1 ||
        (stats.nodes && stats.inside !== stats.nodes)
      ) {
        errors.push([key, route, stats]);
        console.log('图形检查', route, key, stats.clipped, stats.visible, stats.inside, stats.minText);
      }
      run.diagrams.push({ route, ...stats });
    };
    await goto('home');
    await screen('home');
    for (const r of [
      'guide/start',
      'guide/journey',
      'guide/objects',
      'guide/principles',
      'tools',
      'index',
      'cases',
      'ledger',
      'topics',
    ]) {
      await goto(r);
      if ((width === 865 && r === 'tools') || (width === 1440 && r === 'guide/start')) {
        await screen(r.replace('/', '-'));
      }
    }
    for (const d of db.docs) {
      await goto(`topic/${d.id}`);
      for (const r of ['files', 'flow']) {
        await target(`${r}/${d.id}`);
        const actual = run.diagrams.at(-1);
        // 局部阅读与完整库存分别验收。展开后的原专题关系及每一项直接引用不能消失。
        if (r === 'files') {
          await button('mode1');
          await ready();
          actual.full = await page.locator('.canvas [data-e]').count();
          assert.equal(actual.full, d.allIds.length);
          await button('mode0');
          await ready();
          if (await page.locator('[data-expand=topic]').count()) {
            await page.locator('[data-expand=topic]').click();
            await ready();
          }
        } else {
          await button('mode1');
          await ready();
        }
        actual.expanded = await page.locator('.canvas [data-e]').count();
        assert.equal(actual.expanded, r === 'files' ? d.edgeIds.length : d.flow.length);
        // 几何方向与图源逐边比对。箭头首尾必须落在对应节点的边界上。
        const arrows = await page.locator('.canvas [data-e]').evaluateAll((elements) => {
          const bounds = new Map(
            [...document.querySelectorAll('.canvas [data-node]')].map((n) => [
              n.dataset.node,
              n.querySelector('rect').getBoundingClientRect(),
            ]),
          );
          const distance = (r, p) =>
            Math.max(
              r.left - p.x,
              p.x - r.right,
              r.top - p.y,
              p.y - r.bottom,
              Math.min(...[r.left - p.x, p.x - r.right, r.top - p.y, p.y - r.bottom].map(Math.abs)),
            );
          return elements.map((node) => {
            const line = node.querySelector('.line'),
              pts = line.points;
            const start = pts.getItem(0).matrixTransform(line.getScreenCTM());
            const end = pts.getItem(pts.numberOfItems - 1).matrixTransform(line.getScreenCTM());
            const { e, from, to } = node.dataset;
            return [
              e,
              from,
              to,
              Math.max(distance(bounds.get(from), start), distance(bounds.get(to), end)),
            ];
          });
        });
        const sources = new Map(
          (r === 'flow' ? d.flow : db.edges.filter((e) => d.edgeIds.includes(e.id))).map((e) => [
            e.id,
            e,
          ]),
        );
        let mismatched = 0;
        for (const [edge, from, to, distance] of arrows) {
          const datum = sources.get(edge);
          if (!datum || datum.from !== from || datum.to !== to || distance > 2) {
            mismatched++;
          }
        }
        actual.mismatched = mismatched;
        if (mismatched) {
          errors.push([key, r, d.id, '端点不符', mismatched]);
        }
        if (r === 'flow') {
          const linked = d.flow.filter((e) => e.check);
          const actualRows = await page
            .locator('.relations .rel')
            .evaluateAll((rows) =>
              rows.map((row) => [
                row.id,
                row.querySelector('.bound')?.innerText || '',
                row.querySelector('.bound summary')?.textContent || '',
              ]),
            );
          for (const e of linked) {
            const row = actualRows.find((a) => a[0] === e.id);
            assert(
              row?.[1].includes(e.scope) && row[2].includes(`${e.check.path}:${e.check.line}`),
              `${e.id} 断言定位错误`,
            );
          }
          actual.linked = linked.length;
        }
        await button('mode0');
        await ready();
        if (d.id === '01' && r === 'flow' && [1440, 390].includes(width)) {
          await screen('ownership');
        }
        if (width === 1440 && d.id === '19' && r === 'flow') {
          await page.locator('[data-edge="R-19-wire"]').click();
          await ready();
          await page.locator('.inspect summary').first().click();
          await page.locator('.inspect').evaluate((e) => e.scrollIntoView({ block: 'center' }));
          await screen('evidence');
        }
        if (width === 1440 && d.id === '02' && r === 'files') {
          await screen('imports');
        }
        if (width === 1440 && d.id === '04' && r === 'files') {
          await screen('adapters');
        }
        if (width === 1440 && r === 'files' && d.id === '11') {
          await page.locator('.toolbar input').fill('@alembic/core/search');
          await ready();
          await screen('core');
        }
        if (width === 390 && d.id === '11' && r === 'files') {
          await screen('files');
        }
        if (width === 1280 && d.id === '11' && r === 'flow') {
          await page.keyboard.press('ArrowRight');
          await screen('search');
        }
      }
    }
    for (const j of db.journeys) {
      await target(`journey/${j.id}`);
      for (let i = 0; i < j.items.length; i++) {
        await page.keyboard.press('ArrowRight');
        assert.equal(
          await page.locator('.handoff h3').innerText(),
          j.items[(i + 1) % j.items.length].label,
        );
        assert.equal(await page.locator('.seqbox .now').count(), 1);
        if (
          j.items[(i + 1) % j.items.length].id === 'J-B-answer' &&
          (width === 390 || width === 1440)
        ) {
          await screen('journey');
        }
      }
      await button('whole');
      assert.equal(await page.locator('.seqbox [data-step]').count(), j.items.length);
    }
    run.reading = await checkReading(page, db, { goto, ready, button, shot, key, width, probe });
    run.walks = await checkWalks(page, db, { goto, screen, button, key, width });
    for (const c of db.cases) {
      await goto(`cases/${c.id}`);
    }
    await goto('tools');
    await page.locator('[data-key=host]').selectOption({ label: 'Codex 名称快照' });
    assert.equal(await page.locator('#matches a').count(), db.observed.names.length);
    await page.locator('[data-key=q]').fill('alembic_search');
    assert.equal(await page.locator('#matches a').count(), 1);
    await page.locator('[data-key=host]').selectOption({ label: 'Claude Code' });
    await page.locator('[data-key=effect]').selectOption({ label: '只读' });
    await page.locator('[data-key=module]').selectOption({ label: '公开查询' });
    await page.locator('#matches a').first().click();
    await page.waitForSelector('.facts');
    await page.goBack();
    await page.waitForSelector('#matches');
    assert.equal(await page.locator('[data-key=q]').inputValue(), 'alembic_search');
    await goto('cases');
    await page.locator('.case a').nth(15).scrollIntoViewIfNeeded();
    await page.locator('.case a').nth(15).click();
    await page.waitForSelector('.case');
    await page.goBack();
    await page.waitForFunction(
      () => document.querySelectorAll('.case').length > 1 && window.scrollY > 0,
    );
    await page.locator('[data-key=q]').fill('PROJECT_NOT_INITIALIZED');
    assert.equal(await page.locator('.case').count(), 1);
    await goto('home');
    await button('list');
    assert(await page.locator('.cards.list').count());
    await button('grid');
    await page.locator('[data-group="架构基础"]').click();
    assert.equal(await page.locator('.cards a:visible').count(), 6);
    await button('search');
    await page.locator('dialog input').fill('J-B-answer');
    assert((await page.locator('dialog .results').innerText()).includes('交回检索结果'));
    await page.locator('dialog input').fill('executeReadOnlySearch');
    assert(
      (await page.locator('dialog .results').innerText()).includes('read-only-search-executor.ts'),
    );
    await page.keyboard.press('Escape');
    await goto('flow/01?edge=R-01-core');
    await ready();
    assert.equal(
      await page.locator('.inspect .proof .anchorLine').first().getAttribute('class'),
      'codeLine anchorLine',
    );
    assert(
      (await page.locator('.inspect .proof summary').first().textContent()).includes(
        'handlers/search.ts:67',
      ),
    );
    assert.equal(await page.locator('.canvas [data-kind="返回"]').count(), 3);
    await goto('topic/02');
    await button('save');
    await button('saved');
    assert((await page.locator('dialog').innerText()).includes('双宿主启动'));
    await page.keyboard.press('Escape');
    await button('focus');
    assert(await page.locator('body.focus').count());
    await button('focus');
    await button('theme');
    assert(await page.locator('html.light').count());
    if (width === 865) {
      await page.waitForSelector('#toast.on', { state: 'hidden' });
      await screen('light');
    }
    await button('theme');
    await goto('files/11');
    await ready();
    const input = page.locator('.toolbar input');
    await input.fill('I-90a6374627');
    await ready();
    assert.equal(await page.locator('.rel').count(), 1);
    await page.locator('.rel button').click();
    assert((await page.locator('.inspect').innerText()).includes('SearchEngine'));
    await page.locator('.inspect details summary').click();
    assert(
      (await page.locator('.inspect .use').allInnerTexts()).some((s) => s.includes('new SearchEngine')),
    );
    await button('evidence');
    assert(await page.locator('#I-90a6374627.active').count());
    await page.locator('.rel a').first().click();
    await page.waitForSelector('pre.match');
    assert((await page.locator('pre.match').innerText()).includes('import'));
    await goto('journey/B?step=J-B-guard');
    await ready();
    assert((await page.locator('.handoff h3').innerText()).includes('审查文件'));
    await goto('flow/11?edge=R-11-engine');
    await ready();
    assert((await page.locator('.inspect').innerText()).includes('R-11-engine'));
    await page.locator('.inspect summary').first().click();
    assert((await page.locator('.inspect pre').first().innerText()).includes('engine.search'));
    await page.locator('.inspect .bound summary').click();
    assert((await page.locator('.inspect .bound pre').innerText()).includes('searchEngine.search'));
    await page.locator('.inspect .bound a').click();
    await page.waitForSelector('pre.match');
    await page.locator('article a[href*="R-11-engine"]').first().click();
    await ready();
    assert((await page.locator('.inspect').innerText()).includes('R-11-engine'));
    await goto('files/02');
    await ready();
    await page.locator('[data-node="bin/host-mcp.ts"]').first().press('Enter');
    await button('mode2');
    await ready();
    await button('mode4');
    await ready();
    await button('mode3');
    await page.waitForSelector('.diagram[data-ready=empty]');
    await button('mode2');
    await ready();
    await button('mode1');
    await ready();
    assert.equal(await page.locator('.rel').count(), db.docs.find((d) => d.id === '02').allIds.length);
    await button('mode0');
    await ready();
    await button('fit');
    await button('out');
    await button('in');
    await button('layout');
    await ready();
    await button('full');
    await page.waitForSelector('.diagram:fullscreen,.diagram.expanded');
    await button('full');
    await page.waitForFunction(() => !document.fullscreenElement);
    if (width < 500) {
      await button('menu');
      assert(await page.locator('dialog[open]').count());
      await button('close');
    }
    report.actions.push(
      `${key} · 旅程逐步前进 / 筛选与返回 / 收藏 / 主题 / 专注 / 搜索 / 图表互定位 / 三向邻接 / 全量 / 所有默认图的箭头端点 / 断言回跳 / 深链接 / 布局与全屏 / 推演逐步取证、双向比较、操作合同和条件原图往返`,
    );
    console.log(key, run.diagrams.length, 'graphs', run.pages, 'pages', errors.length, 'findings');
    await context.close();
  };
  const suites =
    probe && process.env.ATLAS_TEST_WIDTH
      ? [sizes.filter((wh) => wh[0] === Number(process.env.ATLAS_TEST_WIDTH))]
      : [sizes.slice(2), sizes.slice(0, 2)];
  for (const group of suites) {
    await Promise.all(group.map(run));
  }
  if (errors.length) {
    console.error(JSON.stringify(errors.slice(0, 10)));
    throw new Error(`${errors.length} 个浏览器检查未通过`);
  }
  assert.equal(readerHash(), hash, '验收期间阅读器发生变化');
  save(probe ? '.tmp/probe.json' : 'plans/browser.json', report);
} finally {
  await browser?.close();
  server.close();
}
