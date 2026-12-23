import { expect, test, type Page } from './base';

// AR-8b: the Settings window lists the choices other screens remember, in step with those screens, and finds a
// setting by a word.
async function openSettings(page: Page) {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
}
const kept = (page: Page, key: string) => page.evaluate((k) => localStorage.getItem(k), key);

test('Settings lists other screens’ choices under their old keys, and the screen behind follows', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByRole('button', { name: /^Assets/ }).click();
  const order = page.locator('[data-tour="assets-order"]');
  await expect(order).toHaveText('Order: by what needs doing');

  await openSettings(page);
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await settings.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'Assets' }).click();
  await settings.getByRole('radiogroup', { name: 'Order' }).getByRole('radio', { name: 'By row' }).check();
  expect(await kept(page, 'assets-order')).toBe('row');
  await settings.getByRole('checkbox', { name: 'What’s changed' }).uncheck();
  expect(await kept(page, 'review-changes')).toBe('off');
  await settings.getByRole('checkbox', { name: 'Mirror' }).check();
  expect(await kept(page, 'prompter-mirror')).toBe('1');
  await settings.getByRole('radiogroup', { name: 'Page' }).getByRole('radio', { name: 'Landscape' }).check();
  expect(await kept(page, 'print-page')).toBe('landscape');
  await settings.getByRole('radiogroup', { name: 'Comments' }).getByRole('radio', { name: 'Left' }).check();
  expect(await kept(page, 'side-left')).toBe('comments');
  await page.keyboard.press('Escape');

  await expect(order).toHaveText('Order: by row'); // Assets was open behind the window
  await order.click(); // and the screen's own switch still keeps it
  expect(await kept(page, 'assets-order')).toBe('');
  await openSettings(page);
  await expect(settings.getByRole('radiogroup', { name: 'Order' }).getByRole('radio', { name: 'By what needs doing' })).toBeChecked();
});

test('Find a setting shows only the parts that hold the word, and says when none does', async ({ page, studio }) => {
  await studio.openExample();
  await openSettings(page);
  const settings = page.getByRole('dialog', { name: 'Settings' });
  const sections = settings.getByRole('navigation', { name: 'Sections' }).getByRole('button');
  const all = await sections.count();
  expect(all).toBeGreaterThanOrEqual(12);

  await settings.getByRole('searchbox', { name: 'Find a setting' }).fill('mirror');
  await expect(sections).toHaveText(['Teleprompter']);
  await expect(settings.getByRole('checkbox', { name: 'Mirror' })).toBeVisible();
  await expect(settings.getByLabel('Words a minute')).toBeHidden();
  await expect(settings.locator('nav .group, .band')).toHaveCount(0); // a group's name would stand over nothing

  await settings.getByRole('searchbox').fill('hide help');
  await expect(sections).toHaveText(['Help and helpers']);
  await expect(settings.getByText('Hide help text')).toBeVisible();
  await expect(settings.getByRole('checkbox', { name: /^Helpers o/ })).toBeHidden(); // the section's other part

  await settings.getByRole('searchbox').fill('zzz');
  await expect(settings.getByText('No setting has that word.')).toBeVisible();
  await expect(sections).toHaveCount(0);

  await settings.getByRole('searchbox').fill('');
  await expect(sections).toHaveCount(all);
  await expect(settings.getByLabel('Words a minute')).toBeVisible();
  await expect(settings.locator('.band')).toHaveCount(4);
});
