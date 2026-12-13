import assert from 'node:assert/strict';
import { verifyLedger } from './test-ledger.mjs';

export async function checkReading(page, db, ui) {
  const { goto, ready, button, shot, key, width } = ui;
  const result = { ledger: [], operations: 0, branches: 0, returned: [], examples: [], modes: [] };
  const check = async (outgoing, method = 'back') => {
    await outgoing.scrollIntoViewIfNeeded();
    await outgoing.focus();
    const prev = await page.evaluate(() => ({
      url: location.hash,
      scroll: scrollY,
      view: document.querySelector('.viewport')?.getAttribute('transform'),
      anchor: document.querySelector('.diagram')?.dataset.anchor,
    }));
    await outgoing.click();
    await page.waitForSelector('pre.match');
    const line = await page.locator('pre.match').innerText();
    assert(!line.includes('请按相对路径'), line);
    if (method === 'back') {
      await page.goBack();
    } else {
      await page.locator('a.returnPath').click();
    }
    await ready();
    await page.waitForFunction((h) => location.hash === h, prev.url);
    const restored = await page.evaluate(() => {
      const svg = document.querySelector('.canvas');
      const selected = svg.querySelector('g[data-e].lit');
      const a = selected?.getBoundingClientRect(),
        v = svg.getBoundingClientRect();
      return {
        url: location.hash,
        scroll: scrollY,
        anchor: document.querySelector('.diagram').dataset.anchor,
        view: svg.querySelector('.viewport').getAttribute('transform'),
        focus: !!document.activeElement?.closest('a,button,summary,.diagram'),
        visible:
          !!a &&
          a.left >= v.left - 1 &&
          a.right <= v.right + 1 &&
          a.top >= v.top - 1 &&
          a.bottom <= v.bottom + 1,
      };
    });
    assert.equal(restored.anchor, prev.anchor, `返回图后关系变更 ${prev.url}`);
    assert(restored.visible, `关系不在可见画布中 ${prev.url}`);
    assert(
      Math.abs(prev.scroll - restored.scroll) < 14,
      `阅读位置漂移 ${prev.url} ${prev.scroll} → ${restored.scroll}`,
    );
    assert(restored.focus, `没有恢复键盘焦点 ${prev.url}`);
    const transform = (s) => s.match(/-?\d+(?:\.\d+)?/g).map(Number);
    assert(
      transform(prev.view).every((v, i) => Math.abs(v - transform(restored.view)[i]) < 0.05),
      `变换未恢复 ${prev.url} ${prev.view} -> ${restored.view}`,
    );
    result.returned.push({ target: prev.anchor, line: line.split('　')[0], method });
  };
  // 查看并逐项切换，核对只有所选处理器、实际返回、适用证据进入正文。
  for (const tool of db.tools) {
    await goto(`tools/${tool.name}`);
    for (const op of tool.operations) {
      if (await page.locator('[data-opselect]').count()) {
        await page.locator('[data-opselect]').selectOption(op.key);
      } else {
        await page.locator(`[data-opkey="${op.key}"]`).click();
      }
      const current = page.locator('.operation');
      assert.equal(await current.getAttribute('data-operation'), op.key);
      const text = await current.innerText();
      for (const v of [op.handler, op.effect, op.success, op.input, op.bound]) {
        assert(text.includes(v), `${tool.name} ${op.key} 缺少 ${v}`);
      }
      for (const other of tool.handlers) {
        if (
          !tool.operations.some((o) => o.handler === other.symbol && o.key === op.key) &&
          !op.target.path.endsWith('ProjectSkillService.ts') &&
          tool.operations.some((o) => o.handler === other.symbol)
        ) {
          assert(
            !(await page.locator('.facts').innerText()).includes(other.symbol),
            `${tool.name} 泄露其他处理器`,
          );
        }
      }
      const body = await page.locator('.opProof').innerText();
      for (const a of op.samples) {
        assert(body.includes(`${a.path}:${a.line}`), `错误断言 ${op.key}`);
      }
      assert.equal(
        await page.locator('.opFlow').getAttribute('href'),
        `#/flow/${op.topic}?branch=${op.branch}&edge=${op.edge}`,
      );
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `操作页溢出 ${tool.name} ${op.key}`,
      );
      result.operations++;
    }
  }
  for (const d of db.docs) {
    await goto(`flow/${d.id}`);
    await ready();
    for (const branch of d.routes) {
      await page.locator('.branchpick select').selectOption(branch.key);
      await ready();
      const shown = await page.evaluate(() => ({
        ids: [...document.querySelectorAll('.stepstrip [data-pick]')].map((e) => e.dataset.pick),
        active: [...document.querySelectorAll('.canvas [data-e]')].map((e) => e.dataset.e),
        stage: document.querySelector('[aria-current="step"]')?.textContent,
        over: document.documentElement.scrollWidth - innerWidth,
      }));
      assert.deepEqual(shown.ids, branch.ids, `${d.id} ${branch.key}`);
      assert(
        shown.active.length &&
          shown.active.every((e) => branch.ids.includes(e)) &&
          shown.stage &&
          shown.over <= 1,
        JSON.stringify([d.id, branch.key, shown]),
      );
      result.branches++;
    }
    const linked = d.flow.find((e) => e.check);
    await goto(`flow/${d.id}?edge=${linked.id}`);
    await ready();
    await page.locator('.inspect .bound summary').click();
    await check(page.locator('.inspect .bound a').first(), +d.id % 2 ? 'back' : 'link');
    await goto(`files/${d.id}`);
    await ready();
    const edge = await page.locator('.canvas [data-e]').first().getAttribute('data-e');
    await page.locator(`[data-edge="${edge}"]`).click();
    await ready();
    await check(page.locator('.inspect a').first());
  }
  // 使用实际入口走通一次正常检索和一次严格路由失败，不执行任何产品命令。
  await goto('home');
  await page.locator('.home a[href="#/tools"]').first().click();
  await page.locator('[data-key=q]').fill('alembic_search');
  await page.locator('#matches a').first().click();
  await page.locator('.opFlow').click();
  await ready();
  assert.equal(await page.locator('.diagram').getAttribute('data-branch'), 'search');
  await button('out');
  await page.locator('.inspect .proof summary').first().click();
  assert((await page.locator('.inspect .anchorLine').first().innerText()).includes('engine.search'));
  await check(page.locator('.inspect .proof a').first());
  await page.locator('.inspect .bound summary').click();
  await check(page.locator('.inspect .bound a'), 'link');
  await page.reload();
  await ready();
  assert.equal(await page.locator('.diagram').getAttribute('data-anchor'), 'edge=R-11-engine');
  await goto('home');
  await page.locator('.home a[href="#/cases"]').first().click();
  await page.locator('.tabs a[href="#/cases/strict"]').first().click();
  await page.waitForFunction(() => document.querySelectorAll('.case').length === 1);
  await page.locator('.case a[href*="R-11-offline"]').click();
  await ready();
  assert.equal(await page.locator('.diagram').getAttribute('data-branch'), 'strict');
  assert.equal(await page.locator('[data-stage="3"]').isDisabled(), true);
  assert.equal(await page.locator('[data-pick="R-11-engine"]').count(), 0);
  await page.locator('[data-stage="4"]').click();
  await ready();
  await page.locator('[data-pick="R-11-project"]').click();
  await ready();
  assert((await page.locator('.inspect').innerText()).includes('blocked'));
  await page.locator('.inspect .proof summary').first().click();
  assert(
    (await page.locator('.inspect .anchorLine').first().innerText()).includes('createCleanMcpError'),
  );
  await check(page.locator('.inspect .proof a').first(), 'link');
  await page.locator('.inspect .bound summary').click();
  await check(page.locator('.inspect .bound a'));
  await page.reload();
  await ready();
  assert.equal(await page.locator('.diagram').getAttribute('data-branch'), 'strict');
  assert.equal(await page.locator('.diagram').getAttribute('data-anchor'), 'edge=R-11-project');
  result.examples = ['search → engine → 处理器断言', 'strict → 跳过处理器 → blocked → 诊断断言'];
  for (const name of ['dark', 'light']) {
    if ((await page.locator('html.light').count()) !== Number(name === 'light')) {
      await button('theme');
    }
    await goto('ledger');
    result.ledger.push({ theme: name, visited: await verifyLedger(page, db) });
    for (const route of [
      'ledger',
      'flow/11',
      'files/07',
      'flow/01',
      'tools/alembic_search',
      'tools/alembic_work',
      'tools/alembic_job',
      'flow/11?branch=strict&edge=R-11-project',
    ]) {
      await goto(route);
      if (route === 'ledger') {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      } else if (route.startsWith('flow') || route.startsWith('files')) {
        await ready();
        await page.locator('.diagram').evaluate((d) => d.scrollIntoView({ block: 'start' }));
      } else {
        await page.evaluate(() => window.scrollTo(0, 0));
      }
      if (name === 'dark' || width === 865 || route.startsWith('flow/11')) {
        const id = route.includes('?') ? 'strict' : route.replace('/', '-');
        await shot(`after-${id}${name === 'dark' ? '' : '-light'}`);
      }
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `${route} overflow`,
      );
    }
    result.modes.push(name);
  }
  if (await page.locator('html.light').count()) {
    await button('theme');
  }
  console.log(
    key,
    result.operations,
    'operation branches,',
    result.branches,
    'routes,',
    result.returned.length,
    'evidence roundtrips',
  );
  return result;
}
