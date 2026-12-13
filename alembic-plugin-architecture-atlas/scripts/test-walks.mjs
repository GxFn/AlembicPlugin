import assert from 'node:assert/strict';

// 用独立预期核对可见的分歧与终点，避免从待测页面本身反推正确答案。
const paths = {
  search: {
    search: ['strict', '11-open', '11-pass', 'actualMode=semantic'],
    strict: ['search', '11-offline', '11-project', 'strict-publication-route-unavailable'],
    error: ['search', '11-engine', '11-project', 'INTERNAL_ERROR'],
    missing: ['search', '11-offline', '11-project', 'knowledge-database-unavailable'],
    vector: ['search', '11-vector', '11-project', 'STRICT_PUBLICATION_VECTOR_PROVIDER_UNAVAILABLE'],
    get: ['expand', '11-result', '11-pass', '无 expanded'],
    expand: ['get', '11-result', '11-pass', '有 expanded'],
  },
  job: {
    status: ['rescan', '08-lookup', '08-read', '沿用旧值'],
    rescan: ['status', '08-start', '08-done', 'alembic_rescan'],
    uninitialized: ['rescan', '08-gate', '08-gate', 'PROJECT_NOT_INITIALIZED'],
    rejected: ['rescan', '07-explicit', '07-reject', 'PROJECT_ROOT_REQUIRED'],
  },
  guard: {
    failed: ['passed', '12-verify', '12-status', 'failed'],
    passed: ['failed', '12-verify', '12-status', 'passed'],
    missing: ['failed', '12-snapshot', '12-snapshot', 'skipped'],
  },
  submit: {
    pending: ['quality', '15-style', '15-count', 'pending'],
    quality: ['pending', '15-style', '15-style', 'QUALITY_GATE_FAILED'],
  },
  dimension: {
    failed: ['retry', '16-mark', '16-failed', 'rebuild-required'],
    retry: ['failed', '16-mark', '16-skill', 'attempted=true'],
  },
  evolve: {
    proposal: ['executed', '17-gone', '17-deferred', 'proposal-only:proposal-created'],
    executed: ['proposal', '17-gone', '17-gone', 'degraded'],
  },
};
const overflow = async (page) =>
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), page.url());
const wait = (page, group, item) =>
  page.waitForSelector(`[data-walk="${group}"][data-scenario="${item}"]`);
async function checkJump(page, target, next, back, browser = false) {
  const link = page.locator(target).first();
  await link.scrollIntoViewIfNeeded();
  await link.focus();
  const before = await page.evaluate(() => ({ hash: location.hash, top: scrollY }));
  await link.click();
  await page.waitForSelector(next);
  await overflow(page);
  if (browser) {
    await page.goBack();
  } else {
    await page.locator(back).first().click();
  }
  await page.waitForFunction(
    (prev) =>
      location.hash === prev.hash &&
      document.querySelector('.walk') &&
      Math.abs(scrollY - prev.top) < 5 &&
      document.activeElement?.closest('.walk') !== null,
    before,
  );
  assert(await link.evaluate((el) => el === document.activeElement), target);
}
export async function offlineWalks(page, filename) {
  const route = '#/flows/search/strict/R-11-project?against=error&proof=test';
  await page.goto(filename + route);
  await wait(page, 'search', 'strict');
  await checkJump(page, '.walkMaterial .proof a', 'pre.match', '.returnPath');
  await checkJump(page, '.walkOut a:last-child', '.operation[data-operation="search"]', '.walkReturn');
  await checkJump(
    page,
    '.walkOut a:first-child',
    '.diagram[data-ready="1"][data-branch="strict"][data-anchor="edge=R-11-project"]',
    '.walkReturn',
  );
  await page.reload();
  await wait(page, 'search', 'strict');
  assert(page.url().endsWith(route));
  assert.equal(await page.locator('.walk [data-proof="test"]').getAttribute('aria-pressed'), 'true');
  return { route, evidence: true, graph: true, operation: true, reload: true };
}

