import { expect, test, type Locator, type Page } from './base';
import { readFileSync } from 'node:fs';
import { setUp } from './folder';

// A click on a comment's highlighted words goes to its card (RV-29): the cards on those words are lit, the panel
// shows the one gone to, and only that one flashes; a click again goes to the next.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const COMMENTS = 'Episode 03/.studio/comments';
const id = (n: number) => example.match(new RegExp(`## ${n} <!-- id: (\\w+) -->`))![1];
const note = (o: Record<string, string>): [string, string] => [`${COMMENTS}/${o.when.replace(/[-:]/g, '')}_${o.id}.json`, JSON.stringify({ v: 1, ...o })];
// Ana and Leo on the same words of row 1's On screen; Ben on row 3's Dialogue.
const FILES = Object.fromEntries([
  note({ id: 'ana00001', kind: 'comment', who: 'Ana', when: '2026-11-10T09:00:00Z', row: id(1), field: 'on_screen', quote: 'sunlit leaf', text: 'Could we shoot a real leaf?' }),
  note({ id: 'leo00001', kind: 'comment', who: 'Leo', when: '2026-11-10T09:01:00Z', row: id(1), field: 'on_screen', quote: 'sunlit leaf', text: 'Or a stock clip.' }),
  note({ id: 'ben00001', kind: 'comment', who: 'Ben', when: '2026-11-10T09:02:00Z', row: id(3), field: 'dialogue', quote: 'catch', text: 'Simpler word?' }),
]);
const draft = example.replace('status: in review', 'status: draft');
const BLUE = 'rgb(42, 91, 215)';

const lit = (card: Locator) => card.evaluate((el) => getComputedStyle(el).borderColor);
const flashing = (card: Locator) => card.evaluate((el) => el.getAnimations().length > 0);

// The middle of a quote's words in a cell, as drawn. Tried again until they are: under load the cell can still be
// (re)drawing, empty for a moment, when the highlights are already in (seen in CI).
async function middle(cell: Locator, quote: string) {
  let at: { x: number; y: number } | null = null;
  await expect.poll(async () => (at = await cell.evaluate((el, quote) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const i = node.textContent!.indexOf(quote);
      if (i < 0) continue;
      const range = document.createRange();
      range.setStart(node, i + 2);
      range.setEnd(node, i + 3);
      const r = range.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    return null;
  }, quote)), { message: `no "${quote}" drawn` }).not.toBeNull();
  return at!;
}

async function clickWords(page: Page, cell: Locator, quote: string) {
  const { x, y } = await middle(cell, quote);
  await page.mouse.click(x, y);
}

test('in Review a click on highlighted words lights their cards, shows the one gone to and flashes only it', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example, ...FILES });
  await page.getByRole('button', { name: /^Review/ }).click();
  const cell = page.getByLabel('On screen, row 1');
  await expect.poll(() => page.evaluate(() => CSS.highlights.get('comment')?.size ?? 0)).toBe(3);
  const ana = page.getByRole('article', { name: 'Comment by Ana' });
  const leo = page.getByRole('article', { name: 'Comment by Leo' });
  const ben = page.getByRole('article', { name: 'Comment by Ben' });

  // A hand over the words, and a word on what a click does; none elsewhere in the cell.
  const { x, y } = await middle(cell, 'sunlit leaf');
  await page.mouse.move(x, y);
  await expect(cell).toHaveCSS('cursor', 'pointer');
  await expect(cell).toHaveAttribute('title', 'Go to the comment');
  const box = (await cell.boundingBox())!;
  await page.mouse.move(box.x + box.width - 2, box.y + box.height - 2);
  await expect(cell).not.toHaveCSS('cursor', 'pointer');

  await clickWords(page, cell, 'sunlit leaf');
  await expect.poll(() => lit(ana)).toBe(BLUE);
  await expect.poll(() => lit(leo)).toBe(BLUE);
  expect(await lit(ben)).not.toBe(BLUE);
  const first = (await flashing(ana)) ? ana : leo;
  const second = first === ana ? leo : ana;
  expect(await flashing(second)).toBe(false);
  await expect(first).toBeInViewport();

  // Again: the other card is gone to and flashes; both stay lit.
  await expect.poll(() => flashing(first)).toBe(false);
  await clickWords(page, cell, 'sunlit leaf');
  await expect.poll(() => flashing(second)).toBe(true);
  expect(await flashing(first)).toBe(false);
  expect(await lit(first)).toBe(BLUE);

  // Picking a card itself lets go of the others.
  await ben.click();
  await expect.poll(() => lit(ana)).not.toBe(BLUE);
  await expect.poll(() => lit(leo)).not.toBe(BLUE);
});

test('in Review selecting highlighted words is a selection, not a jump', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example, ...FILES });
  await page.getByRole('button', { name: /^Review/ }).click();
  const cell = page.getByLabel('Dialogue, row 3');
  await expect.poll(() => page.evaluate(() => CSS.highlights.get('comment')?.size ?? 0)).toBe(3);
  const { x, y } = await middle(cell, 'catch');
  await page.mouse.move(x - 30, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y, { steps: 5 });
  await page.mouse.up();
  await expect(page.getByRole('button', { name: 'Comment on the selected words' })).toBeVisible();
  expect(await lit(page.getByRole('article', { name: 'Comment by Ben' }))).not.toBe(BLUE);
});

test('in Write a click on a quote shared by two comments lights both and goes round them', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: draft, ...FILES });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  const box = page.getByLabel('On screen, row 1');
  const shown = page.locator(`[data-row="${id(1)}"] .screen .shown`);
  await expect.poll(() => page.evaluate(() => CSS.highlights.get('comment')?.size ?? 0)).toBe(3);

  // A hand over the marked words while the box isn't being typed in.
  const { x, y } = await middle(shown, 'sunlit leaf');
  await page.mouse.move(x, y);
  await expect(box).toHaveCSS('cursor', 'pointer');

  await page.mouse.click(x, y);
  const panel = page.getByRole('complementary', { name: 'Comments' });
  const ana = panel.getByRole('article', { name: 'Comment by Ana' });
  const leo = panel.getByRole('article', { name: 'Comment by Leo' });
  await expect.poll(() => lit(ana)).toBe(BLUE);
  await expect.poll(() => lit(leo)).toBe(BLUE);
  const first = (await flashing(ana)) ? ana : leo;
  const second = first === ana ? leo : ana;
  expect(await flashing(second)).toBe(false);

  // The panel opened, so the words moved, and the box has the cursor: a click on them again goes to the other card.
  await expect.poll(() => flashing(first)).toBe(false);
  await box.evaluate((el: HTMLTextAreaElement) => {
    const at = el.value.indexOf('sunlit') + 2;
    el.setSelectionRange(at, at);
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await expect.poll(() => flashing(second)).toBe(true);
  expect(await lit(first)).toBe(BLUE);
});
