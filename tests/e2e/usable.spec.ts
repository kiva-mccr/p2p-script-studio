import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './base';
import { EXAMPLE, listFiles, setUp } from './folder';

// FT-1: a file that comes into the folder stays exactly as it is when the browser can show it; an iPhone's HEIC,
// which it can't, is saved as a JPEG. What a file is comes from what is inside it, never its name.
const HEIC = readFileSync(new URL('./fixtures/made-up.heic', import.meta.url)); // a made-up picture: red, green, blue
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const ASSETS = 'Episode 03/assets';

// A file of the stand-in folder: its bytes as base64.
const bytesOf = (page: Page, path: string) =>
  page.evaluate(async (path) => {
    let dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('Video Scripts');
    const parts = path.split('/');
    for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
    const bytes = new Uint8Array(await (await (await dir.getFileHandle(parts.at(-1)!)).getFile()).arrayBuffer());
    return btoa(String.fromCharCode(...bytes));
  }, path);
const isJpeg = (b64: string) => Buffer.from(b64, 'base64').subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));

async function choose(page: Page, files: { name: string; mimeType: string; buffer: Buffer }[]) {
  await page.getByLabel('Dialogue, row 1').hover();
  await page.getByRole('button', { name: '+ Add', exact: true }).first().click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose a file…' }).click();
  await (await chooser).setFiles(files);
}

test('Images and Files: a HEIC is saved as a JPEG and said so; a picture the browser shows is kept byte for byte', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': EXAMPLE });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await choose(page, [
    { name: 'IMG_0042.HEIC', mimeType: '', buffer: HEIC },
    { name: 'dot.png', mimeType: 'image/png', buffer: PNG },
  ]);
  await expect.poll(() => listFiles(page, ASSETS), { timeout: 20_000 }).toEqual(expect.arrayContaining(['IMG_0042.jpg', 'dot.png']));
  expect((await listFiles(page, ASSETS)).filter((name) => /heic/i.test(name))).toEqual([]);
  expect(isJpeg(await bytesOf(page, `${ASSETS}/IMG_0042.jpg`))).toBe(true);
  expect(await bytesOf(page, `${ASSETS}/dot.png`)).toBe(PNG.toString('base64')); // the original, untouched
  await expect(page.getByText("IMG_0042.HEIC is a HEIC photo, which browsers can't show, so it was saved as a JPEG (IMG_0042.jpg).")).toBeVisible();
  // The row uses the JPEG.
  await expect(page.getByRole('button', { name: /IMG_0042\.jpg/ }).first()).toBeVisible();
  // The same photo under a .jpg name is told by what is inside: converted too, found to be the same picture, and
  // so not copied again (AS-4). No HEIC bytes reach the folder under any name.
  const before = await listFiles(page, ASSETS);
  await choose(page, [{ name: 'mislabelled.jpg', mimeType: 'image/jpeg', buffer: HEIC }]);
  await expect(page.getByText('mislabelled.jpg is a HEIC photo')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('status', { name: /^Copying/ })).toHaveCount(0);
  expect(await listFiles(page, ASSETS)).toEqual(before);
});

test('a comment’s file: a HEIC is attached as a JPEG, with its picture showing', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': EXAMPLE });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Review/ }).click();
  await page.getByRole('button', { name: 'Comment on row 1' }).click();
  const form = page.getByRole('form', { name: 'New comment' });
  await form.locator('input[type=file]').setInputFiles([{ name: 'IMG_0043.heic', mimeType: 'image/heic', buffer: HEIC }]);
  const list = form.getByRole('list', { name: 'Attached files' });
  await expect(list.getByRole('listitem')).toContainText('IMG_0043.jpg', { timeout: 20_000 });
  await form.getByLabel('Comment', { exact: true }).fill('From my phone.');
  await form.getByRole('button', { name: 'Add comment' }).click();
  await expect(form).toHaveCount(0);
  const picture = page.getByRole('article', { name: /^Comment by/ }).getByRole('button', { name: 'Open IMG_0043.jpg' }).locator('img');
  await expect.poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(600);
});
