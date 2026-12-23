import { expect, test, type Page } from './base';
import { still } from './folder';
import { ROWS, open } from './long';

// Review on a long script (AR-1): it draws only the rows near the screen with Write's own row window
// (lib/rowwindow.md) and keeps its quote marks per cell with Write's own helper (lib/quotemarks.md). Nothing may
// change because of it: a card still goes to its row, the quotes of a row drawn late are marked, Play is followed
// and a tab keeps its place.

const note = (id: string, row: number, quote: string, extra = {}) => ({ [`Long/.studio/comments/20261109T1000${String(row).padStart(2, '0').slice(-2)}Z_${id}.json`]: JSON.stringify(
  { v: 1, id, kind: 'comment', who: 'Ana', when: '2026-11-09T10:00:00Z', row: `r${String(row).padStart(4, '0')}`, field: 'dialogue', quote, text: `About ${quote}`, ...extra }) });
const NOTES = { ...note('ana00002', 2, 'Row 2 says'), ...note('ana00200', 200, 'chlorophyll'), ...note('ana00230', 230, 'Row 230 says', { kind: 'suggestion', to: 'Row 230 tells' }) };
// The words marked (CSS highlights), read through a Range: the marks themselves are StaticRanges.
const marked = (page: Page, name: string) => page.evaluate((name) => [...(CSS.highlights.get(name) ?? [])].map((r) => {
  const range = document.createRange();
  range.setStart(r.startContainer, r.startOffset);
  range.setEnd(r.endContainer, r.endOffset);
  return r.startContainer.isConnected ? range.toString() : '';
}), name);
const cellOf = (page: Page, n: number) => page.getByLabel(`Dialogue, row ${n}`, { exact: true });
async function review(page: Page) {
  await open(page, NOTES);
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.locator('p.cell[aria-label="Dialogue, row 1"]')).toBeVisible(); // Review's cell: Write's box has the same label
}

test('Review draws only the rows near the screen; a far row\'s card goes to it and its quote is marked', async ({ page }) => {
  await review(page);
  await expect(page.locator('.far-row[data-row="r0200"]')).toHaveCount(1);
  await expect(cellOf(page, 200)).toHaveCount(0);
  await expect.poll(() => marked(page, 'comment')).toEqual(['Row 2 says']); // only the rows drawn
  // The card of a far row: its row is drawn and brought, its quote marked as the one being read.
  await page.getByRole('article', { name: 'Comment by Ana' }).getByText('About chlorophyll').click();
  await expect(cellOf(page, 200)).toBeInViewport();
  await expect.poll(() => marked(page, 'comment-on')).toEqual(['chlorophyll']);
  // Scrolled to, a far row's suggestion is marked too; a click on its words goes to its card.
  // A person's own scroll starts with the wheel, which ends the card's bring (lib/reveal.ts watches up to ~3 s while
  // rows near are drawn); a bare scrollIntoView doesn't, and was pulled back to row 200 on a slow runner.
  await page.mouse.wheel(0, 1);
  await page.locator('[data-play="r0230"]').scrollIntoViewIfNeeded();
  await expect(cellOf(page, 230)).toBeVisible();
  await expect.poll(() => marked(page, 'suggestion')).toEqual(['Row 230 says']);
  const box = (await cellOf(page, 230).boundingBox())!;
  await page.mouse.click(box.x + 30, box.y + 10);
  await expect(page.getByRole('article', { name: 'Suggestion by Ana' })).toHaveClass(/active/);
  // The next comment (the shortcut) goes round to the first row's, far away by now.
  await expect(page.locator('.far-row[data-row="r0002"]')).toHaveCount(1, { timeout: 10000 });
  await page.keyboard.press('Alt+n');
  await expect(cellOf(page, 2)).toBeInViewport();
});

test('a key in the comment box and a card picked find no quote again', async ({ page }) => {
  await review(page);
  await expect.poll(() => marked(page, 'comment')).toEqual(['Row 2 says']);
  // The marks now are the marks kept from the last look; if not, what changed under them (the cell, its text's first
  // node, its words, or the row being a box) is said.
  type Win = { kept: { marks: AbstractRange[]; cell: Element | null; first: Node | null; text: string } };
  const kept = () => page.evaluate(() => {
    const w = window as unknown as Win;
    const cell = document.querySelector('[data-row="r0002"][data-field="dialogue"]');
    const now = { marks: [...(CSS.highlights.get('comment') ?? []), ...(CSS.highlights.get('comment-on') ?? [])], cell, first: cell?.firstChild ?? null, text: cell?.textContent ?? '' };
    const was = w.kept;
    w.kept = now;
    if (!was || was.marks.every((r) => now.marks.includes(r))) return now.marks.length;
    return `marks ${was.marks.length} to ${now.marks.length}; cell ${was.cell === cell ? 'same' : cell ? 'drawn again' : 'gone'}; first node ${was.first === now.first ? 'same' : 'new'}; `
      + `words ${was.text === now.text ? 'same' : 'changed'}; box ${!!document.querySelector('.far-row[data-row="r0002"]')}; scrollY ${scrollY}`;
  });
  expect(await kept()).toBe(1);
  await page.getByRole('button', { name: 'Comment on row 3', exact: true }).click();
  await page.getByRole('textbox', { name: 'Comment', exact: true }).pressSequentially('Some words typed.', { delay: 20 });
  await page.waitForTimeout(600); // a window: typing keeps the marks
  expect(await kept()).toBe(1);
  await page.getByRole('article', { name: 'Comment by Ana' }).getByText('About Row 2 says').click();
  await expect.poll(() => marked(page, 'comment-on')).toEqual(['Row 2 says']);
  expect(await kept()).toBe(1); // the same mark, in the brighter highlight
});

test('Review keeps the row you were reading through a switch to Write and back, and Play is followed to a far row', async ({ page }) => {
  await review(page);
  await page.mouse.move(400, 400);
  for (let i = 0; i < 40; i++) await page.mouse.wheel(0, 900);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(10000);
  await still(page); // the wheel's scroll and the rows it drew are done
  const n = await page.evaluate(() => Number(document.elementFromPoint(400, innerHeight * 0.45)!.closest('[data-play]')!.querySelector('[aria-label^="Dialogue, row"]')!.getAttribute('aria-label')!.match(/\d+/)![0]));
  const top = () => cellOf(page, n).evaluate((el) => Math.round(el.getBoundingClientRect().top));
  const before = await top();
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Write', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.locator(`p.cell[aria-label="Dialogue, row ${n}"]`)).toBeInViewport();
  await expect.poll(async () => Math.abs((await top()) - before), { message: `row ${n} back where it was` }).toBeLessThan(4);
  // Play from the top: row 1 is a box by now, and the page goes to it.
  await expect(page.locator('.far-row[data-row="r0001"]')).toHaveCount(1, { timeout: 10000 });
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(cellOf(page, 1)).toBeInViewport();
  await expect(page.locator('[data-play="r0001"]')).toHaveClass(/here/);
  await page.keyboard.press('Escape');
});

test('in Write too, the quote of a row drawn late is marked', async ({ page }) => {
  await open(page, NOTES);
  await expect.poll(() => marked(page, 'comment')).toEqual(['Row 2 says']);
  await page.locator('[data-row="r0200"]').scrollIntoViewIfNeeded();
  await expect(page.getByLabel('Dialogue, row 200', { exact: true })).toBeVisible();
  await expect.poll(() => marked(page, 'comment'), { timeout: 3000 }).toContain('chlorophyll');
  expect(ROWS).toBeGreaterThan(200);
});
