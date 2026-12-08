import type { Page } from '@playwright/test';
import { expect, test } from './base';
import { SEALED_FILE, updateFileName } from '../../src/lib/sealedfile';
import { UPDATE_LINK } from '../../src/lib/selfupdate';

// Update the sealed app from inside it (SE-13). The sealed file is served from the test site (a folder can't be picked
// on file://, and Chrome's Save and Open windows can't be clicked in a test): they are swapped for files in the
// browser's private storage, standing in for the app's own file and the downloaded copy in Downloads.
const DEV = '<meta name="sealed-build" content="dev" />';
const NEW = `<!doctype html><html><head>${DEV}</head><body>The new version</body></html>`;

async function fakeFiles(page: Page, files: Record<string, string>) {
  await page.addInitScript((files) => {
    const w = window as unknown as Record<string, unknown>;
    const handle = async (path: string, create = false) => {
      const parts = path.split('/');
      let dir = await navigator.storage.getDirectory();
      for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create: true });
      const h = await dir.getFileHandle(parts.at(-1)!, { create });
      (h as unknown as { path: string }).path = path;
      return h;
    };
    if (!sessionStorage.getItem('test-seeded')) {
      sessionStorage.setItem('test-seeded', '1');
      w.testReady = (async () => {
        for (const [path, text] of Object.entries(files)) {
          const writable = await (await handle(path, true)).createWritable();
          await writable.write(text);
          await writable.close();
        }
      })();
    }
    // Chrome's Save window: the file named in sessionStorage 'test-save-as' (the app's own file unless a test says).
    w.showSaveFilePicker = async () => handle(sessionStorage.getItem('test-save-as') ?? 'p2p-script-studio-sealed.html', true);
    w.showOpenFilePicker = async () => [await handle('Downloads/p2p-script-studio-sealed.html')];
    // Test Chromium crashes reading a file handle back from IndexedDB (tests/e2e/folder.ts): kept by path instead.
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      if (value instanceof FileSystemFileHandle) value = `test-file:${(value as unknown as { path: string }).path}`;
      return put.call(this, value, key);
    };
    const get = IDBObjectStore.prototype.get;
    IDBObjectStore.prototype.get = function (key: IDBValidKey) {
      const request = get.call(this, key);
      if (key !== 'self' && key !== 'download') return request;
      const fake = { result: undefined as unknown, error: null, onsuccess: null as null | (() => void), onerror: null };
      request.addEventListener('success', async () => {
        const kept = request.result;
        fake.result = typeof kept === 'string' && kept.startsWith('test-file:') ? await handle(kept.slice(10)).catch(() => undefined) : kept;
        fake.onsuccess?.();
      });
      return fake as unknown as IDBRequest;
    };
  }, files);
}

const read = (page: Page, path: string) =>
  page.evaluate(async (path) => {
    let dir = await navigator.storage.getDirectory();
    const parts = path.split('/');
    for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
    return (await (await dir.getFileHandle(parts.at(-1)!)).getFile()).text();
  }, path);

async function openUpdate(page: Page) {
  await page.goto(`./${SEALED_FILE}`);
  await page.evaluate(() => (window as unknown as { testReady?: Promise<void> }).testReady);
  await page.getByRole('button', { name: 'Help and version' }).click();
  await page.getByRole('menuitem', { name: 'Update…' }).click();
  return page.getByRole('dialog', { name: 'Update the sealed app' });
}

