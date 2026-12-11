import { expect, test, type Locator, type Page } from './base';
import { readFileSync } from 'node:fs';
import { keptCount, readFile, setUp } from './folder';
import { lines } from './livebox';

// Comments started in Review stay on their words (RV-32, the user's mock-up, 2026-12-02): selecting other words opens
// a fresh box and the started one folds to a line; kept in this browser until the script is sent back or approved.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';

async function select(page: Page, cell: string, text: string) {
  await expect.poll(() => page.getByLabel(cell).evaluate((el, text) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const at = node.textContent!.indexOf(text);
      if (at < 0) continue;
      const range = document.createRange();
      range.setStart(node, at);
      range.setEnd(node, at + text.length);
      getSelection()!.removeAllRanges();
      getSelection()!.addRange(range);
      el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
      return true;
    }
    return false;
  }, text)).toBe(true);
}

// A real click in the middle of the words.
async function clickWords(page: Page, cell: Locator, quote: string) {
  const at = await cell.evaluate((el, quote) => {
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
  }, quote);
  await page.mouse.click(at!.x, at!.y);
}

const marks = (page: Page, name: string) => page.evaluate((name) => [...(CSS.highlights.get(name) ?? [])].map((r) => { const g = document.createRange(); g.setStart(r.startContainer, r.startOffset); g.setEnd(r.endContainer, r.endOffset); return g.toString(); }), name);
const box = (page: Page) => page.getByRole('form', { name: 'New comment' });
const folded = (page: Page) => page.getByRole('group', { name: /^Your draft/ });

test('a started comment stays on its words, folds to a line, and is kept until sent back (RV-32)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Review/ }).click();

  await select(page, 'Dialogue, row 1', 'tiny factory');
  await page.keyboard.type('First');
  // Other words: a fresh box, and the started one folds with its words still marked.
  await select(page, 'On screen, row 1', 'sunlit leaf');
  await expect(box(page)).toContainText('Comment on row 1 · On screen');
  await expect.poll(() => lines(box(page).getByLabel('Comment', { exact: true }))).toBe('');
  await expect(folded(page)).toHaveCount(1);
  await expect(folded(page)).toContainText('Your draft · row 1 · “tiny factory” · First');
  await expect.poll(() => marks(page, 'draft')).toEqual(['tiny factory']);
  await expect.poll(() => marks(page, 'comment-draft')).toEqual(['sunlit leaf']);
  await page.keyboard.type('Second');

  // A click on the folded draft's words takes you back to it; the box you were in folds in its place.
  await clickWords(page, page.getByLabel('Dialogue, row 1'), 'tiny factory');
  await expect(box(page)).toContainText('Comment on row 1 · Dialogue');
  await expect.poll(() => lines(box(page).getByLabel('Comment', { exact: true }))).toBe('First');
  await expect(box(page).getByLabel('Comment', { exact: true })).toBeFocused();
  await expect(folded(page)).toContainText('“sunlit leaf” · Second');
  // A blank box goes when you go back to a draft, and Esc or a click elsewhere leaves drafts alone.
  await select(page, 'Dialogue, row 2', 'sunlight');
  await expect(folded(page)).toHaveCount(2);
  await folded(page).filter({ hasText: 'Second' }).getByRole('button', { name: 'Continue' }).click();
  await expect.poll(() => lines(box(page).getByLabel('Comment', { exact: true }))).toBe('Second');
  await expect(folded(page)).toHaveCount(1);
  await page.getByRole('heading', { name: /^Open/ }).click();
  await page.keyboard.press('Escape');
  await expect.poll(() => lines(box(page).getByLabel('Comment', { exact: true }))).toBe('Second');

  // Kept when you leave Review, and on the next visit.
  await page.getByRole('button', { name: /^History/ }).click();
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(folded(page)).toHaveCount(2);
  await expect.poll(() => keptCount(page, 'drafts', 'Episode 03')).toBe(2); // kept 0.3 s after the last change
  await page.reload();
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(folded(page)).toHaveCount(2);
  await expect(box(page)).toHaveCount(0);
  await expect.poll(() => marks(page, 'draft')).toEqual(expect.arrayContaining(['tiny factory', 'sunlit leaf']));

  // Sent back: the round's drafts are over.
  await page.getByRole('button', { name: 'Send back to writer' }).click();
  await page.getByRole('region', { name: 'Send back to writer' }).getByRole('button', { name: 'Send back to writer' }).click();
  await expect.poll(() => readFile(page, SCRIPT)).toContain('status: draft\n');
  await expect(folded(page)).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(folded(page)).toHaveCount(0);
});
