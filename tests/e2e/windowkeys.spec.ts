import { expect, test } from './base';
import { readFileSync } from 'node:fs';
import { setUp } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');

// IM-4: a window keeps the keyboard. The page behind is inert (Tab stays in the window), and closing gives the focus
// back to the button the window came from.
test('Tab stays in a window, and closing it gives the focus back', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  const more = page.getByRole('button', { name: 'More' });
  await more.click();
  await page.getByRole('button', { name: 'Settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Settings' });
  await expect(settings).toBeVisible();
  await expect(page.locator('#app > header, #app header').first()).toHaveAttribute('inert', '');
  const where = [];
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    where.push(await page.evaluate(() => (document.activeElement === document.body ? 'body' : document.activeElement?.closest('dialog') ? 'window' : document.activeElement?.outerHTML.slice(0, 80))));
  }
  expect(where.filter((w) => w !== 'window' && w !== 'body')).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(settings).toBeHidden();
  await expect(more).toBeFocused();
  await expect(page.locator('[inert]:not([data-tour-clear], .demo, .teams)')).toHaveCount(0);
});

test('a window that focuses nothing itself takes the focus in', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: 'Plugins', exact: true }).click();
  const win = page.getByRole('dialog', { name: /Plugins/ });
  await expect(win).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true);
});
