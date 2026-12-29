import { expect, test, type Page } from './base';
import { fakeFolder } from './folder';

// The drive goes down and comes back (LF-2b, LF-2c): the scripts opened here stay open, and edits go back to it.
const knobs = { 'welcome-seen': 'yes', 'helpers-met': 'dots row-keys wheel-zoom row-hold grip pencils speaker-list join', 'settings-every': '50',
  'mirror-after': '50', 'save-every': '300', 'alone-every': '1000', 'check-for': '1500', 'drive-every': '300', 'drive-quiet': '300' };
test.use({ storageState: { cookies: [], origins: [{ origin: 'http://localhost:4173', localStorage: Object.entries(knobs).map(([name, value]) => ({ name, value })) }] } });

const script = (title: string, screen = 'A leaf.') => `---\ntitle: ${title}\nstatus: draft\n---\n\n## 1 <!-- id: aaaa1 -->\nDialogue:\nHello.\n\nOn screen:\n${screen}\n`;
const FILES = { 'One/script.md': script('One'), 'Two/script.md': script('Two') };

// Every call on the team's folder, or on anything found in it, fails while `drive-down` is set, as on a network drive
// that is gone. `teamFile` reads or writes a file there all the same: a teammate's computer.
async function breakable(page: Page) {
  await page.addInitScript(() => {
    const D = FileSystemDirectoryHandle.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
    const F = FileSystemFileHandle.prototype as unknown as Record<string, (...a: unknown[]) => unknown>;
    const theirs = new WeakSet<object>();
    const down = (handle: object) => theirs.has(handle) && localStorage.getItem('drive-down') === 'yes';
    const gone = () => new DOMException('A requested file or directory could not be found at the time an operation was processed.', 'NotFoundError');
    const raw = { dir: D.getDirectoryHandle, file: D.getFileHandle, get: F.getFile, write: F.createWritable };
    let root: object | undefined;
    const top = navigator.storage.getDirectory.bind(navigator.storage);
    navigator.storage.getDirectory = async () => (root = await top()) as FileSystemDirectoryHandle;
    // `hang`: no answer at all until the drive is back, and then to all that was asked meanwhile.
    const hung = async (handle: object) => {
      while (theirs.has(handle) && localStorage.getItem('drive-down') === 'hang') await new Promise((r) => setTimeout(r, 50));
    };
    for (const name of ['getDirectoryHandle', 'getFileHandle', 'removeEntry']) {
      const orig = D[name];
      D[name] = async function (this: object, ...args: unknown[]) {
        await hung(this);
        if (down(this)) throw gone();
        const found = await orig.apply(this, args);
        if (found && (theirs.has(this) || (this === root && args[0] === 'Video Scripts'))) theirs.add(found as object);
        return found;
      };
    }
    const values = D.values as unknown as (this: object) => AsyncGenerator<object>;
    (D as unknown as { values: typeof values }).values = async function* (this: object) {
      await hung(this);
      if (down(this)) throw gone();
      for await (const entry of values.call(this)) {
        if (theirs.has(this)) theirs.add(entry);
        yield entry;
      }
    };
    for (const name of ['getFile', 'createWritable']) {
      const orig = F[name];
      F[name] = async function (this: object, ...args: unknown[]) {
        await hung(this);
        if (down(this)) throw gone();
        return orig.apply(this, args);
      };
    }
    (window as unknown as { teamFile: unknown }).teamFile = async (path: string, text?: string) => {
      const parts = ['Video Scripts', ...path.split('/')];
      let dir = (await top()) as unknown as object;
      for (const part of parts.slice(0, -1)) dir = (await raw.dir.call(dir, part, { create: true })) as object;
      const file = (await raw.file.call(dir, parts.at(-1), { create: text !== undefined })) as object;
      if (text === undefined) return ((await raw.get.call(file)) as File).text();
      const w = (await raw.write.call(file)) as FileSystemWritableFileStream;
      await w.write(text);
      await w.close();
    };
  });
}
const teamFile = (page: Page, path: string, text?: string) =>
  page.evaluate(([path, text]) => (window as unknown as { teamFile: (p: string, t?: string) => Promise<string> }).teamFile(path!, text), [path, text] as const);
const drive = (page: Page, to: 'down' | 'hang' | 'up') => page.evaluate((to) => localStorage.setItem('drive-down', { down: 'yes', hang: 'hang', up: '' }[to]), to);

// Whether script One, as the team's folder has it now, is kept here.
const kept = (page: Page) => page.evaluate(async () => {
  try {
    let dir = await navigator.storage.getDirectory();
    for (const part of ['On this computer', 'scripts', 'Video Scripts', '.kept']) dir = await dir.getDirectoryHandle(part);
    return JSON.parse(await (await (await dir.getFileHandle('One.json')).getFile()).text()).when !== '';
  } catch {
    return false;
  }
});

