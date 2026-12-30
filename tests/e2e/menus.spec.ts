import { expect, test } from './base';

// AR-7b: a right-click on a thing shows its actions and their keys (lib/acts.md, screens/ActMenu.md).
type Page = import('@playwright/test').Page;
const menu = (page: Page) => page.getByRole('menu', { name: 'Actions' });
// Whether the page took the next right-click for itself (the browser's own menu can't be seen from a test):
// `watch` before the click, `took` after it.
type Told = { took?: boolean };
const watch = (page: Page) => page.evaluate(() => {
  delete (window as Told).took;
  addEventListener('contextmenu', (e) => setTimeout(() => ((window as Told).took = e.defaultPrevented)), { once: true, capture: true });
});
const took = (page: Page) => expect.poll(() => page.evaluate(() => (window as Told).took));

test('a row\'s right-click menu lists its actions with their keys, and does what the buttons do', async ({ page, studio }) => {
  await studio.openExample();
  await studio.settled();
  const rows = page.locator('[data-row]');
  const count = await rows.count();
  const row = rows.nth(1);
  await row.locator('.num').click({ button: 'right' });
  await expect(menu(page).getByRole('menuitem')).toHaveText(
    ['Play from here', 'Add a row belowCtrl+Enter', 'Move upAlt+↑', 'Move downAlt+↓', 'Copy link to this row', 'Flag this row', 'Turn into a section', 'Delete rowCtrl+Shift+Backspace']);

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

// UX-19 (issue #847, Kiva's pick "Never", 2026-12-17): only Shift+right-click gives the browser's menu. A text box gets
// our Cut, Copy, Paste and Select all (its row's actions stay on the row's ⋯ and number); a place with no list gets no menu at all.
test('Shift+right-click keeps the browser\'s menu; a text box gets our Cut, Copy, Paste; empty space gets none', async ({ page, studio }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await studio.openExample();
  const row = page.locator('[data-row]').nth(1);
  await watch(page);
  await row.locator('.num').click({ button: 'right', modifiers: ['Shift'] });
  await took(page).toBe(false);
  await expect(menu(page)).toHaveCount(0);
  const box = page.getByLabel('Dialogue, row 2');
  await box.click();
  await page.keyboard.press('End');
  await watch(page);
  await box.click({ button: 'right' });
  await took(page).toBe(true);
  const items = await menu(page).getByRole('menuitem').allTextContents();
  expect(items).toEqual(['PasteCtrl+V', 'Select allCtrl+A']); // nothing picked: no Cut or Copy
  // Paste puts the clipboard's words in at the cursor, as Ctrl+V would.
  await page.evaluate(() => navigator.clipboard.writeText(' Pasted from the menu.'));
  await menu(page).getByRole('menuitem', { name: 'Paste' }).click();
  await expect(box).toHaveValue(/Pasted from the menu\./);
  // Select all, then Copy from the menu: the box's words on the clipboard.
  await box.click({ button: 'right' });
  await menu(page).getByRole('menuitem', { name: 'Select all' }).click();
  await box.click({ button: 'right' });
  await expect(menu(page).getByRole('menuitem')).toContainText(['Cut', 'Copy', 'Paste', 'Select all']);
  await menu(page).getByRole('menuitem', { name: 'Copy' }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('Pasted from the menu.');
  // Empty space: no browser menu and none of ours.
  await watch(page);
  await page.locator('header').click({ button: 'right', position: { x: 300, y: 5 } });
  await took(page).toBe(true);
  await expect(menu(page)).toHaveCount(0);
  await watch(page);
  await row.locator('.num').click({ button: 'right' });
  await took(page).toBe(true);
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
  // And Save as a lesson, the bookmark in its corner (WL-1).
  const shown = [...(await card.locator('.actions').getByRole('button').allTextContents()).map((t) => t.trim()), 'Save as a lesson'];
  await card.locator('.who').first().click({ button: 'right' });
  await expect(menu(page)).toBeVisible();
  expect((await menu(page).getByRole('menuitem').allTextContents()).sort()).toEqual([...shown].sort());
  expect(shown).toContain('Resolve');
  await page.keyboard.press('Escape');
  // Words selected under the pointer get our Copy, never the browser's menu (UX-19).
  const words = card.getByText('Name the river here?');
  await words.evaluate((el) => getSelection()!.selectAllChildren(el));
  await watch(page);
  await words.click({ button: 'right' });
  await took(page).toBe(true);
  await expect(menu(page).getByRole('menuitem')).toHaveText(['CopyCtrl+C']);
  await page.keyboard.press('Escape');
  await card.locator('.who').first().click({ button: 'right' });
  await menu(page).getByRole('menuitem', { name: 'Resolve' }).click();
  await expect(card.locator('.actions').getByRole('button', { name: 'Resolve' })).toHaveCount(0);
});

// Found by the fresh-eyes review (2026-12-11).
test('the menu keeps to itself: Esc goes no further, a second right-click moves it, a window has no menu of what opened it', async ({ page, studio }) => {
  await studio.openExample();
  await studio.settled();
  const rows = page.locator('[data-row]');
  // Esc on the menu closes it and does not reach the player: a script that is playing plays on.
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await rows.nth(3).locator('.num').click({ button: 'right' });
  await expect(menu(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await page.keyboard.press('Escape'); // now it is the player's: paused
  await expect(page.getByRole('button', { name: 'Pause the script' })).toHaveCount(0);

  // A right-click on another thing while it is open: ours again, there (never the browser's on top).
  await rows.nth(1).locator('.num').click({ button: 'right' });
  await expect(menu(page).getByRole('menuitem', { name: 'Delete row' })).toBeVisible();
  await watch(page);
  const file = page.getByRole('group', { name: 'Images and files, row 1' }).locator('.chip, .shot').first(); // row 1: clear of the preview window
  await file.click({ button: 'right', force: true });
  await took(page).toBe(true);
  await expect(menu(page).getByRole('menuitem', { name: 'Remove' })).toBeVisible();
  await expect(menu(page).getByRole('menuitem', { name: 'Delete row' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  // Inside a window (Reuse a file…, opened from a row's cell) a right-click is not the row's menu.
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('heading', { name: 'Settings' }).click({ button: 'right' });
  await expect(menu(page)).toHaveCount(0);
});

test('Rename from a link\'s menu puts the keyboard in the name box', async ({ page, studio }) => {
  await studio.openExample();
  await studio.settled();
  const link = page.getByRole('link', { name: /Chloroplast zoom/ });
  await link.click({ button: 'right' });
  await menu(page).getByRole('menuitem', { name: 'Rename' }).click();
  await expect(page.getByLabel('Name for the link')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Name for the link')).toHaveCount(0);
});

// HP-1: the ⋯ helper. A ⋯ shows in the corner of the thing under the pointer and opens the menu a right-click
// opens; switched off, the ⋯ and the menu's last line go and the right-click stays.
test('a ⋯ shows on the thing under the pointer and opens its menu; with the helper off only the right-click is left', async ({ page, studio }) => {
  await studio.openExample();
  await studio.settled();
  const dots = page.locator('.act-dots');
  const row = page.locator('[data-row]').nth(1);
  await row.locator('.num').click({ button: 'right' }); // the menu has loaded once this shows
  await expect(menu(page)).toContainText('Shift+right-click: the browser’s menu');
  await page.keyboard.press('Escape');

  // On the row's words too (a text box), and it sits in the row's top right corner.
  await page.getByLabel('Dialogue, row 2').hover();
  await expect(dots).toBeVisible();
  const [at, box] = [(await dots.boundingBox())!, (await row.boundingBox())!];
  expect(Math.round(box.x + box.width - (at.x + at.width))).toBe(4);
  expect(Math.round(at.y - box.y)).toBe(4);
  await dots.click();
  await expect(menu(page).getByRole('menuitem').first()).toHaveText('Play from here');
  await expect(menu(page).getByRole('menuitem', { name: 'Delete row' })).toBeVisible();
  await expect(dots).toHaveCount(0);
  await page.keyboard.press('Escape');

  // The nearest thing wins: on a file it is the file's ⋯, and its menu.
  const file = page.getByRole('group', { name: 'Images and files, row 1' }).locator('.chip, .shot').first();
  await file.hover();
  await expect(dots).toBeVisible();
  const [on, tile] = [(await dots.boundingBox())!, (await file.boundingBox())!];
  expect(Math.round(on.x - (tile.x + tile.width))).toBe(-2); // a file's line is low: the ⋯ is just past its end, clear of its own buttons
  await dots.click();
  await expect(menu(page).getByRole('menuitem', { name: 'Remove' })).toBeVisible();
  await page.keyboard.press('Escape');

  // Off the things it goes.
  await page.getByRole('button', { name: 'Review', exact: true }).hover();
  await expect(dots).toHaveCount(0);

  // Switched off: no ⋯, no last line, and the right-click still opens the menu.
  await page.evaluate(() => localStorage.setItem('helpers-off', 'dots'));
  await page.reload();
  await studio.settled();
  await page.locator('[data-row]').nth(1).locator('.num').click({ button: 'right' });
  await expect(menu(page).getByRole('menuitem', { name: 'Delete row' })).toBeVisible();
  await expect(menu(page)).not.toContainText('Shift+right-click');
  await page.keyboard.press('Escape');
  await page.getByLabel('Dialogue, row 2').hover();
  await page.locator('[data-row]').nth(1).locator('.num').hover();
  await expect(dots).toHaveCount(0);
});

// KP-82: the top bar's ⋯ and ? are menus a screen reader announces, walked with ↑ ↓; Export / Share holds a link box
// and Copy buttons, so it is a small window, not a menu. Esc gives the focus back to the button that opened each.
test('the top bar\'s ⋯ and ? are menus walked with the arrow keys; Export / Share is a window', async ({ page, studio }) => {
  await studio.openExample();
  await studio.settled();
  const bar = page.getByRole('banner');
  const more = bar.getByRole('button', { name: 'More', exact: true });
  await expect(more).toHaveAttribute('aria-haspopup', 'menu');
  await more.click();
  // Tabster is fetched the first time a menu opens and marks it a moment later (lib/tabgrid.md): wait for its mark.
  await expect(bar.getByRole('menu', { name: 'More', exact: true })).toHaveAttribute('data-tabster', /mover/);
  const items = bar.getByRole('menu', { name: 'More', exact: true }).getByRole('menuitem');
  await expect(items).toHaveText(['Find and replace', 'Teleprompter', 'Credits', 'Plugins', 'Settings', 'Archive script']);
  await expect(items.first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(items.nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp'); // round to the last
  await expect(items.last()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(bar.getByRole('menu', { name: 'More', exact: true })).toHaveCount(0);
  await expect(more).toBeFocused();

  const help = bar.getByRole('button', { name: 'Help and version' });
  await help.click();
  await expect(bar.getByRole('menu', { name: 'Help and version' })).toHaveAttribute('data-tabster', /mover/);
  const helpItems = bar.getByRole('menu', { name: 'Help and version' }).getByRole('menuitem');
  await expect(helpItems.first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(helpItems.nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(help).toBeFocused();

  const share = bar.getByRole('button', { name: 'Export / Share' });
  await expect(share).toHaveAttribute('aria-haspopup', 'dialog');
  await share.click();
  await expect(bar.getByRole('dialog', { name: 'Export and share' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bar.getByRole('dialog', { name: 'Export and share' })).toHaveCount(0);
  await expect(share).toBeFocused();
});

test('KP-124: a right-click with another small menu open closes that one first', async ({ page, studio }) => {
  await studio.openExample();
  await page.locator('.add-button').first().click();
  await expect(page.locator('.add-menu')).toBeVisible();
  const at = (await page.locator('[data-row]').nth(1).locator('.num').boundingBox())!;
  await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2, { button: 'right' }); // the open menu holds the page's pointer
  await expect(menu(page)).toBeVisible();
  await expect(page.locator('.act-menu')).toHaveCount(1);
});