test('Update…: copy the link, choose the download, put it in place, reload, remove the download', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await fakeFiles(page, { 'p2p-script-studio-sealed.html': `<!doctype html><html><head>${DEV}</head><body>The old version</body></html>`, 'Downloads/p2p-script-studio-sealed.html': NEW });
  const update = await openUpdate(page);
  await expect(update.getByText('This is a dev build.', { exact: false })).toBeVisible();
  await expect(update.getByText(/Windows' Save window opens/)).toBeVisible(); // nothing remembered yet
  await expect(update.getByRole('button', { name: 'Put it in place of this one…' })).toBeDisabled();

  await update.getByRole('button', { name: 'Copy' }).click();
  await expect(update.getByText('Copied. Paste it into a Chrome or Edge tab.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(UPDATE_LINK);

  await update.getByRole('button', { name: 'Choose…' }).click();
  await expect(update.getByText("✓ It's the sealed P2P Script Studio")).toBeVisible();
  await expect(update.getByText(/Its version can't be compared/)).toBeVisible(); // a dev build against a dev build
  await expect(update.getByText(/Fingerprint [0-9A-F]{4}…[0-9A-F]{4}/)).toBeVisible();

  await update.getByRole('button', { name: 'Put it in place of this one…' }).click();
  await page.waitForEvent('load');
  expect(await read(page, 'p2p-script-studio-sealed.html')).toBe(NEW);
  const card = page.getByRole('status', { name: 'Update' });
  await expect(card.getByText('Updated to a dev build')).toBeVisible();
  await card.getByRole('button', { name: 'Remove the downloaded copy' }).click();
  await expect(card.getByText('The downloaded copy is removed.')).toBeVisible();
  await expect.poll(() => read(page, 'Downloads/p2p-script-studio-sealed.html').then(() => 'there', () => 'gone')).toBe('gone');
  await card.getByRole('button', { name: 'Close' }).click();
  await expect(card).toHaveCount(0);

  // The next update: the app's own file is remembered, so it's Chrome's Allow and no Save window.
  await page.getByRole('button', { name: 'Help and version' }).click();
  await page.getByRole('menuitem', { name: 'Update…' }).click();
  await expect(page.getByText(/click Allow/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole('status', { name: 'Update' })).toHaveCount(0); // the card shows once
});

test('Update… refuses a file that is not the sealed app, and a place that is not this app\'s file', async ({ page }) => {
  await fakeFiles(page, {
    'p2p-script-studio-sealed.html': `<html><head>${DEV}</head></html>`,
    'notes.html': '<p>My notes</p>',
    'Old/p2p-script-studio-sealed.html': '<html><head><meta name="sealed-build" content="380 2026-12-01T10:00:00Z" /></head></html>',
    'Downloads/p2p-script-studio-sealed.html': NEW,
  });
  const update = await openUpdate(page);
  const drop = (name: string, text: string) =>
    update.getByRole('region', { name: 'The new version' }).evaluate((el, [name, text]) => {
      const data = new DataTransfer();
      data.items.add(new File([text], name, { type: 'text/html' }));
      el.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
    }, [name, text]);

  await drop('notes.txt', 'Just notes');
  await expect(update.getByRole('alert')).toHaveText(/notes.txt isn't the sealed P2P Script Studio/);
  await expect(update.getByRole('button', { name: 'Put it in place of this one…' })).toBeDisabled();
  await drop('p2p-script-studio-sealed.html', NEW);
  await expect(update.getByText("✓ It's the sealed P2P Script Studio")).toBeVisible();

  const placeAt = async (path: string, problem: RegExp) => {
    await page.evaluate((path) => sessionStorage.setItem('test-save-as', path), path);
    await update.getByRole('button', { name: 'Put it in place of this one…' }).click();
    await expect(update.getByRole('alert')).toHaveText(problem);
  };
  await placeAt('notes.html', /That's notes.html, not this app's file \(p2p-script-studio-sealed.html\)/);
  expect(await read(page, 'notes.html')).toBe('<p>My notes</p>');
  await placeAt('Old/p2p-script-studio-sealed.html', /isn't the app open in this tab/); // another version's copy
  expect(await read(page, 'Old/p2p-script-studio-sealed.html')).toContain('380 2026-12-01');
  await placeAt('Fresh.html', /That's Fresh.html/);
  await expect.poll(() => read(page, 'Fresh.html').then(() => 'there', () => 'gone')).toBe('gone'); // the empty file Save made is taken away
  expect(await read(page, 'p2p-script-studio-sealed.html')).not.toBe(NEW);

  await update.getByRole('button', { name: 'Cancel' }).click();
  await expect(update).toHaveCount(0);
});

test('the website has no Update… (it updates itself)', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Help and version' }).click();
  await expect(page.getByRole('menuitem', { name: 'Download sealed' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Update…' })).toHaveCount(0);
});

test("Update's link opens Download sealed with the download named for the update", async ({ page }) => {
  await page.goto('./' + new URL(UPDATE_LINK).hash);
  await expect(page.getByRole('heading', { name: 'Download the sealed app' })).toBeVisible();
  await expect(page.getByText(/For your update: this download is named/)).toBeVisible();
  // A test build has no version, so its name is the plain one; a live build's is p2p-script-studio-sealed-<date>-pr<n>.html.
  await expect(page.getByRole('link', { name: 'Download the app' })).toHaveAttribute('download', updateFileName(null));
  await page.goto('./#download-sealed');
  await expect(page.getByText(/For your update/)).toHaveCount(0);
});
