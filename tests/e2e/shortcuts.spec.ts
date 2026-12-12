import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { setUp } from './folder';

// Keyboard shortcuts (AP-44, board 65): rows in Write, next and previous comment, and changing the keys in Settings.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const COMMENTS = 'Episode 03/.studio/comments';
const id = (n: number) => example.match(new RegExp(`## ${n} <!-- id: (\\w+) -->`))![1];
const note = (o: Record<string, string>): [string, string] => [`${COMMENTS}/${o.when.replace(/[-:]/g, '')}_${o.id}.json`, JSON.stringify({ v: 1, ...o })];
const NOTES = [
  note({ id: 'ana00001', kind: 'comment', who: 'Ana', when: '2026-11-10T09:00:00Z', row: id(1), field: 'on_screen', quote: 'sunlit leaf', text: 'Could we shoot a real leaf?' }),
  note({ id: 'ana00002', kind: 'suggestion', who: 'Ana', when: '2026-11-10T09:01:00Z', row: id(3), field: 'dialogue', quote: 'catch', replace: 'absorb' }),
  note({ id: 'ben00001', kind: 'comment', who: 'Ben', when: '2026-11-10T09:02:00Z', row: id(4), field: 'dialogue', quote: '', text: 'Say where the oxygen goes too.' }),
];
const draft = example.replace('status: in review', 'status: draft');

async function open(page: Page, files: [string, string][] = []) {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: draft, ...Object.fromEntries(files) });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
}

// Reloaded, the script shows before opening is done: folding in the change files saved earlier then draws every row
// again, and a click on a row in between loses its cursor. Opening is done once the comments are read (aria-busy).
async function reopen(page: Page) {
  await page.reload();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false');
}

const dialogue = (page: Page, n: number) => page.getByLabel(`Dialogue, row ${n}`, { exact: true });

test('Ctrl+Up and Ctrl+Down go to the row above or below in the same column, past section titles', async ({ page }) => {
  await open(page);
  await dialogue(page, 1).focus();
  await page.keyboard.press('Control+ArrowDown');
  await expect(dialogue(page, 2)).toBeFocused();
  // Row 3 is under the "Inside the leaf" title: the title is skipped.
  await page.keyboard.press('Control+ArrowDown');
  await expect(dialogue(page, 3)).toBeFocused();
  await page.keyboard.press('Control+ArrowUp');
  await expect(dialogue(page, 2)).toBeFocused();
  // The cursor lands at the end of the box.
  expect(await dialogue(page, 2).evaluate((b: HTMLTextAreaElement) => b.selectionStart === b.value.length)).toBe(true);

  await page.getByLabel('On screen, row 1', { exact: true }).focus();
  await page.keyboard.press('Control+ArrowDown');
  await expect(page.getByLabel('On screen, row 2', { exact: true })).toBeFocused();
  // The row buttons' hover text names their key.
  await expect(page.getByRole('button', { name: 'Delete row 1' })).toHaveAttribute('title', 'Delete · Ctrl+Shift+Backspace');
});

test('Ctrl+Shift+Enter adds a row above, Ctrl+Shift+Backspace deletes the row, with Undo', async ({ page }) => {
  await open(page);
  const second = await dialogue(page, 2).inputValue();
  await dialogue(page, 2).focus();
  await page.keyboard.press('Control+Shift+Enter');
  await expect(dialogue(page, 2)).toHaveValue('');
  await expect(dialogue(page, 2)).toBeFocused();
  await expect(dialogue(page, 3)).toHaveValue(second);

  // Deleting the empty row: the cursor goes to the row that took its place.
  await page.keyboard.press('Control+Shift+Backspace');
  await expect(dialogue(page, 2)).toHaveValue(second);
  await expect(dialogue(page, 2)).toBeFocused();
  await page.keyboard.press('Control+Shift+Backspace');
  await expect(page.getByText('Row 2 deleted.')).toBeVisible();
  await expect(dialogue(page, 2)).not.toHaveValue(second);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(dialogue(page, 2)).toHaveValue(second);

  // Ctrl+Enter and Alt+Down (AP-14) still work through the same keys.
  await dialogue(page, 1).focus();
  await page.keyboard.press('Alt+ArrowDown');
  await expect(dialogue(page, 1)).toHaveValue(second);
});