export async function checkWalks(page, db, { goto, screen, button, width, key }) {
  const record = {
    themes: [],
    cases: [],
    steps: 0,
    swaps: 0,
    search: [],
    returns: 0,
    comparisonPairs: 0,
  };
  await goto('home');
  await page.locator('.hero a[href="#/flows"]').click();
  await wait(page, 'search', 'search');
  const active = page.locator('[data-side="current"]');
  const against = page.locator('[data-side="against"]');
  const proof = page.locator('.walkProof');
  const selected = page.locator('.walk [data-edge][aria-current="step"]');
  const swap = page.locator('[data-swap]');
  const pick = async (c, b) => {
    await active.selectOption(c);
    await against.selectOption(b);
    assert.equal(await active.inputValue(), c);
    assert.equal(await against.inputValue(), b);
  };
  for (const mode of ['dark', 'light']) {
    if ((await page.locator('html.light').count()) !== Number(mode === 'light')) {
      await button('theme');
    }
    record.themes.push(mode);
    for (const [index, g] of db.walks.entries()) {
      if (width < 761) {
        await page.locator('.walkSmall select').selectOption(g.id);
      } else {
        await page.locator('.walkGroups a').nth(index).click();
      }
      await wait(page, g.id, g.cases[0].id);
      await page.evaluate(() => scrollTo(0, 0));
      await overflow(page);
      if (
        (index === 0 || index === 2 || (index === 1 && mode === 'dark')) &&
        (width === 390 || width === 1440)
      ) {
        await screen(`walk-${g.id}-${mode}`);
      }
      if (mode === 'light') {
        await swap.click();
        assert.equal(await active.inputValue(), g.cases[1].id);
        await page.locator('[data-position="2"]').click();
        assert.equal(await page.locator('[data-proof="payload"]').getAttribute('aria-pressed'), 'true');
        await overflow(page);
        await swap.click();
        record.swaps++;
        continue;
      }
      for (const c of g.cases) {
        const [other, first, last, field] = paths[g.id][c.id];
        await pick(c.id, other);
        const expectedFirst = `R-${first}`;
        const expectedEnd = `R-${last}`;
        const summary = await page.evaluate(() => ({
          fork: document.querySelector('.walkDiff').dataset.fork,
          rows: [...document.querySelectorAll('[data-different]')].map((r) =>
            [...r.querySelectorAll('strong')].map((e) => e.innerText),
          ),
          order: [...document.querySelectorAll('.walkTrace [data-edge]')].map((e) => e.dataset.edge),
          results: [...document.querySelectorAll('.walkPick strong')].map((e) => e.innerText),
        }));
        assert.equal(summary.fork, expectedFirst, `${g.id}/${c.id} 分歧`);
        assert.equal(summary.order.at(-1), expectedEnd);
        assert.deepEqual(
          summary.order,
          c.steps.map((s) => s.id),
        );
        assert.deepEqual(
          summary.rows.map((r) => r[0]),
          c.values,
        );
        assert.deepEqual(
          summary.rows.map((r) => r[1]),
          g.cases.find((s) => s.id === other).values,
        );
        assert.equal(summary.results[0], c.outcome);
        assert(c.values.join(' ').includes(field), field);
        if (c.id === 'strict') {
          assert(summary.order.every((id) => !/(open|bind|invoke|engine|pack|result)/.test(id)));
        }
        if (g.id === 'guard' && c.id === 'failed') {
          assert(summary.rows.some(([v]) => v === 'ready'));
        }
        for (const s of c.steps) {
          await page.locator(`.walkTrace [data-edge="${s.id}"]`).click();
          assert.equal(await selected.getAttribute('data-edge'), s.id);
          assert.equal(await proof.locator('.judgement').textContent(), s.fact);
          const href = await proof.locator('.walkOut a').first().getAttribute('href');
          assert(href.includes(`branch=${s.branch}&edge=${s.id}`));
          if (width === 390) {
            assert(
              await proof.evaluate(
                (e) =>
                  e.contains(document.activeElement) && e.getBoundingClientRect().top < innerHeight,
              ),
            );
          }
          await page.locator('[data-proof="source"]').click();
          assert(
            (await proof.locator('.proof summary').first().textContent()).includes(
              `${s.refs[0].path}:${s.refs[0].line}`,
            ),
          );
          await page.locator('[data-proof="test"]').click();
          assert.equal(await proof.locator('.proof').count(), s.checks.length);
          if (s.checks.length) {
            assert((await proof.innerText()).includes(s.scope));
          }
          await overflow(page);
          record.steps++;
        }
        if (width < 761) {
          await page.locator('.walkBack').click();
          assert(await selected.evaluate((e) => e === document.activeElement));
        }
        const test = c.steps.findLast((s) => s.checks.length);
        await page.locator(`[data-edge="${test.id}"]`).click();
        await checkJump(page, '.walkMaterial .proof a', 'pre.match', '.returnPath', c.id === 'passed');
        await checkJump(
          page,
          '.walkOut a:last-child',
          `.operation[data-operation="${c.op}"]`,
          '.walkReturn',
        );
        await page.locator('.walkDiff [data-go]').click();
        assert.equal(await selected.getAttribute('data-edge'), expectedFirst);
        const edge = c.steps.find((s) => s.id === expectedFirst);
        await checkJump(
          page,
          '.walkOut a:first-child',
          `.diagram[data-ready="1"][data-branch="${edge.branch}"][data-anchor="edge=${edge.id}"] .canvas .lit[data-e="${edge.id}"]`,
          '.walkReturn',
        );
        record.returns += 3;
        await swap.click();
        assert.equal(await active.inputValue(), other);
        assert.equal(await against.inputValue(), c.id);
        await swap.click();
        assert.equal(await active.inputValue(), c.id);
        record.swaps++;
        record.cases.push({
          group: g.id,
          id: c.id,
          other,
          first: expectedFirst,
          last: expectedEnd,
          field,
          op: c.op,
          evidence: test.id,
        });
      }
      // 所有不同方向的两两比较都要有首处分歧，不能退回页首或丢失右列。
      for (const a of g.cases) {
        for (const b of g.cases) {
          if (a !== b) {
            await pick(a.id, b.id);
            assert((await page.locator('.walkDiff b').count()) === 2);
            record.comparisonPairs++;
          }
        }
      }
    }
  }
  await button('theme');
  for (const g of db.walks) {
    await goto(`topic/${g.topic}`);
    await page.locator('.walkEntry').click();
    await page.waitForSelector(`[data-walk="${g.id}"]`);
  }
  await goto('topic/07');
  await page.locator('.walkEntry').click();
  await wait(page, 'job', 'rejected');
  await goto('journey/B?step=J-B-engine');
  await page.locator('.handoff .walkEntry').click();
  await wait(page, 'search', 'search');
  assert.equal(await selected.getAttribute('data-edge'), 'R-11-engine');
  await goto('flows/job/status/R-08-read?against=rescan&proof=test');
  await swap.focus();
  await page.keyboard.press('Enter');
  assert.equal(await active.inputValue(), 'rescan');
  await page.goBack();
  await wait(page, 'job', 'status');
  assert.equal(await selected.getAttribute('data-edge'), 'R-08-read');
  await goto('flows/search/error/R-11-engine?against=strict&proof=test');
  await page.reload();
  await wait(page, 'search', 'error');
  assert.equal(await selected.getAttribute('data-edge'), 'R-11-engine');
  assert.equal(await against.inputValue(), 'strict');
  assert.equal(await page.locator('.walk').getAttribute('data-proof-tab'), 'test');
  if (width > 760) {
    await selected.press('ArrowUp');
    assert.equal(await selected.getAttribute('data-edge'), 'R-11-invoke');
    await selected.press('ArrowDown');
    assert.equal(await selected.getAttribute('data-edge'), 'R-11-engine');
  }
  await checkJump(page, '.walkMaterial .proof a', 'pre.match', '.returnPath');
  // 在隔离浏览器拦截本次复制，避免改变用户系统剪贴板。验证实际传给复制接口的地址。
  const copied = page.waitForEvent('console', {
    predicate: (msg) => msg.text().startsWith('walk-copy '),
  });
  await page.evaluate(() =>
    Object.defineProperty(navigator.clipboard, 'writeText', {
      configurable: true,
      value: async (s) => console.log(`walk-copy ${s}`),
    }),
  );
  await button('copy');
  assert.equal((await copied).text(), `walk-copy ${page.url()}`);
  await page.evaluate(() => delete navigator.clipboard.writeText);
  record.copy = true;
  for (const [term, expected] of [
    ['INTERNAL_ERROR', 'search/error'],
    ['guard.verdict', 'guard/failed'],
    ['R-11-offline', 'search/strict'],
    ['仅创建提案', 'evolve/proposal'],
    ['为什么还要重试', 'dimension/failed'],
  ]) {
    await button('search');
    await page.locator('dialog input').fill(term);
    await page.locator(`dialog .results a[href^="#/flows/${expected}/"]`).first().click();
    await wait(page, ...expected.split('/'));
    record.search.push(term);
  }
  for (const pos of [0, 1, 2, 3]) {
    await page.locator(`[data-position="${pos}"]`).click();
    assert.equal(await page.locator(`[data-position="${pos}"]`).getAttribute('aria-pressed'), 'true');
  }
  await goto('flows/search/strict/R-11-project?against=search&proof=test');
  await proof.scrollIntoViewIfNeeded();
  if (width === 390 || width === 1280) {
    await screen('walk-assertion');
  }
  await page.locator('.walkCompare').click();
  await overflow(page);
  if (width === 390 || width === 1280) {
    await screen('walk-compare');
  }
  console.log(
    key,
    record.cases.length,
    'walks',
    record.steps,
    'steps',
    record.comparisonPairs,
    'pairs',
  );
  return record;
}
