import { expect, test } from './base';

// IM-3: Copy link to this row, in a row's right-click menu; the link opens Review at that row, by its id.
const menu = (page: import('@playwright/test').Page) => page.getByRole('menu', { name: 'Actions' });

test('a row link opens Review at that row after it moved, ringed until a click', async ({ page, context, studio }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await studio.openExample();
  await studio.settled();
  const fourth = page.locator('[data-row]').nth(3);
  const id = await fourth.getAttribute('data-row');
  await fourth.locator('.num').click({ button: 'right' });
  await menu(page).getByRole('menuitem', { name: 'Copy link to this row' }).click();
  await expect(fourth.getByRole('status')).toHaveText('✓ Link copied');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(new RegExp(`#/Episode%2003\\?review&row=${id}$`));

  // The row moves up: it is row 3 now, and the link still finds it.
  await fourth.locator('.num').click({ button: 'right' });
  await menu(page).getByRole('menuitem', { name: 'Move up' }).click();
  await expect(page.locator('[data-row]').nth(2)).toHaveAttribute('data-row', id!);
  await studio.settled();

  await page.goto(link);
  await expect(page.getByRole('button', { name: 'Review', exact: true })).toHaveAttribute('aria-current', 'page');
  const row = page.locator(`.row[data-row="${id}"]`);
  await expect(row).toHaveClass(/ringed/);
  await expect(row.getByLabel('Dialogue, row 3')).toBeInViewport();
  await expect(page).not.toHaveURL(/row=/); // the mark is dropped once read, as ?review is

  await page.mouse.click(5, 300);
  await expect(row).not.toHaveClass(/ringed/);
});

test('Review rows have the menu too; a link to a deleted row says so', async ({ page, context, studio }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await studio.openExample();
  await studio.settled();
  await page.getByRole('button', { name: 'Review', exact: true }).click();
  const first = page.locator('.row[data-row]').first();
  await first.locator('.num').click({ button: 'right' });
  await expect(menu(page).getByRole('menuitem')).toHaveText(['Play from here', 'Comment on this row', 'Copy link to this row']);
  await menu(page).getByRole('menuitem', { name: 'Copy link to this row' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\?review&row=k3f9a$/);

  await page.evaluate(() => (location.hash = '#/Episode%2003?review&row=gone1'));
  await expect(page.getByText('That row is no longer in this script.')).toBeVisible();
  await expect(page.locator('.row.ringed')).toHaveCount(0);
});
