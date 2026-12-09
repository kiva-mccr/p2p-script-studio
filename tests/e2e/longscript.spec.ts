import { expect, test, type Page } from './base';
import { readFile, setUp } from './folder';

// A long script (CR-4): rows far from the screen are skipped when the page is drawn (content-visibility) and only
// guess their height until they are near it. Nothing may move because of it: a tab's place, jumps, typing, Find and a
// window opened from a far row all work as on a short script.
const SCRIPT = 'Long/script.md';
const ROWS = 240;
const words = (n: number) => Array.from({ length: n }, (_, k) => ['leaf', 'light', 'sugar', 'water', 'cell'][(n + k) % 5]).join(' ');
const text = `---\ntitle: A Long One\nstatus: draft\nauthors: [Sam]\n---\n\n# Part one\n\n${Array.from({ length: ROWS }, (_, i) => {
  const n = i + 1;
  // Rows of very different heights, so a guessed height is wrong for most of them.
  const dialogue = n === 200 ? 'The needle row says chlorophyll here.' : `Row ${n} says ${words(4 + ((n * 37) % 90))}.`;
  return `## ${n} <!-- id: r${String(n).padStart(4, '0')} -->\nDialogue:\n${dialogue}\n\nOn screen:\n${n % 3 ? '' : `Caption ${n}.`}\n\nFiles:\n${n % 7 ? '' : `- a sketch of row ${n} to find`}`;
}).join('\n\n')}\n`;

async function open(page: Page) {
  await page.setViewportSize({ width: 1280, height: 700 });
  await setUp(page, '#/Long', { [SCRIPT]: text });
  await expect(page.getByLabel(`Dialogue, row ${ROWS}`, { exact: true })).toBeAttached();
}
const top = (page: Page, n: number) => page.getByLabel(`Dialogue, row ${n}`, { exact: true }).evaluate((el) => Math.round(el.getBoundingClientRect().top));
// Waits for the page's glide to a row to end: in view is reached before the scroll stops.
async function still(page: Page, n: number) {
  let last = NaN;
  await expect.poll(async () => last === (last = await top(page, n)), { intervals: [300], message: `row ${n} still` }).toBe(true);
}

test('far rows are skipped when drawing, and a row in use is always drawn whole', async ({ page }) => {
  await open(page);
  const visibility = (n: number) => page.locator(`[data-row="r${String(n).padStart(4, '0')}"]`).evaluate((el) => getComputedStyle(el).contentVisibility);
  expect(await visibility(200)).toBe('auto');
  // A window opened from a far row covers the screen, not the row (paint containment would hold it inside the row).
  const row = page.locator('[data-row="r0231"]');
  await row.scrollIntoViewIfNeeded();
  await row.getByRole('button', { name: '+ Add' }).click();
  await row.getByRole('button', { name: 'Reuse a file…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Reuse a file' });
  await expect(dialog).toBeVisible();
  await page.mouse.move(5, 5); // off the row: still drawn whole while its window is open
  expect(await visibility(231)).toBe('visible');
  const box = (await dialog.boundingBox())!;
  expect(box.width).toBeGreaterThan(300);
  await expect(dialog).toBeInViewport({ ratio: 0.9 });
});

test('a tab keeps the row you were reading in a long script, through rows that only guess their height', async ({ page }) => {
  await open(page);
  await page.mouse.move(640, 400);
  for (let i = 0; i < 40; i++) await page.mouse.wheel(0, 900);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(20000);
  await page.waitForTimeout(300);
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
