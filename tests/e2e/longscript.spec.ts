import { expect, test, type Page } from './base';
import { readFile, still as pageStill } from './folder';
import { ROWS, SCRIPT, open } from './long';

// A long script (CR-4, CR-10): rows far from the screen are empty boxes (lib/rowwindow.md) that only guess their
// height until they have been drawn. Nothing may move because of it: a tab's place, jumps, typing, Find and a
// window opened from a far row all work as on a short script.

const top = (page: Page, n: number) => page.getByLabel(`Dialogue, row ${n}`, { exact: true }).evaluate((el) => Math.round(el.getBoundingClientRect().top));
// Waits for the page's glide to a row to end: in view is reached before the scroll stops.
async function still(page: Page, n: number) {
  let last = NaN;
  await expect.poll(async () => last === (last = await top(page, n)), { intervals: [300], message: `row ${n} still` }).toBe(true);
}

test('only rows near the screen are in the page, and a row in use stays drawn', async ({ page }) => {
  await open(page);
  // Far rows are empty boxes: no fields, a fraction of the elements.
  await expect(page.locator('.far-row[data-row="r0200"]')).toHaveCount(1);
  await expect(page.getByLabel('Dialogue, row 200', { exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.querySelectorAll('*').length)).toBeLessThan(15000);
  // Scrolling to a box draws its row; a window opened from it stays whole and drawn while the page moves.
  const row = page.locator('[data-row="r0231"]');
  await row.scrollIntoViewIfNeeded();
  await expect(row.getByRole('button', { name: /^Add to row \d+'s files$/ })).toBeVisible();
  await row.getByRole('button', { name: /^Add to row \d+'s files$/ }).click();
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Reuse a file' });
  await expect(dialog).toBeVisible();
  const box = (await dialog.boundingBox())!;
  expect(box.width).toBeGreaterThan(300);
  await expect(dialog).toBeInViewport({ ratio: 0.9 });
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(300); // a window: the row stays drawn
  await expect(dialog).toBeAttached();
  // Typing keeps a row drawn while the page is scrolled away from it.
  await page.keyboard.press('Escape');
  await page.getByLabel('Dialogue, row 1', { exact: true }).click();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(300); // a window: the row stays drawn
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeFocused();
});

test('a tab keeps the row you were reading in a long script, through rows that only guess their height', async ({ page }) => {
  await open(page);
  await page.mouse.move(640, 400);
  for (let i = 0; i < 40; i++) await page.mouse.wheel(0, 900);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(20000);
  await pageStill(page); // the wheel's scroll and the rows it drew are done
  // The row in the middle of the window, and where its top is.
  const n = await page.evaluate(() => Number(document.elementFromPoint(innerWidth / 2, innerHeight * 0.45)!.closest<HTMLElement>('[data-row]')!.querySelector('[aria-label^="Dialogue, row"]')!.getAttribute('aria-label')!.match(/\d+/)![0]));
  const before = await top(page, n);
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('button', { name: /^Review/ })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(page.getByLabel(`Dialogue, row ${n}`, { exact: true })).toBeInViewport();
  await expect.poll(() => top(page, n), { message: `row ${n} back where it was` }).toBeGreaterThan(before - 4);
  expect(Math.abs((await top(page, n)) - before)).toBeLessThan(4);
  await page.waitForTimeout(600); // held through Write settling
  expect(Math.abs((await top(page, n)) - before)).toBeLessThan(4);
});

test('Find reaches a far row, typing there is saved, and the row stays where it is while typed in', async ({ page }) => {
  await open(page);
  await page.getByLabel('Dialogue, row 1', { exact: true }).click();
  await page.keyboard.press('Control+f');
  await page.getByLabel('Find', { exact: true }).fill('chlorophyll');
  await expect(page.getByRole('search').getByRole('status')).toHaveText('1 of 1');
  const box = page.getByLabel('Dialogue, row 200', { exact: true });
  await expect(box).toBeInViewport();
  await still(page, 200);
  await page.keyboard.press('Escape');
  await box.click();
  await page.keyboard.press('End');
  const at = await top(page, 200);
  await page.keyboard.type(' Typed far down.', { delay: 20 });
  const where = await box.evaluate((el) => { const r = el.getBoundingClientRect(); return `top ${r.top} bottom ${r.bottom} window ${innerHeight}`; });
  expect(Math.abs((await top(page, 200)) - at), `${at} -> ${where}`).toBeLessThan(2);
  await expect.poll(() => readFile(page, SCRIPT)).toContain('The needle row says chlorophyll here. Typed far down.');
  // From the top, Find's jump to the last row lands on it.
  await page.evaluate(() => scrollTo(0, 0));
  await page.keyboard.press('Control+f');
  await page.getByLabel('Find', { exact: true }).fill(`Row ${ROWS} says`);
  await expect(page.getByRole('search').getByRole('status')).toHaveText('1 of 1');
  await expect(page.getByLabel(`Dialogue, row ${ROWS}`, { exact: true })).toBeInViewport();
});

test('Find marks only the rows drawn, and a far row gets its marks once it is drawn (AR-10b)', async ({ page }) => {
  await open(page);
  await page.getByLabel('Dialogue, row 1', { exact: true }).click();
  await page.keyboard.press('Control+f');
  await page.getByLabel('Find', { exact: true }).fill('to find');
  // Every seventh row's Files line says "a sketch of row n to find": 34 matches, most in rows far down.
  await expect(page.getByRole('search').getByRole('status')).toHaveText('1 of 34');
  const marked = () => page.evaluate(() => [...(CSS.highlights.get('find') ?? [])].map((r) => r.startContainer.parentElement?.closest('[data-row]')?.getAttribute('data-row')));
  await expect.poll(async () => (await marked()).length).toBeGreaterThan(0);
  expect((await marked()).length).toBeLessThan(33);
  expect(await marked()).not.toContain('r0210');
  // A turn of the wheel first, as you would: the jump to the first match keeps it in view for about a second
  // (lib/reveal.ts) and pulled a scroll of the test's own back there on a busy computer.
  await page.mouse.wheel(0, 100);
  await page.getByLabel('Dialogue, row 210', { exact: true }).or(page.locator('[data-row="r0210"]')).first().scrollIntoViewIfNeeded();
  await expect.poll(marked).toContain('r0210');
});

test('Ctrl+Z far from the change, and a jump from Assets, draw the far row and land on it', async ({ page }) => {
  await open(page);
  await page.keyboard.press('Control+f');
  await page.getByLabel('Find', { exact: true }).fill('chlorophyll');
  const box = page.getByLabel('Dialogue, row 200', { exact: true });
  await expect(box).toBeInViewport();
  await page.keyboard.press('Escape');
  await box.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Undo me.', { delay: 20 });
  await page.waitForTimeout(1200); // past the second that joins typing into one step
  await page.locator('.head.grid').click(); // out of the box (it keeps its row drawn); Ctrl+Z is still Write's
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('.far-row[data-row="r0200"]')).toHaveCount(1); // scrolled far: a box again
  await page.keyboard.press('Control+z');
  await expect(box).toBeInViewport();
  await expect(box).toHaveValue('The needle row says chlorophyll here.');
  // Assets' "Row 238" (its sketch to find) lands on that row, with the cursor in it.
  await page.evaluate(() => scrollTo(0, 0));
  await page.getByRole('button', { name: 'Assets', exact: true }).click();
  await page.getByRole('button', { name: 'Row 238', exact: true }).first().click();
  const last = page.getByLabel('Dialogue, row 238', { exact: true });
  await expect(last).toBeFocused();
  await expect(last).toBeInViewport();
});

test('a fast fling leaves far rows as boxes, then the rows on screen are drawn once it slows', async ({ page }) => {
  await open(page);
  const drawn = await page.evaluate(async () => {
    let most = 0;
    for (let i = 0; i < 60; i++) {
      scrollBy(0, 300); // about 18,000 px a second: a fling
      await new Promise((r) => setTimeout(r, 16));
      most = Math.max(most, document.querySelectorAll('[data-row]:not(.far-row)').length);
    }
    return most;
  });
  expect(drawn).toBeLessThan(60); // the first rows (40) and few more: nothing new drawn while flying past
  // Stopped: what is on screen is drawn, ahead first.
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.far-row')].filter((b) => { const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }).length)).toBe(0);
});