test('Alt+N and Alt+P step through the open comments, in Write and in Review', async ({ page }) => {
  await open(page, NOTES);
  await page.getByRole('button', { name: 'Open comments, 3 open' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  const active = panel.locator('article.card.active');
  // Even while typing in Write.
  await dialogue(page, 2).focus();
  await page.keyboard.press('Alt+N');
  await expect(active).toHaveAttribute('data-id', 'ana00001');
  await page.keyboard.press('Alt+N');
  await expect(active).toHaveAttribute('data-id', 'ana00002');
  await page.keyboard.press('Alt+P');
  await expect(active).toHaveAttribute('data-id', 'ana00001');
  // Round from the first to the last.
  await page.keyboard.press('Alt+P');
  await expect(active).toHaveAttribute('data-id', 'ben00001');

  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('button', { name: /^Review/ })).toHaveAttribute('aria-current', 'page');
  const cards = page.locator('[data-tour="review-cards"]');
  await expect(cards.locator('article.card')).toHaveCount(3);
  await page.keyboard.press('Alt+N');
  await expect(cards.locator('article.card.active')).toHaveAttribute('data-id', 'ana00001');
  await page.keyboard.press('Alt+N');
  await expect(cards.locator('article.card.active')).toHaveAttribute('data-id', 'ana00002');
});

test('a key can be changed in Settings, kept in this browser, and reset', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const key = settings.getByRole('button', { name: /^Row below: / });
  await expect(key).toHaveText('Ctrl+↓');

  await key.click();
  await expect(key).toHaveText('Press keys…');
  // A key already used, or one without Ctrl or Alt, is refused in the page.
  await page.keyboard.press('Alt+N');
  await expect(settings.getByRole('status')).toHaveText('Alt+N is already Next comment. Try another.');
  await page.keyboard.press('J');
  await expect(settings.getByRole('status')).toHaveText('Use Ctrl or Alt with it, so typing still works.');
  await page.keyboard.press('Control+B');
  await expect(settings.getByRole('status')).toHaveText('Ctrl+B is bold. Try another.');
  await page.keyboard.press('Alt+J');
  await expect(key).toHaveText('Alt+J');
  // Esc while changing stops changing, and leaves Settings open.
  await key.click();
  await page.keyboard.press('Escape');
  await expect(key).toHaveText('Alt+J');
  await expect(settings).toBeVisible();
  await settings.getByRole('button', { name: 'Done' }).click();

  await dialogue(page, 1).focus();
  await page.keyboard.press('Control+ArrowDown');
  await expect(dialogue(page, 1)).toBeFocused();
  await page.keyboard.press('Alt+J');
  await expect(dialogue(page, 2)).toBeFocused();

  // Kept after a reload, and Reset brings the default back.
  await page.reload();
  await expect(dialogue(page, 1)).toBeVisible();
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(key).toHaveText('Alt+J');
  await settings.getByRole('button', { name: 'Reset Row below' }).click();
  await expect(key).toHaveText('Ctrl+↓');
  await expect(settings.getByRole('button', { name: 'Reset Row below' })).toHaveCount(0);
});

// HP-2: the `row-keys` helper. One grey line of keys under the row being typed in, in the row's own space; a changed
// key shows changed; switched off the line goes and the keys still work.
test('the keys show under the row with the cursor, take no room, follow a changed key, and go with the helper', async ({ page }) => {
  await open(page);
  const row = (n: number) => page.locator('[data-row]').nth(n - 1);
  const keys = (n: number) => row(n).locator('.row-keys');
  await expect(keys(1)).toBeHidden();
  const before = await Promise.all([1, 2].map(async (n) => (await row(n).boundingBox())!));

  await dialogue(page, 1).click();
  await expect(keys(1)).toBeVisible();
  await expect(keys(1)).toHaveText('Ctrl+Enter new row Alt+↑↓ move Ctrl+↑↓ row to row Ctrl+Shift+⌫ delete');
  await expect(keys(2)).toBeHidden();
  // No row moved or grew, and the line is inside its row, under the words.
  expect(await Promise.all([1, 2].map(async (n) => (await row(n).boundingBox())!))).toEqual(before);
  const [line, box, words] = [(await keys(1).boundingBox())!, before[0], (await dialogue(page, 1).boundingBox())!];
  expect(line.y).toBeGreaterThanOrEqual(words.y + words.height);
  expect(line.y + line.height).toBeLessThanOrEqual(box.y + box.height);
  expect(Math.abs(line.x - words.x)).toBeLessThan(16);

  // It follows the cursor, and stays while typing; On screen's box counts as the row too.
  await page.keyboard.press('Control+ArrowDown');
  await expect(keys(2)).toBeVisible();
  await expect(keys(1)).toBeHidden();
  await page.keyboard.type('More words. ');
  await expect(keys(2)).toBeVisible();
  await page.getByLabel('On screen, row 2').click();
  await expect(keys(2)).toBeVisible();

  // A changed key shows changed.
  await page.evaluate(() => localStorage.setItem('shortcuts', JSON.stringify({ rowDown: 'Alt+J' })));
  await reopen(page);
  await dialogue(page, 1).click();
  await expect(keys(1)).toContainText('Ctrl+↑ Alt+J row to row');

  // Switched off: no line, and the keys still work.
  await page.evaluate(() => localStorage.setItem('helpers-off', 'row-keys'));
  await reopen(page);
  await dialogue(page, 1).click();
  await expect(dialogue(page, 1)).toBeFocused();
  await expect(keys(1)).toBeHidden();
  await page.keyboard.press('Alt+J');
  await expect(dialogue(page, 2)).toBeFocused();
});
