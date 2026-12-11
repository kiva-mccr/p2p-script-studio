import { expect, test } from './base';

// AR-7b: a right-click on a thing shows its actions and their keys (lib/acts.md, screens/ActMenu.md).
const menu = (page: import('@playwright/test').Page) => page.getByRole('menu', { name: 'Actions' });

test('a row\'s right-click menu lists its actions with their keys, and does what the buttons do', async ({ page, studio }) => {
  await studio.openExample();
  await studio.settled();
  const rows = page.locator('[data-row]');
  const count = await rows.count();
  const row = rows.nth(1);
  await row.locator('.num').click({ button: 'right' });
  await expect(menu(page).getByRole('menuitem')).toHaveText(
    ['Play from here', 'Add a row belowCtrl+Enter', 'Move upAlt+↑', 'Move downAlt+↓', 'Flag this row', 'Turn into a section', 'Delete rowCtrl+Shift+Backspace']);

  // Esc closes it and nothing happened; the arrow keys and Enter choose.
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
  await expect(rows).toHaveCount(count);
  await row.locator('.num').click({ button: 'right' });
  await menu(page).getByRole('menuitem', { name: 'Add a row below' }).click();
  await expect(menu(page)).toHaveCount(0);
  await expect(rows).toHaveCount(count + 1);

  // The list says what the row can do now: once flagged, it offers to clear the flag.
  await row.locator('.num').click({ button: 'right' });
  await menu(page).getByRole('menuitem', { name: 'Flag this row' }).click();
  await expect(row.getByRole('button', { name: 'Clear the flag on row 2' })).toBeVisible();
  await row.locator('.num').click({ button: 'right' });
  await expect(menu(page).getByRole('menuitem', { name: 'Clear the flag' })).toBeVisible();
  await page.keyboard.press('Escape');
});

test('Shift+right-click and a text box keep the browser\'s own menu', async ({ page, studio }) => {
  await studio.openExample();
  const row = page.locator('[data-row]').nth(1);
  // Whether the page took the right-click for itself (the browser's menu can't be seen from a test).
  const taken = () => page.evaluate(() => new Promise<boolean>((done) => addEventListener('contextmenu', (e) => setTimeout(() => done(e.defaultPrevented)), { once: true, capture: true })));
  let took = taken();
  await row.locator('.num').click({ button: 'right', modifiers: ['Shift'] });
  expect(await took).toBe(false);
  await expect(menu(page)).toHaveCount(0);
  took = taken();
  await page.getByLabel('Dialogue, row 2').click({ button: 'right' });
  expect(await took).toBe(false);
  await expect(menu(page)).toHaveCount(0);
  took = taken();
  await row.locator('.num').click({ button: 'right' });
  expect(await took).toBe(true);
  await expect(menu(page)).toBeVisible();
});

test('a file\'s menu is the file\'s, not its row\'s: Remove takes it off, with Undo', async ({ page, studio }) => {
  await studio.openExample();
  await studio.settled();
  const cell = page.getByRole('group', { name: 'Images and files, row 1' });
  const files = cell.locator('.chip, .shot');
  const count = await files.count();
  expect(count).toBeGreaterThan(0);
  await files.first().hover();
  await files.first().click({ button: 'right' });
  await expect(menu(page).getByRole('menuitem', { name: 'Remove' })).toBeVisible();
  await expect(menu(page).getByRole('menuitem', { name: 'Delete row' })).toHaveCount(0);
  await menu(page).getByRole('menuitem', { name: 'Remove' }).click();
  await expect(files).toHaveCount(count - 1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(files).toHaveCount(count);
});

test('a timeline block\'s menu shows its row; in Review it comments on it, and the card\'s menu is its buttons', async ({ page, studio }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await studio.openExample();
  await studio.settled();
  await page.locator('.blk.row').nth(2).click({ button: 'right' });
  await expect(menu(page).getByRole('menuitem')).toHaveText(['Play from here', 'Show row 3']);
  await menu(page).getByRole('menuitem', { name: 'Show row 3' }).click();
  await expect(page.getByLabel('Dialogue, row 3')).toBeInViewport();

  await page.getByRole('button', { name: 'Review', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Review', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.locator('.blk.row').nth(2).click({ button: 'right' });
  await menu(page).getByRole('menuitem', { name: 'Comment on this row' }).click();
  const box = page.getByRole('form', { name: 'New comment' });
  await box.getByLabel('Comment', { exact: true }).fill('Name the river here?');
  await box.getByRole('button', { name: 'Add comment' }).click();

  // The card's menu lists the buttons it shows now, and Resolve from the menu resolves it.
  const card = page.getByRole('article', { name: 'Comment by Sam' }).filter({ hasText: 'Name the river here?' });
  await expect(card).toBeVisible();
  const shown = (await card.locator('.actions').getByRole('button').allTextContents()).map((t) => t.trim());
  await card.locator('.who').first().click({ button: 'right' });
  await expect(menu(page)).toBeVisible();
  expect((await menu(page).getByRole('menuitem').allTextContents()).sort()).toEqual([...shown].sort());
  expect(shown).toContain('Resolve');
  await menu(page).getByRole('menuitem', { name: 'Resolve' }).click();
  await expect(card.locator('.actions').getByRole('button', { name: 'Resolve' })).toHaveCount(0);
});
