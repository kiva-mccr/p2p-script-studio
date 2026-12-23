import { expect, test } from './base';
import { readFileSync } from 'node:fs';
import { bmp, setUp } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');

// IM-4: a window keeps the keyboard. The page behind is inert (Tab stays in the window), and closing gives the focus
// back to the button the window came from.
test('Tab stays in a window, and closing it gives the focus back', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  const more = page.getByRole('button', { name: 'More', exact: true });
  await more.click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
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
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Plugins', exact: true }).click();
  const win = page.getByRole('dialog', { name: /Plugins/ });
  await expect(win).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true);
});

// KP-63: a window from the right-click menu gives the focus to no other open thing when it closes. It went to the
// first `aria-expanded="true"` on the page, often the timeline's bar, and Enter then folded the drawer.
test('a window from the right-click menu gives the focus to no open thing on the page', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  const script = '# Clip\n\n## 1 <!-- id: r1 -->\nDialogue:\nLook.\n\nFiles:\n- assets/a.bmp\n';
  await setUp(page, '#/Clip', { 'Clip/script.md': script, 'Clip/assets/a.bmp': 'base64:' + bmp(320, 180).toString('base64') });
  const bar = page.locator('.foldbar');
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
  await page.getByLabel('Dialogue, row 1').click(); // a click anywhere while the drawer is open
  await page.getByRole('group', { name: 'Images and files, row 1' }).locator('.shot').first().click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Edit picture' }).click();
  const win = page.getByRole('dialog', { name: /Edit a\.bmp/ });
  await expect(win).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(win).toBeHidden();
  await expect(page.locator('[aria-expanded="true"]:focus')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
});
