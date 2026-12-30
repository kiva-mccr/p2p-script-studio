import { expect, test, type Page } from './base';
import { readJsonFiles } from './folder';
import { lines } from './livebox';

// Our own spell check (SP-1a, SP-1b): Harper, for real, in its worker. A misspelled word is underlined while the box is typed
// in, and a click on it (the box already typed in) opens the card with fixes, Ignore and Add to the script's words.

const BOX = 'Dialogue, row 1';

// Types `text` into the box and waits for our underline on `word`.
async function typeIn(page: Page, text: string, word: string) {
  const box = page.getByLabel(BOX);
  await box.fill(text);
  await expect(page.locator('.squiggles .miss', { hasText: word })).toBeVisible({ timeout: 20_000 }); // the first check loads Harper
}

// A click in the middle of the underlined `word`, through the box's locator (rules/tests.md).
async function clickWord(page: Page, word: string) {
  const box = page.getByLabel(BOX);
  const at = (await page.locator('.squiggles .miss', { hasText: word }).boundingBox())!;
  const field = (await box.boundingBox())!;
  await box.click({ position: { x: at.x - field.x + at.width / 2, y: at.y - field.y + at.height / 2 } });
}

test('a misspelled word is underlined by ours, not the browser, and a click fixes it', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel(BOX).click();
  await typeIn(page, 'Plants use sunlite to make food.', 'sunlite');
  await expect(page.getByLabel(BOX)).toHaveAttribute('spellcheck', 'false'); // Edge's own is off once ours answers
  await clickWord(page, 'sunlite');
  const card = page.getByRole('menu', { name: 'Spelling of sunlite' });
  await expect(card).toBeVisible();
  await card.getByRole('menuitem', { name: 'sunlit' }).click();
  await expect(card).toHaveCount(0);
  await expect(page.getByLabel(BOX)).toHaveValue('Plants use sunlit to make food.');
  await expect(page.getByLabel(BOX)).toBeFocused();
  await expect(page.locator('.squiggles .miss')).toHaveCount(0);
});

test('Esc closes the card and leaves the word; the first click into a box only puts the caret in', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel(BOX).click();
  await typeIn(page, 'A leaf makes oxigen.', 'oxigen');
  await page.getByLabel('On screen, row 1').click(); // away: the underline goes with the typing
  await expect(page.locator('.squiggles')).toHaveCount(0);
  await page.getByLabel(BOX).click({ position: { x: 4, y: 4 } });
  await expect(page.locator('.squiggles .miss', { hasText: 'oxigen' })).toBeVisible();
  await clickWord(page, 'oxigen');
  const card = page.getByRole('menu', { name: 'Spelling of oxigen' });
  await expect(card).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  await expect(page.getByLabel(BOX)).toHaveValue('A leaf makes oxigen.');
  await expect(page.getByLabel(BOX)).toBeFocused();
});

test('Add to the script\'s words keeps the word in the script\'s shared list; Ignore only for now', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel(BOX).click();
  await typeIn(page, 'Ask Zorbleton about the grana.', 'Zorbleton');
  await clickWord(page, 'Zorbleton');
  await page.getByRole('menuitem', { name: "Add to the script's words" }).click();
  await expect(page.locator('.squiggles .miss', { hasText: 'Zorbleton' })).toHaveCount(0);
  await expect.poll(async () => (await readJsonFiles(page, 'Episode 03/.studio/words')).map((w) => [w.word, w.who])).toEqual([['Zorbleton', 'Sam']]);
  // Another row knows it too.
  await page.getByLabel('Dialogue, row 2').fill('Zorbleton again, and mispeled.');
  await expect(page.locator('.squiggles .miss', { hasText: 'mispeled' })).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('.squiggles .miss', { hasText: 'Zorbleton' })).toHaveCount(0);
  // Ignore: gone from this tab, nothing written.
  const row2 = page.getByLabel('Dialogue, row 2');
  const at = (await page.locator('.squiggles .miss', { hasText: 'mispeled' }).boundingBox())!;
  const field = (await row2.boundingBox())!;
  await row2.click({ position: { x: at.x - field.x + at.width / 2, y: at.y - field.y + at.height / 2 } });
  await page.getByRole('menuitem', { name: 'Ignore' }).click();
  await expect(page.locator('.squiggles .miss')).toHaveCount(0);
  expect(await readJsonFiles(page, 'Episode 03/.studio/words')).toHaveLength(1);
});

test('equation code, a citation and a link\'s address are never underlined (EQ-4)', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel(BOX).click();
  await typeIn(page, 'Rate $\\mathrm{xqzt}$ and [here](https://example.com/qwzzk) and wrogn.', 'wrogn');
  await expect(page.locator('.squiggles .miss')).toHaveText(['wrogn']);
});

