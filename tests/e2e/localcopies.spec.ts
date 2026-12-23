import { expect, test, type Page } from './base';
import { bmp, fakeFolder, readsDone, writeFile } from './folder';

// Copies of the open script's big files in the folder on this computer (LF-1c). The offer shows here (no skip), a
// copy starts 50 ms after its file is read, and anything from 1 KB is worth one.
const knobs = [{ name: 'tour-skipped', value: 'yes' }, { name: 'welcome-seen', value: 'yes' }, { name: 'helpers-met', value: 'dots row-keys wheel-zoom row-hold grip pencils speaker-list join' }, { name: 'settings-every', value: '50' }, { name: 'copies-after', value: '50' }, { name: 'copies-from', value: '1000' }];
test.use({ storageState: { cookies: [], origins: [{ origin: 'http://localhost:4173', localStorage: knobs }] } });

const script = (file: string) => `---\ntitle: Copies\nstatus: draft\n---\n\n## 1 <!-- id: aaaa1 -->\nDialogue:\nHello.\n\nFiles:\n- assets/${file}\n`;
const photo = 'base64:' + bmp(300, 200).toString('base64'); // about 180 KB
const FILES = { 'One/script.md': script('photo.bmp'), 'One/assets/photo.bmp': photo, 'Two/script.md': script('other.bmp'), 'Two/assets/other.bmp': photo };

// Every copy on this computer as "path of the file in the team's folder → its size", the copy's own name left out.
const kept = (page: Page) => page.evaluate(async () => {
  const found: Record<string, number> = {};
  const walk = async (dir: FileSystemDirectoryHandle, path: string) => {
    for await (const [name, entry] of (dir as unknown as { entries(): AsyncIterable<[string, FileSystemHandle]> }).entries()) {
      if (entry.kind === 'directory') await walk(entry as FileSystemDirectoryHandle, path ? `${path}/${name}` : name);
      else if (!name.endsWith('.crswap')) found[path] = (await (entry as FileSystemFileHandle).getFile()).size;
    }
  };
  try {
    await walk(await (await (await navigator.storage.getDirectory()).getDirectoryHandle('On this computer')).getDirectoryHandle('copies'), '');
  } catch {
    // No copies yet.
  }
  return found;
});
const copiesRead = (page: Page) => page.evaluate(() => (window as unknown as { sensors: { copiesRead(): number } }).sensors.copiesRead());

async function start(page: Page, files: Record<string, string> = FILES, local = true) {
  await fakeFolder(page, files);
  await page.goto('./');
  await page.getByLabel('Your name').fill('Sam');
  await page.getByRole('button', { name: 'Choose folder' }).click();
  await page.getByRole('button', { name: local ? 'Choose a folder…' : 'Skip for now' }).click();
  await expect(page.getByText('Video Scripts')).toBeVisible();
}

async function openScript(page: Page, name: string) {
  await page.goto(`./#/${name}`);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
}

async function openSettings(page: Page) {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  return page.getByRole('dialog', { name: 'Settings' });
}

test("an open script's picture is copied to this computer, and read from there the next time", async ({ page }) => {
  await start(page);
  // The list reads every script, and copies none of them.
  await readsDone(page); // a copy starts 50 ms after its file is read
  expect(await kept(page)).toEqual({});
  await openScript(page, 'One');
  await expect.poll(() => kept(page)).toEqual({ 'One/assets/photo.bmp': bmp(300, 200).length });
  // Opening it reads the whole photo again: from the copy now.
  const before = await copiesRead(page);
  await page.getByRole('button', { name: 'Open photo.bmp' }).click();
  await expect.poll(() => copiesRead(page)).toBeGreaterThan(before);
  expect(Object.keys(await kept(page))).toEqual(['One/assets/photo.bmp']);
});

test('a file changed in the team\'s folder is read from there, and copied again in place of the old copy', async ({ page }) => {
  await start(page);
  await openScript(page, 'One');
  await expect.poll(() => kept(page)).toEqual({ 'One/assets/photo.bmp': bmp(300, 200).length });
  // Changed outside the app, as from Explorer: another size, so the old copy is no longer its copy.
  await writeFile(page, 'One/assets/photo.bmp', 'x'.repeat(5000), { outside: true });
  await page.reload();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect.poll(() => kept(page)).toEqual({ 'One/assets/photo.bmp': 5000 });
});

test('Settings › This computer shows what the copies take, and Clear removes them', async ({ page }) => {
  await start(page);
  await openScript(page, 'One');
  await expect.poll(async () => Object.keys(await kept(page)).length).toBe(1);
  const window = await openSettings(page);
  await expect(window.getByText(/^\d+ KB of$/)).toBeVisible();
  await expect(window.getByLabel('Copies of scripts you open')).toHaveValue('10');
  await window.getByRole('button', { name: 'Clear' }).click();
  await expect.poll(() => kept(page)).toEqual({});
  await expect(window.getByRole('button', { name: 'Clear' })).toBeDisabled();
});

test('the top bar says how many files are still to copy, and stops when they are', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('copies-after', '1500')); // long enough to see the line
  await start(page);
  await openScript(page, 'One');
  await expect(page.getByRole('banner').getByText('Getting 1 new file…')).toBeVisible();
  await expect.poll(() => kept(page)).toEqual({ 'One/assets/photo.bmp': bmp(300, 200).length });
  await expect(page.getByRole('banner').getByText(/^Getting/)).toHaveCount(0);
});

test('at the limit the oldest copy goes, and a limit of 0 copies nothing', async ({ page }) => {
  // Room for one photo, not two.
  await page.addInitScript((bytes) => localStorage.getItem('copies-limit-gb') ?? localStorage.setItem('copies-limit-bytes', String(bytes)), bmp(300, 200).length + 1000);
  await start(page);
  await openScript(page, 'One');
  await expect.poll(() => kept(page)).toEqual({ 'One/assets/photo.bmp': bmp(300, 200).length });
  await openScript(page, 'Two');
  await expect.poll(() => kept(page)).toEqual({ 'Two/assets/other.bmp': bmp(300, 200).length });
  const window = await openSettings(page);
  await page.evaluate(() => localStorage.removeItem('copies-limit-bytes')); // from here the limit is the one in Settings
  // The limit's box looks like the section's other number box (its styles went missing once).
  expect((await window.getByLabel('Copies of scripts you open').boundingBox())!.height).toBe(44);
  await window.getByLabel('Copies of scripts you open').fill('0');
  await window.getByLabel('Copies of scripts you open').blur();
  await expect.poll(() => kept(page)).toEqual({});
  await page.keyboard.press('Escape');
  await openScript(page, 'One');
  await page.getByRole('button', { name: 'Open photo.bmp' }).click();
  await readsDone(page); // the photo is read, and a copy would have started 50 ms after
  expect(await kept(page)).toEqual({});
});

test('with no folder on this computer nothing is copied and files are read as before', async ({ page }) => {
  await start(page, FILES, false);
  await openScript(page, 'One');
  await page.getByRole('button', { name: 'Open photo.bmp' }).click();
  await readsDone(page); // the photo is read, and a copy would have started 50 ms after
  expect(await copiesRead(page)).toBe(0);
  expect(await kept(page)).toEqual({});
});
