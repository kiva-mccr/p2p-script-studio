import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { fakeFolder, setUp } from './folder';

// The folder on this computer (LF-1). Every other spec starts with its offer skipped (playwright.config.ts); here it shows.
test.use({ storageState: { cookies: [], origins: [{ origin: 'http://localhost:4173', localStorage: [{ name: 'tour-skipped', value: 'yes' }, { name: 'welcome-seen', value: 'yes' }, { name: 'helpers-met', value: 'dots row-keys wheel-zoom row-hold grip pencils speaker-list join' }, { name: 'settings-every', value: '50' }] }] } });

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const FILES = { 'Episode 03/script.md': example };

// settings.json in the stand-in for the folder on this computer, or null with none.
const settings = (page: Page) => page.evaluate(async () => {
  try {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('On this computer');
    return JSON.parse(await (await (await dir.getFileHandle('settings.json')).getFile()).text()).settings as Record<string, string>;
  } catch {
    return null;
  }
});

async function openSettings(page: Page) {
  await page.goto('./#/Episode%2003');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const window = page.getByRole('dialog', { name: 'Settings' });
  // Past You (ME-1, the team's): the foot says where this browser's own settings are kept.
  const computer = window.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: 'This computer' });
  await computer.click();
  await expect(computer).toHaveAttribute('aria-current', 'true');
  return window;
}

test('offered once after the first open; Skip for now goes on, and it is not offered again', async ({ page }) => {
  await setUp(page, '', FILES);
  await expect(page.getByRole('heading', { name: 'A folder on this computer (optional)' })).toBeVisible();
  await page.getByRole('button', { name: 'Skip for now' }).click();
  await expect(page.getByText('Video Scripts')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Video Scripts')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skip for now' })).toHaveCount(0);
  expect(await settings(page)).toBeNull();
});

test('a picked folder gets the settings, and each change after', async ({ page }) => {
  await setUp(page, '', FILES);
  await page.getByRole('button', { name: 'Choose a folder…' }).click();
  await expect(page.getByText('Video Scripts')).toBeVisible();
  await expect.poll(() => settings(page)).toMatchObject({ 'studio.name': 'Sam', 'tour-skipped': 'yes' });
  const window = await openSettings(page);
  await expect(window.getByText('Kept on this computer, in On this computer.')).toBeVisible();
  await expect(window.getByText(/^Kept there: your settings and shortcuts \(settings\.json\)/)).toBeVisible();
  // The folder's name is the person's: Feedback's Cover hides it (AP-65) both places it shows.
  await expect(window.locator('[data-hide]', { hasText: 'On this computer' })).toHaveCount(2);
  await window.getByLabel('Hide help text').check();
  await expect.poll(async () => (await settings(page))?.['hide-help']).toBe('on');
  // Not a setting: the script's own keys and the tests' knobs stay in the browser.
  expect(Object.keys((await settings(page))!).some((k) => /^(unsaved|seen|settings-every|local)/.test(k))).toBe(false);
});

test("the folder's settings win when the app opens, as after another browser changed one", async ({ page }) => {
  await setUp(page, '', FILES);
  await page.getByRole('button', { name: 'Choose a folder…' }).click();
  await expect.poll(() => settings(page)).not.toBeNull();
  await page.evaluate(async () => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('On this computer');
    const w = await (await dir.getFileHandle('settings.json')).createWritable();
    await w.write(JSON.stringify({ v: 1, when: new Date().toISOString(), settings: { 'hide-help': 'on', 'a-newer-setting': '1' } }));
    await w.close();
  });
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/help-off/);
  await expect(page.getByText('Video Scripts')).toBeVisible();
  // The settings the file had never held went in beside it, and the newer copy's key is kept.
  await expect.poll(() => settings(page)).toMatchObject({ 'hide-help': 'on', 'a-newer-setting': '1', 'studio.name': 'Sam' });
});

test("the team's folder can't be the folder on this computer", async ({ page }) => {
  await fakeFolder(page, FILES);
  await page.addInitScript(() => sessionStorage.setItem('test-pick-local', 'Video Scripts'));
  await page.goto('./');
  await page.getByLabel('Your name').fill('Sam');
  await page.getByRole('button', { name: 'Choose folder' }).click();
  await page.getByRole('button', { name: 'Choose a folder…' }).click();
  await expect(page.getByRole('alert')).toContainText("That's the team's folder, or a folder inside it.");
  await expect(page.getByRole('button', { name: 'Skip for now' })).toBeVisible();
});

test('Settings › This computer: choose it later, then stop using it', async ({ page }) => {
  await setUp(page, '', FILES);
  await page.getByRole('button', { name: 'Skip for now' }).click();
  const window = await openSettings(page);
  await expect(window.getByText('Kept in this browser only.')).toBeVisible();
  await window.getByRole('button', { name: 'Choose a folder…' }).click();
  await expect(window.getByRole('button', { name: 'Change folder…' })).toBeVisible();
  await expect.poll(() => settings(page)).toMatchObject({ 'studio.name': 'Sam' });
  await window.getByRole('button', { name: 'Stop using it' }).click();
  await expect(window.getByRole('button', { name: 'Choose a folder…' })).toBeVisible();
  await expect(window.getByText('Kept in this browser only.')).toBeVisible();
  // Its file stays, and the offer doesn't come back.
  await expect.poll(() => settings(page)).not.toBeNull(); // polled: one look can land while the file is being written
  await page.reload();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
});