test('British and American both count as right (SP-3); Settings › Spelling can pick one', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel(BOX).click();
  await typeIn(page, 'The color and colour of the center and centre of a lefa.', 'lefa');
  await expect(page.locator('.squiggles .miss')).toHaveText(['lefa']);
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings.getByLabel('The spell check reads')).toHaveValue('both');
  await settings.getByLabel('The spell check reads').selectOption('american');
  await settings.getByRole('button', { name: 'Done' }).click();
  await page.getByLabel(BOX).click();
  await page.getByLabel(BOX).fill('The colour of a leaf.');
  await expect(page.locator('.squiggles .miss', { hasText: 'colour' })).toBeVisible({ timeout: 20_000 });
  expect(await page.evaluate(() => localStorage.getItem('spelling'))).toBe('american');
});

test('a double-click still selects the word; a click elsewhere only closes the card, as the right-click menu does', async ({ page, studio }) => {
  await studio.openExample();
  const box = page.getByLabel(BOX);
  await box.click();
  await typeIn(page, 'A leaf makes oxigen.', 'oxigen');
  const at = (await page.locator('.squiggles .miss', { hasText: 'oxigen' }).boundingBox())!;
  const field = (await box.boundingBox())!;
  await box.dblclick({ position: { x: at.x - field.x + at.width / 2, y: at.y - field.y + at.height / 2 } });
  await page.waitForTimeout(500); // a window where time is tested: the card waits out a double-click (250 ms)
  await expect(page.getByRole('menu')).toHaveCount(0);
  expect(await box.evaluate((el: HTMLTextAreaElement) => el.value.slice(el.selectionStart, el.selectionEnd))).toBe('oxigen');
  await box.click({ position: { x: 4, y: 4 } });
  await clickWord(page, 'oxigen');
  await expect(page.getByRole('menu', { name: 'Spelling of oxigen' })).toBeVisible();
  await page.getByLabel('On screen, row 1').click({ force: true }); // the card holds the page's pointer, as Bits UI's menus do
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(box).toHaveValue('A leaf makes oxigen.');
  await page.getByLabel('On screen, row 1').click();
  await expect(page.getByLabel('On screen, row 1')).toBeFocused();
});

// KP-124 (Kiva, 2026-12-30): a right-click with the card open put the Paste menu under it, and both stayed.
async function rightClickWord(page: Page, word: string) {
  const at = (await page.locator('.squiggles .miss, .cm-miss', { hasText: word }).boundingBox())!;
  await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2, { button: 'right' }); // an open card holds the page's pointer
}

test('KP-124: a right-click on a misspelled word is one menu, the fixes with Paste and Select all under them', async ({ page, studio }) => {
  await studio.openExample();
  const box = page.getByLabel(BOX);
  await box.click();
  await typeIn(page, 'A leaf makes oxigen and suger.', 'suger');
  await rightClickWord(page, 'oxigen');
  const card = page.getByRole('menu', { name: 'Spelling of oxigen' });
  await expect(card.getByRole('menuitem').last()).toHaveText('Select allCtrl+A');
  await expect(page.getByRole('menu')).toHaveCount(1);
  // On another misspelled word: its card instead of this one.
  await rightClickWord(page, 'suger');
  await expect(page.getByRole('menu', { name: 'Spelling of suger' })).toBeVisible();
  await expect(page.getByRole('menu')).toHaveCount(1);
  // On good words: the text menu alone, whatever was open.
  await rightClickWord(page, 'oxigen');
  await expect(card).toBeVisible();
  const field = (await box.boundingBox())!;
  await page.mouse.click(field.x + 12, field.y + 12, { button: 'right' });
  await expect(page.getByRole('menu', { name: 'Actions' })).toBeVisible();
  await expect(page.getByRole('menu')).toHaveCount(1);
  // And back from that menu to the word.
  await box.press('Escape');
  await box.click({ position: { x: 4, y: 4 } });
  await rightClickWord(page, 'oxigen');
  await card.getByRole('menuitem', { name: 'oxygen' }).click();
  await expect(box).toHaveValue('A leaf makes oxygen and suger.');
  await expect(box).toBeFocused();
  // Select all, then Copy: the selection is still the box's own when the menu opened on a word in it.
  await rightClickWord(page, 'suger');
  await page.getByRole('menuitem', { name: 'Select all' }).click();
  await expect.poll(() => box.evaluate((el: HTMLTextAreaElement) => el.value.slice(el.selectionStart, el.selectionEnd))).toBe('A leaf makes oxygen and suger.');
  // A left-click's card has no Paste, as before.
  await box.click({ position: { x: 4, y: 4 } });
  await clickWord(page, 'suger');
  await expect(page.getByRole('menuitem', { name: 'Ignore' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Paste' })).toHaveCount(0);
  await rightClickWord(page, 'suger'); // the card open: it gives way to the one with Paste
  await expect(page.getByRole('menuitem', { name: 'Paste' })).toBeVisible();
  await expect(page.getByRole('menu')).toHaveCount(1);
});

test('KP-124: in a low window the menu scrolls instead of running off it', async ({ page, studio }) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await studio.openExample();
  await page.getByLabel(BOX).click();
  await typeIn(page, 'A leaf makes oxigen.', 'oxigen');
  await rightClickWord(page, 'oxigen');
  const card = page.getByRole('menu', { name: 'Spelling of oxigen' });
  await expect(card).toBeVisible();
  await expect.poll(async () => { const b = (await card.boundingBox())!; return b.y >= 0 && b.y + b.height <= 420; }).toBe(true);
  await card.getByRole('menuitem', { name: 'Select all' }).click();
  await expect(card).toHaveCount(0);
});

test('KP-124: Planning notes too, and Paste goes in at the click', async ({ page, studio, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await studio.openExample();
  await page.getByRole('button', { name: 'Open planning' }).click();
  const notes = page.getByLabel('Planning notes');
  await notes.fill('Say how oxigen is made.');
  await expect(page.locator('.cm-miss', { hasText: 'oxigen' })).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => navigator.clipboard.writeText('Pasted.'));
  await rightClickWord(page, 'oxigen');
  const card = page.getByRole('menu', { name: 'Spelling of oxigen' });
  await expect(card.getByRole('menuitem', { name: 'oxygen' })).toBeVisible();
  await expect(page.getByRole('menu')).toHaveCount(1);
  await card.getByRole('menuitem', { name: 'oxygen' }).click();
  await expect.poll(() => lines(notes)).toContain('Say how oxygen is made.');
  // Paste goes where the right-click put the cursor: in the word.
  await notes.fill('Say how suger is made.');
  await expect(page.locator('.cm-miss', { hasText: 'suger' })).toBeVisible();
  await rightClickWord(page, 'suger');
  await page.getByRole('menuitem', { name: 'Paste' }).click();
  await expect.poll(() => lines(notes)).toMatch(/Say how s\w*Pasted\.\w*r is made\./);
});

// SP-1b: the Markdown boxes (CodeMirror): Planning, comments and the wiki.
async function clickMiss(page: Page, word: string) {
  const miss = page.locator('.cm-miss', { hasText: word });
  await expect(miss).toBeVisible({ timeout: 20_000 });
  await miss.click();
}

test('Planning notes: ours underlines, a click fixes the word, Edge\'s own is off', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: 'Open planning' }).click();
  const notes = page.getByLabel('Planning notes');
  await notes.fill('Learning goals: say how oxigen is made.');
  await clickMiss(page, 'oxigen');
  await expect(notes).toHaveAttribute('spellcheck', 'false');
  await page.getByRole('menu', { name: 'Spelling of oxigen' }).getByRole('menuitem', { name: 'oxygen' }).click();
  await expect.poll(() => lines(notes)).toContain('say how oxygen is made.');
  await expect(notes).toBeFocused();
  await expect(page.locator('.cm-miss')).toHaveCount(0);
});