async function start(page: Page, files: Record<string, string> = {}, local = true) {
  if (!local) await page.addInitScript(() => localStorage.setItem('local-folder', 'skipped'));
  await fakeFolder(page, { ...FILES, ...files });
  await breakable(page);
  await page.goto('./');
  await page.getByLabel('Your name').fill('Sam');
  await page.getByRole('button', { name: 'Choose folder' }).click();
  if (local) await page.getByRole('button', { name: 'Choose a folder…' }).click();
  await expect(page.getByRole('link', { name: /One/ })).toBeVisible();
  await page.goto('./#/One');
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  if (local) await expect.poll(() => kept(page)).toBe(true);
}
const status = (page: Page) => page.locator('[data-tour=saved]');
const AWAY = /The drive can't be reached, so you're working from this computer/;

test('the drive goes while you write: you carry on here, and your edits join a teammate’s when it is back', async ({ page }) => {
  await start(page);
  await drive(page, 'down');
  await page.getByLabel('Dialogue, row 1').fill('Hello from the train.');
  await expect(status(page)).toHaveText('Saved on this computer', { timeout: 20000 });
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('Hello from the train.');
  expect(await teamFile(page, 'One/script.md')).toContain('Hello.');

  await page.goto('./#/');
  await expect(page.getByText(AWAY)).toBeVisible();
  await expect(page.getByRole('link', { name: /One/ })).toBeVisible();
  await expect(page.locator('.row', { hasText: 'Two' })).toContainText('Not on this computer');
  await expect(page.getByRole('link', { name: /Two/ })).toHaveCount(0);

  await teamFile(page, 'One/script.md', script('One', 'A leaf, from Ana.'));
  await drive(page, 'up');
  await expect(page.getByText('The drive is back. Your edit was sent.')).toBeVisible({ timeout: 20000 });
  const text = await teamFile(page, 'One/script.md');
  expect(text).toContain('Hello from the train.');
  expect(text).toContain('A leaf, from Ana.');
  await expect(page.getByRole('link', { name: /Two/ })).toBeVisible();
  await page.goto('./#/One');
  await expect(status(page)).toHaveText('Saved');
});

test('the app opens with the drive down; edits left when it closed are sent the next time', async ({ page }) => {
  await start(page);
  await drive(page, 'down');
  await page.goto('./#/');
  await page.reload();
  await expect(page.getByText(AWAY)).toBeVisible({ timeout: 20000 });
  await page.getByRole('link', { name: /One/ }).click();
  await page.getByLabel('Dialogue, row 1').fill('Hello from the train.');
  await expect(status(page)).toHaveText('Saved on this computer');
  await page.goto('about:blank');
  await page.goto('./');
  await expect(page.getByText(AWAY)).toBeVisible({ timeout: 20000 });
  await page.evaluate(() => (localStorage.setItem('drive-down', ''), location.reload()));
  await expect(page.getByText('The drive is back. Your edit was sent.')).toBeVisible({ timeout: 20000 });
  expect(await teamFile(page, 'One/script.md')).toContain('Hello from the train.');
});

test('the same place changed by two people is asked about, not picked', async ({ page }) => {
  await start(page);
  await drive(page, 'down');
  await page.getByLabel('Dialogue, row 1').fill('Hello from me.');
  await expect(status(page)).toHaveText('Saved on this computer', { timeout: 20000 });
  await page.goto('./#/');
  await teamFile(page, 'One/script.md', script('One').replace('Hello.', 'Hello from Ana.'));
  await drive(page, 'up');
  await expect(page.getByText(/You and someone else changed the same place in/)).toBeVisible({ timeout: 20000 });
  expect(await teamFile(page, 'One/script.md')).toContain('Hello from Ana.');
  await page.getByRole('main').getByRole('link', { name: 'One', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'You and someone else changed the same place while the drive was down' })).toBeVisible();
  await expect(page.getByText('Hello from me.')).toBeVisible();
  await page.getByRole('radio', { name: /Yours/ }).or(page.getByRole('button', { name: /Yours/ })).first().click();
  await page.getByRole('button', { name: /^Save/ }).click();
  // Read as it is being replaced, it is missing for a moment.
  await expect.poll(() => teamFile(page, 'One/script.md').catch(() => '')).toContain('Hello from me.');
});

// The published video's page (KP-119): video.md has no History, so nothing on it can be changed in an outage.
const LOCKED = /The drive can't be reached, so the video's page can't be changed until it is back/;
const VIDEO = 'One/video.md';
const videoText = (title: string) => `---\ntitle: ${title}\nlink: https://videos.example/a\n---\n\nHow leaves eat.\n`;
const titleBox = (page: Page) => page.getByRole('textbox', { name: 'Title', exact: true });
async function openVideo(page: Page) {
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Published video' }).click();
}

