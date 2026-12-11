import { expect, test, type Page } from './base';
import { lines } from './livebox';
import { open } from './long';

// A long list of comment cards (AR-1b): Review's list and Write's Comments tab draw only the cards near the list's
// view, with the rows' own window (lib/nearwindow.md, lib/cardwindow.md); the rest are empty boxes in their slots.
// Nothing may change because of it: the count, a jump to a far card, and a reply being typed in a card scrolled away.

const CARDS = 60; // one on each of the first 60 rows; a list over 40 is windowed
const id = (n: number) => `ana${String(n).padStart(5, '0')}`;
const NOTES = Object.fromEntries(Array.from({ length: CARDS }, (_, i) => {
  const n = i + 1;
  const note = { v: 1, id: id(n), kind: 'comment', who: 'Ana', when: `2026-11-09T10:${String(n).padStart(2, '0')}:00Z`, row: `r${String(n).padStart(4, '0')}`, field: 'dialogue', quote: `Row ${n} says`, text: `About row ${n}. ${'More words. '.repeat(n % 5)}` };
  return [`Long/.studio/comments/20261109T10${String(n).padStart(2, '0')}00Z_${id(n)}.json`, JSON.stringify(note)];
}));
const slot = (page: Page, n: number) => page.locator(`[data-card="${id(n)}"]`);
const card = (page: Page, n: number) => slot(page, n).getByRole('article');

async function review(page: Page) {
  await open(page, NOTES);
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.locator('p.cell[aria-label="Dialogue, row 1"]')).toBeVisible();
  await expect(page.getByRole('heading', { name: `Open · ${CARDS}` })).toBeVisible();
}

test('Review draws only the cards near the list\'s view; scrolled to, a far card is drawn and the first becomes a box', async ({ page }) => {
  await review(page);
  const list = page.getByRole('complementary', { name: 'Comments' });
  await expect(list.locator('[data-card]')).toHaveCount(CARDS); // every slot is there, so the list is as long
  await expect(card(page, 1)).toBeVisible();
  await expect(card(page, CARDS)).toHaveCount(0);
  expect(await list.getByRole('article').count()).toBeLessThan(CARDS / 2);
  await slot(page, CARDS).scrollIntoViewIfNeeded();
  await expect(card(page, CARDS)).toBeVisible();
  await expect(card(page, CARDS)).toContainText(`About row ${CARDS}.`);
  await expect(card(page, 1)).toHaveCount(0, { timeout: 10000 });
  expect(await slot(page, 1).evaluate((el) => (el as HTMLElement).offsetHeight)).toBeGreaterThan(60); // its box keeps its height
});

test('a reply being typed stays in its card while the list is scrolled far away and back', async ({ page }) => {
  await review(page);
  await card(page, 2).getByRole('button', { name: 'Reply' }).click();
  await card(page, 2).getByRole('textbox', { name: 'Reply' }).fill('Half a reply');
  await page.getByRole('heading', { name: `Open · ${CARDS}` }).click(); // the cursor leaves the box
  await slot(page, CARDS).scrollIntoViewIfNeeded();
  await expect(card(page, CARDS)).toBeVisible();
  await expect(card(page, 1)).toHaveCount(0, { timeout: 10000 }); // its neighbour is a box by now
  await expect.poll(() => lines(card(page, 2).getByRole('textbox', { name: 'Reply' }))).toBe('Half a reply');
});

test('a click on a far card\'s words in the script, and the next-comment key, draw the card and bring it', async ({ page }) => {
  await review(page);
  await expect(card(page, 50)).toHaveCount(0);
  await page.locator('[data-play="r0050"]').scrollIntoViewIfNeeded();
  const cell = page.locator('p.cell[aria-label="Dialogue, row 50"]');
  await expect(cell).toBeVisible();
  // Its words are marked once the row is drawn (CSS highlights, read through a Range).
  await expect.poll(() => page.evaluate(() => [...(CSS.highlights.get('comment') ?? [])].map((r) => {
    const range = document.createRange();
    range.setStart(r.startContainer, r.startOffset);
    range.setEnd(r.endContainer, r.endOffset);
    return range.toString();
  }))).toContain('Row 50 says');
  const box = (await cell.boundingBox())!;
  await page.mouse.click(box.x + 30, box.y + 10);
  await expect(card(page, 50)).toHaveClass(/active/);
  await expect(card(page, 50)).toBeInViewport();
  // The next-comment key goes on to the one after.
  await page.keyboard.press('Alt+n');
  await expect(card(page, 51)).toHaveClass(/active/);
  await expect(card(page, 51)).toBeInViewport();
});

test('Write\'s Comments tab draws only the cards near too, and a far row\'s bubble brings its card', async ({ page }) => {
  await open(page, NOTES);
  await page.getByRole('button', { name: `Open comments, ${CARDS} open` }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  await expect(panel.locator('[data-card]')).toHaveCount(CARDS);
  await expect(card(page, 1)).toBeVisible();
  await expect(card(page, CARDS)).toHaveCount(0);
  await page.locator('[data-row="r0055"]').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: '1 open comment on row 55' }).click();
  await expect(card(page, 55)).toHaveClass(/active/);
  await expect(card(page, 55)).toBeInViewport();
});
