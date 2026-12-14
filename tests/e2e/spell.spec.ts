import { expect, test, type Page } from './base';
import { readJsonFiles } from './folder';

// Our own spell check (SP-1): Harper, for real, in its worker. A misspelled word is underlined while the box is typed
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

test('Settings › This computer › Spelling: British by default, American on a change', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel(BOX).click();
  await typeIn(page, 'The color of a leaf.', 'color');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings.getByLabel('The spell check reads')).toHaveValue('british');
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