test('the published video’s page is locked while the drive is down, and says why', async ({ page }) => {
  await start(page, { [VIDEO]: videoText('Leaves') });
  await drive(page, 'down');
  await page.goto('./#/');
  await expect(page.getByText(AWAY)).toBeVisible({ timeout: 20000 });
  await page.getByRole('link', { name: /One/ }).click();
  await openVideo(page);
  await expect(page.getByText(LOCKED)).toBeVisible();
  await expect(page.getByText('for everyone, as you type')).toHaveCount(0);
  await expect(titleBox(page)).toHaveValue('Leaves');
  await expect(titleBox(page)).toBeDisabled();
  await expect(page.getByRole('textbox', { name: 'Description' })).toBeDisabled();
  await expect(page.getByRole('textbox', { name: /Link to the video/ })).toBeDisabled();
  for (const name of ['Publish', 'Choose…', 'Add chapters from the sections']) await expect(page.getByRole('button', { name, exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Copy the title' })).toBeEnabled();
  // Back: it unlocks by itself, on the same page, with what a teammate wrote.
  await teamFile(page, VIDEO, videoText('Leaves, from Ana'));
  await drive(page, 'up');
  await expect(titleBox(page)).toBeEnabled({ timeout: 20000 });
  await expect(titleBox(page)).toHaveValue('Leaves, from Ana');
});

test('a published script can’t be unpublished while the drive is down', async ({ page }) => {
  await start(page, { 'One/script.md': script('One').replace('draft', 'published'), [VIDEO]: videoText('Leaves') });
  await drive(page, 'down');
  await page.goto('./#/');
  await expect(page.getByText(AWAY)).toBeVisible({ timeout: 20000 });
  await page.getByRole('link', { name: /One/ }).click();
  await page.getByRole('button', { name: 'Unpublish to edit' }).click();
  await expect(page.getByText("The drive can't be reached. Unpublishing waits until it is back.")).toBeVisible();
});

test('a title typed as the drive goes is kept, the page locks, and it is saved when the drive is back', async ({ page }) => {
  await start(page, { [VIDEO]: videoText('Leaves') });
  await openVideo(page);
  await expect(titleBox(page)).toHaveValue('Leaves');
  await drive(page, 'down');
  await titleBox(page).fill('Leaves, mine');
  await expect(page.getByText(LOCKED)).toContainText('Your last change is kept and is saved then.', { timeout: 20000 });
  await expect(titleBox(page)).toHaveValue('Leaves, mine');
  await expect(titleBox(page)).toBeDisabled();
  await drive(page, 'up');
  await expect(titleBox(page)).toBeEnabled({ timeout: 20000 });
  await expect(titleBox(page)).toHaveValue('Leaves, mine');
  expect(await teamFile(page, VIDEO)).toBe(videoText('Leaves, mine'));
});

for (const local of [true, false]) {
  test(`a teammate changed the title meanwhile: theirs stays and yours is there to copy (${local ? 'scripts kept here' : 'no folder on this computer'})`, async ({ page }) => {
    await start(page, { [VIDEO]: videoText('Leaves') }, local);
    await openVideo(page);
    await expect(titleBox(page)).toHaveValue('Leaves');
    await drive(page, 'down');
    await titleBox(page).fill('Leaves, mine');
    await expect(page.getByText(LOCKED)).toContainText('Your last change is kept', { timeout: 20000 });
    await teamFile(page, VIDEO, videoText('Leaves, from Ana'));
    await drive(page, 'up');
    await expect(titleBox(page)).toBeEnabled({ timeout: 20000 });
    await expect(titleBox(page)).toHaveValue('Leaves, from Ana');
    await expect(page.getByText('Someone else changed the title while yours couldn’t be saved'.replace('’', "'"))).toContainText('Leaves, mine');
    expect(await teamFile(page, VIDEO)).toBe(videoText('Leaves, from Ana'));
    await page.getByRole('button', { name: 'Dismiss' }).click();
    await expect(page.getByText('Leaves, mine')).toHaveCount(0);
  });
}

for (const local of [true, false]) {
  test(`a drive that hangs and answers late writes nothing old over a teammate’s title, and the page saves again (${local ? 'scripts kept here' : 'no folder on this computer'})`, async ({ page }) => {
    await page.addInitScript(() => (localStorage.setItem('video-slow', '500'), localStorage.setItem('video-answer', '1000')));
    await start(page, { [VIDEO]: videoText('Leaves') }, local);
    await openVideo(page);
    await expect(titleBox(page)).toHaveValue('Leaves');
    await drive(page, 'hang');
    await titleBox(page).fill('Leaves, mine');
    await expect(page.getByText(LOCKED)).toContainText('Your last change is kept', { timeout: 30000 });
    await teamFile(page, VIDEO, videoText('Leaves, from Ana'));
    await drive(page, 'up');
    await expect(titleBox(page)).toBeEnabled({ timeout: 30000 });
    await expect(titleBox(page)).toHaveValue('Leaves, from Ana');
    await expect(page.getByText(/^Someone else changed the title/)).toContainText('Leaves, mine');
    expect(await teamFile(page, VIDEO)).toBe(videoText('Leaves, from Ana'));
    await titleBox(page).fill('Leaves, together');
    await expect.poll(() => teamFile(page, VIDEO).catch(() => ''), { timeout: 15000 }).toBe(videoText('Leaves, together'));
    await expect(page.getByText('for everyone, as you type')).toBeVisible();
  });
}
