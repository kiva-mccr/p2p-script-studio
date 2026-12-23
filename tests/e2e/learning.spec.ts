import { expect, test } from './base';

// HP-6: Learning mode (lib/learning.md). A helper's sign fades once its gesture has been used three times, from the
// next time the app opens, and returns after about two months unused. What is kept is days, so a test writes its own.
type Page = import('@playwright/test').Page;
const menu = (page: Page) => page.getByRole('menu', { name: 'Actions' });
const kept = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('learning') ?? '{}') as { first: number; last: number; uses: Record<string, [number, number]> });
const today = () => Math.floor(Date.now() / 864e5);
const num = (page: Page) => page.locator('[data-row]').nth(1).locator('.num');

test('a ⋯ used three times is gone the next time the app opens, and the right-click stays; switched off, Learning mode gives it back', async ({ page, studio }) => {
  await studio.openExample();
  await studio.settled();
  const dots = page.locator('.act-dots');
  expect((await kept(page)).uses).toEqual({});

  // Three menus, by right-click or by the ⋯: counted, and the ⋯ stays for now.
  for (let i = 0; i < 3; i++) {
    await num(page).click({ button: 'right' });
    await expect(menu(page)).toContainText('Shift+right-click');
    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
  }
  expect((await kept(page)).uses.dots[0]).toBe(3);
  await page.getByLabel('Dialogue, row 2').hover();
  await expect(dots).toBeVisible();

  // The next open: no ⋯ and no last line; the menu still opens.
  await page.reload();
  await studio.settled();
  await num(page).click({ button: 'right' });
  await expect(menu(page).getByRole('menuitem', { name: 'Delete row' })).toBeVisible();
  await expect(menu(page)).not.toContainText('Shift+right-click');
  await page.keyboard.press('Escape');
  await page.getByLabel('Dialogue, row 2').hover();
  await num(page).hover();
  await expect(dots).toHaveCount(0);

  // Settings says so under the helper's switch, which stays ticked; Learning mode switched off gives the ⋯ back at once.
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Helpers' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const tick = settings.getByRole('checkbox', { name: /A ⋯ on things that have a menu/ });
  await expect(tick).toBeChecked();
  await expect(settings.locator('.known')).toHaveText(['Faded by Learning mode: you have used this. It returns after about two months unused.']);
  const learning = settings.getByRole('checkbox', { name: /^Learning mode/ });
  await expect(learning).toBeChecked();
  await learning.uncheck();
  await expect(settings.locator('.known')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('helpers-off'))).toBe('learning');
  await settings.getByRole('button', { name: 'Done' }).click();
  await page.getByLabel('Dialogue, row 2').hover();
  await expect(dots).toBeVisible();
});

test('a faded sign returns after two months unused and needs three uses again; the first open is remembered', async ({ page, studio }) => {
  const day = today();
  await page.addInitScript((day) => {
    if (!sessionStorage.getItem('seeded')) localStorage.setItem('learning', JSON.stringify({ first: day - 300, last: day - 61, uses: { dots: [3, day - 61], 'row-keys': [3, day - 5] } }));
    sessionStorage.setItem('seeded', '1');
  }, day);
  await studio.openExample();
  await studio.settled();
  expect(await kept(page)).toEqual({ first: day - 300, last: day, uses: { 'row-keys': [3, day - 5] } });
  // The ⋯ is back; the keys under the row, used five days ago, are not.
  await page.getByLabel('Dialogue, row 2').click();
  await expect(page.locator('[data-row]').nth(1).locator('.row-keys')).toBeHidden();
  await num(page).hover();
  await expect(page.locator('.act-dots')).toBeVisible();
  // A row key used today moves its day on, so it stays known.
  await page.getByLabel('Dialogue, row 2').press('Control+ArrowDown');
  await expect(page.getByLabel('Dialogue, row 3')).toBeFocused();
  expect((await kept(page)).uses['row-keys']).toEqual([3, day]);
});