test('when the browser wants its OK again and the first click was refused, Settings has Allow, and a change made meanwhile is written then', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { localOk: boolean };
    w.localOk = sessionStorage.getItem('test-local-ok') !== 'no';
    const proto = FileSystemHandle.prototype as unknown as Record<string, (this: FileSystemHandle, o: unknown) => Promise<string>>;
    const local = (h: FileSystemHandle) => h.name === 'On this computer';
    proto.queryPermission = async function () { return local(this) && !w.localOk ? 'prompt' : 'granted'; };
    // The first ask (the first click in the app, after the restart) is refused; Settings' Allow is the second.
    let asks = 0;
    proto.requestPermission = async function () { if (!local(this)) return 'granted'; return (w.localOk = w.localOk || ++asks > 1) ? 'granted' : 'denied'; };
  });
  await setUp(page, '', FILES);
  await page.getByRole('button', { name: 'Choose a folder…' }).click();
  await expect.poll(() => settings(page)).not.toBeNull();
  await page.evaluate(() => sessionStorage.setItem('test-local-ok', 'no'));
  await page.reload();
  const window = await openSettings(page);
  await expect(window.getByText('The browser asks once more before using it.')).toBeVisible();
  await window.getByLabel('Hide help text').check();
  await window.getByRole('button', { name: 'Allow' }).click();
  await expect(window.getByText(/^Kept there: your settings and shortcuts \(settings\.json\)/)).toBeVisible();
  await expect.poll(async () => (await settings(page))?.['hide-help']).toBe('on');
});

test("Welcome back's one click gets the OK for both folders, as a browser that counts a click for one answer needs", async ({ page }) => {
  await setUp(page, '', FILES);
  await page.getByRole('button', { name: 'Choose a folder…' }).click();
  await expect.poll(() => settings(page)).not.toBeNull();
  // After a restart both folders want the OK again. An ask is taken only while the click still counts: from the click
  // until the first answer is given.
  await page.addInitScript(() => {
    let counts = false;
    const ok = new Set<string>();
    addEventListener('click', () => (counts = true), true);
    const proto = FileSystemHandle.prototype as unknown as Record<string, (this: FileSystemHandle, o: unknown) => Promise<string>>;
    proto.queryPermission = async function () { return ok.has(this.name) || !['Video Scripts', 'On this computer'].includes(this.name) ? 'granted' : 'prompt'; };
    proto.requestPermission = function () {
      if (!counts) return Promise.reject(new DOMException('User activation is required to request permissions.', 'SecurityError'));
      return new Promise((done) => setTimeout(() => { counts = false; ok.add(this.name); done('granted'); }, 50));
    };
  });
  await page.reload();
  await page.getByRole('button', { name: 'Open Video Scripts' }).click();
  await expect(page.getByRole('button', { name: 'Change folder' })).toBeVisible();
  const window = await openSettings(page);
  await expect(window.getByText(/^Kept there: your settings and shortcuts \(settings\.json\)/)).toBeVisible();
  await expect(window.getByRole('button', { name: 'Allow' })).toHaveCount(0);
});

test('with no Welcome back, the first click in the app asks for the folder on this computer, once', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { localOk: boolean; asks: number; answer: string };
    w.localOk = sessionStorage.getItem('test-local-ok') !== 'no';
    w.asks = 0;
    w.answer = sessionStorage.getItem('test-local-answer') ?? 'granted';
    const proto = FileSystemHandle.prototype as unknown as Record<string, (this: FileSystemHandle, o: unknown) => Promise<string>>;
    const local = (h: FileSystemHandle) => h.name === 'On this computer';
    proto.queryPermission = async function () { return local(this) && !w.localOk ? 'prompt' : 'granted'; };
    proto.requestPermission = async function () { if (local(this)) { w.asks++; w.localOk = w.answer === 'granted'; return w.answer; } return 'granted'; };
  });
  const asks = () => page.evaluate(() => (window as unknown as { asks: number }).asks);
  await setUp(page, '', FILES);
  await page.getByRole('button', { name: 'Choose a folder…' }).click();
  await expect.poll(() => settings(page)).not.toBeNull();
  // After a restart the team's folder opens by itself; this computer's wants its OK, and the person says no.
  await page.evaluate(() => (sessionStorage.setItem('test-local-ok', 'no'), sessionStorage.setItem('test-local-answer', 'denied')));
  await page.reload();
  await expect(page.getByText('How Photosynthesis Works')).toBeVisible();
  expect(await asks()).toBe(0);
  await page.getByText('How Photosynthesis Works').click();
  await expect.poll(asks).toBe(1);
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Allow' })).toBeVisible();
  expect(await asks()).toBe(1); // refused: not asked again on later clicks
  // Next visit, the person says yes: the first click is enough, and Settings has no Allow.
  await page.evaluate(() => sessionStorage.setItem('test-local-answer', 'granted'));
  await page.reload();
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(page.getByRole('dialog', { name: 'Settings' }).getByText(/^Kept there: your settings and shortcuts \(settings\.json\)/)).toBeVisible();
  expect(await asks()).toBe(1);
});
