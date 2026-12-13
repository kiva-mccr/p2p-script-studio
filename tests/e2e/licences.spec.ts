import { expect, test } from './base';
import { SEALED_FILE } from '../../src/lib/sealedfile';

// The licences list (LI-1): ? › Licences shows every open-source piece the app ships, with its licence, on the
// website (licences.txt beside it) and in the sealed file (carried inside it).

test('Licences: the ? menu opens the list, with the pieces the plugin found and the ones added by hand', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Help and version' }).click();
  await page.getByRole('menuitem', { name: 'Licences' }).click();
  await expect(page).toHaveURL(/#licences$/);
  await expect(page.getByRole('heading', { name: 'Licences' })).toBeVisible();
  const list = page.locator('pre');
  await expect(list).toContainText('is open source under the MIT licence');
  await expect(list).toContainText('\nsvelte '); // from the page
  await expect(list).toContainText('\n@mediabunny/mp3-encoder '); // from a worker
  await expect(list).toContainText('\nLAME MP3 encoder 3.100\nLicence: LGPL-2.0-or-later'); // by hand
  await page.getByRole('button', { name: '← Back' }).click();
  await expect(page.getByRole('heading', { name: 'Open your scripts folder' })).toBeVisible();
});

test('Licences in the sealed app: the same list, carried inside the file', async ({ page }) => {
  await page.goto(`./${SEALED_FILE}`);
  await page.getByRole('button', { name: 'Help and version' }).click();
  await page.getByRole('menuitem', { name: 'Licences' }).click();
  await expect(page.locator('pre')).toContainText('\nmediabunny ');
  await expect(page.locator('pre')).toContainText('\nInter, the font');
});
