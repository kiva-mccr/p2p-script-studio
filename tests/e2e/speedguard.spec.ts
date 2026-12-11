import { expect, test } from './base';
import { still } from './folder';
import { open } from './long';

// The speed guard (CR-9, the user's ask from the industry review): numbers the rebuild won, held to a ceiling so a
// later change can't quietly lose them. On the 240-row script: row results made again per key press (CR-3: one
// row's, not every row's; lib/rowmemo.ts) and elements in the page (CR-10: only rows near the screen;
// lib/rowwindow.md). Counts, not times, so a busy test machine can't make it flaky.
type Win = { sensors: { rowsMade: () => number } };
const made = (page: import('@playwright/test').Page) => page.evaluate(() => (window as unknown as Win).sensors.rowsMade());
// Today (2026-12-09): 2,262 elements, 4,884 with the timeline open; 64,600 before the rebuild.
const elements = (page: import('@playwright/test').Page) => page.evaluate(() => document.querySelectorAll('*').length);

for (const timeline of [false, true]) {
  test(`a key press works out one row again, and the page stays small${timeline ? ', timeline open' : ''}`, async ({ page }) => {
    if (timeline) await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
    await open(page);
    expect(await elements(page)).toBeLessThan(timeline ? 10000 : 5000);
    const box = page.getByLabel('Dialogue, row 3', { exact: true });
    await box.click();
    await page.keyboard.press('End');
    await still(page); // the rows near are drawn
    const before = await made(page);
    const keys = 20;
    await page.keyboard.type('x'.repeat(keys), { delay: 30 });
    await page.waitForTimeout(500); // a window: the last keys' results are made (the count only grows)
    const perKey = ((await made(page)) - before) / keys;
    // One row's results (its length, words, citations, timeline part, its row as shown) were 6 a key when this was
    // written (2026-12-09); every row's would be over a thousand. Ceilings are about twice today's.
    expect(perKey, `row results made per key: ${perKey}`).toBeLessThanOrEqual(12);
    expect(await elements(page)).toBeLessThan(timeline ? 10000 : 5000);
  });
}

// Review (AR-1): it draws only the rows near the screen too, with Write's row window. Today (2026-12-09): about
// 1,300 elements on this script; every row drawn was over 5,000.
test('Review stays small on a long script', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.locator('p.cell[aria-label="Dialogue, row 1"]')).toBeVisible(); // Review's cell, not Write's box
  await still(page); // the rows near are drawn
  const count = await elements(page);
  expect(count, `elements in Review: ${count}`).toBeLessThan(3000);
});