test('a comment\'s box: Add to the script\'s words, and code or a page link is never underlined', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: 'Review', exact: true }).click();
  await page.getByRole('button', { name: 'Comment on row 1' }).click();
  const box = page.getByLabel('Comment', { exact: true });
  await box.fill('Ask Zorbleton; see `qwzzk` and [[Stlye qrst]] here.');
  await clickMiss(page, 'Zorbleton');
  await expect(page.locator('.cm-miss')).toHaveText(['Zorbleton']);
  await page.getByRole('menuitem', { name: "Add to the script's words" }).click();
  await expect(page.locator('.cm-miss')).toHaveCount(0);
  await expect.poll(async () => (await readJsonFiles(page, 'Episode 03/.studio/words')).map((w) => w.word)).toEqual(['Zorbleton']);
});

test('a wiki page is the whole team\'s: its card has no Add to the script\'s words', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: 'Open the wiki' }).click();
  const wiki = page.getByRole('complementary', { name: 'Wiki' });
  await wiki.getByRole('button', { name: '+ New page' }).click();
  await wiki.getByLabel('Title of the new page').fill('Spelling test');
  await wiki.getByRole('button', { name: 'Make the page' }).click();
  await wiki.getByLabel('The page').fill('# Spelling test\n\nFind a qiuet room.\n');
  await clickMiss(page, 'qiuet');
  const card = page.getByRole('menu', { name: 'Spelling of qiuet' });
  await expect(card.getByRole('menuitem', { name: 'Ignore' })).toBeVisible();
  await expect(card.getByRole('menuitem', { name: "Add to the script's words" })).toHaveCount(0);
  await card.getByRole('menuitem', { name: 'Ignore' }).click();
  await expect(page.locator('.cm-miss')).toHaveCount(0);
});

test('a word typed in a wiki table\'s cell is checked too (LM-4)', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: 'Open the wiki' }).click();
  const wiki = page.getByRole('complementary', { name: 'Wiki' });
  await wiki.getByRole('button', { name: '+ New page' }).click();
  await wiki.getByLabel('Title of the new page').fill('Table test');
  await wiki.getByRole('button', { name: 'Make the page' }).click();
  await wiki.getByLabel('The page').fill('# Table test\n\n| Where | Why |\n|---|---|\n| a qiuet room | less noise |\n');
  const cell = wiki.locator('table').getByText('a qiuet room');
  await cell.click();
  await expect(wiki.locator('.tbl-cell-editor .cm-miss', { hasText: 'qiuet' })).toBeVisible({ timeout: 20_000 });
  await wiki.locator('.tbl-cell-editor .cm-miss').click();
  await expect(page.getByRole('menu', { name: 'Spelling of qiuet' })).toBeVisible();
});
