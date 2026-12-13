import { expect, test } from './base';
import { still } from './folder';
import { open } from './long';

// Switching tabs is smooth (TS-1, lib/aside.md): Write stays alive while another tab is shown, so coming back draws
// no row again and lands exactly where you were, and nothing of Write is in the page meanwhile.

test('Write is kept while another tab is shown, and comes back as it was', async ({ page }) => {
  await open(page);
  // Somewhere in the middle, with a row marked so a redrawn one would show.
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight / 2));
  await still(page); // the rows there are drawn and measured
  const marked = await page.evaluate(() => {
    const rows = [...document.querySelectorAll<HTMLElement>('[data-row]:not(.far-row)')];
    const row = rows.find((r) => r.getBoundingClientRect().top > 100)!;
    (row as unknown as { kept: boolean }).kept = true;
    return row.dataset.row!;
  });
  // Where the row sits in the window, not the scroll position: a row above can still settle its height after this
  // (12 px seen on CI, PR 715), and Write rightly keeps the row in place rather than the number; tops are fractions
  // of a pixel, so within one.
  const topOf = () => page.locator(`[data-row="${marked}"]`).evaluate((el) => el.getBoundingClientRect().top);
  const top = await topOf();
  for (const tab of [/^Review/, 'History', 'Assets']) {
    await page.getByRole('button', { name: tab, exact: typeof tab === 'string' }).click();
    // Write's rows are out of the page: no second "Dialogue, row 1", no keys acting on Write.
    await expect(page.locator('textarea[aria-label="Dialogue, row 1"]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Write', exact: true }).click();
    await expect(page.locator(`[data-row="${marked}"]`)).toBeVisible();
    expect(await page.locator(`[data-row="${marked}"]`).evaluate((el) => (el as unknown as { kept?: boolean }).kept)).toBe(true);
    await expect.poll(async () => Math.abs((await topOf()) - top)).toBeLessThanOrEqual(1);
  }
});

test('Ctrl+Z on another tab leaves the script alone', async ({ page }) => {
  await open(page);
  const field = page.getByLabel('Dialogue, row 1', { exact: true });
  await field.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Typed.');
  await page.getByRole('button', { name: 'Assets' }).click();
  await page.keyboard.press('Control+z');
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(field).toHaveValue(/ Typed\./);
});
