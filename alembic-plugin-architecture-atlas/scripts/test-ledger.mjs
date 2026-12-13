import assert from 'node:assert/strict';
// 检查用户实际看到的 DOM，单看模板通过编译不足以验证卡片被执行。
export async function verifyLedger(page, db) {
  const section = page.locator('#ledger-journeys');
  await section.waitFor();
  assert(!/journeyCards\s*\(|\$\{/.test(await page.locator('article').innerText()), '台账泄露模板代码');
  const links = section.locator('a');
  assert.equal(await links.count(), db.journeys.length);
  const seen = [];
  for (const j of db.journeys) {
    const href = `#/journey/${j.id}`;
    const card = section.locator(`a[href="${href}"]`);
    await card.scrollIntoViewIfNeeded();
    assert((await card.innerText()).includes(j.title));
    await card.click();
    await page.waitForSelector('.sequence[data-ready="1"]');
    assert.equal(await page.locator('article h1').innerText(), j.title);
    await page.goBack();
    await section.waitFor();
    await page.waitForFunction(
      (hash) =>
        location.hash === '#/ledger' &&
        document.querySelector(hash).getBoundingClientRect().top < innerHeight,
      '#ledger-journeys',
    );
    seen.push(j.id);
  }
  return seen;
}
