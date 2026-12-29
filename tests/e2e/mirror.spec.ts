import { expect, test, type Page } from './base';
import { fakeFolder, writeFile } from './folder';

// The scripts opened here, kept in the folder on this computer (LF-2a): their text, comments and small files.
const knobs = [{ name: 'welcome-seen', value: 'yes' }, { name: 'helpers-met', value: 'dots row-keys wheel-zoom row-hold grip pencils speaker-list join' },
  { name: 'settings-every', value: '50' }, { name: 'mirror-after', value: '50' }, { name: 'save-every', value: '500' }, { name: 'alone-every', value: '1000' }];
test.use({ storageState: { cookies: [], origins: [{ origin: 'http://localhost:4173', localStorage: knobs }] } });

const script = (title: string) => `---\ntitle: ${title}\nstatus: draft\n---\n\n## 1 <!-- id: aaaa1 -->\nDialogue:\nHello.\n`;
const PERSON = '{"v":1,"id":"ab12cd34","name":"Ana","role":"","who":"Ana","when":"2026-11-13T10:15:00.000Z"}';
const FILES = { 'One/script.md': script('One'), 'One/assets/a.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>', 'Two/script.md': script('Two'),
  '.studio/people/20261113T101500Z_ab12cd34_x9y8z7w6.json': PERSON };

// What is kept, by path, but for the lists of what is kept.
const kept = (page: Page) => page.evaluate(async () => {
  const found: Record<string, string> = {};
  const walk = async (dir: FileSystemDirectoryHandle, at: string) => {
    for await (const entry of (dir as unknown as { values(): AsyncIterable<FileSystemHandle> }).values()) {
      if (entry.name === '.kept' || entry.name.endsWith('.crswap')) continue;
      if (entry.kind === 'directory') await walk(entry as FileSystemDirectoryHandle, `${at}${entry.name}/`);
      else found[at + entry.name] = await (await (entry as FileSystemFileHandle).getFile()).text();
    }
  };
  try {
    const here = await (await navigator.storage.getDirectory()).getDirectoryHandle('On this computer');
    await walk(await (await here.getDirectoryHandle('scripts')).getDirectoryHandle('Video Scripts'), '');
  } catch {
    // Nothing kept, or a file changing as it is read: asked again.
  }
  return found;
});

async function start(page: Page) {
  await fakeFolder(page, FILES);
  await page.goto('./');
  await page.getByLabel('Your name').fill('Sam');
  await page.getByRole('button', { name: 'Choose folder' }).click();
  await page.getByRole('button', { name: 'Choose a folder…' }).click();
  await expect(page.getByRole('link', { name: /One/ })).toBeVisible();
  await page.goto('./#/One');
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
}

test('an opened script is kept on this computer, and follows your edits and others’', async ({ page }) => {
  await start(page);
  await expect.poll(async () => (await kept(page))['One/script.md']).toContain('Hello.');
  await expect.poll(async () => Object.keys(await kept(page))).toContain('.studio/people/20261113T101500Z_ab12cd34_x9y8z7w6.json');
  const files = await kept(page);
  expect(files['One/assets/a.svg']).toBe(FILES['One/assets/a.svg']);
  expect(Object.keys(files).some((path) => path.startsWith('Two/') || path.includes('/editing/') || path.includes('/news/'))).toBe(false);

  await page.getByLabel('Dialogue, row 1').fill('Hello from here.');
  await expect.poll(async () => (await kept(page))['One/script.md'], { timeout: 10000 }).toContain('Hello from here.');
  const note = 'One/.studio/comments/20261228T100000Z_ana00001.json';
  await writeFile(page, note, JSON.stringify({ v: 1, id: 'ana00001', kind: 'comment', who: 'Ana', when: '2026-12-28T10:00:00Z', row: 'aaaa1', text: 'Nice.' }));
  await expect.poll(async () => (await kept(page))[note], { timeout: 15000 }).toContain('Nice.');
});

test('Clear in Settings removes the scripts kept here, and a limit of 0 keeps none', async ({ page }) => {
  await start(page);
  await expect.poll(async () => Object.keys(await kept(page))).toContain('One/script.md');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const window = page.getByRole('dialog', { name: 'Settings' });
  // No big files here: Clear is there for the text alone.
  await window.getByRole('button', { name: 'Clear' }).click();
  await expect.poll(() => kept(page)).toEqual({});
  await expect(window.getByRole('button', { name: 'Clear' })).toBeDisabled();
  await page.reload();
  await expect.poll(async () => Object.keys(await kept(page))).toContain('One/script.md');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const limit = window.getByLabel('Copies of scripts you open');
  await limit.fill('0');
  await limit.blur();
  await expect.poll(() => kept(page)).toEqual({});
});

test('a record still being written as a script opens is looked at again soon, not two minutes later (WL-7, drivedown.spec on CI)', async ({ page }) => {
  const RECORD = 'One/.studio/comments/20261110T090200Z_open0001.json';
  const upToDate = () => page.evaluate(async () => {
    try {
      let dir = await navigator.storage.getDirectory();
      for (const part of ['On this computer', 'scripts', 'Video Scripts', '.kept']) dir = await dir.getDirectoryHandle(part);
      return JSON.parse(await (await (await dir.getFileHandle('One.json')).getFile()).text()).when !== '';
    } catch {
      return null; // not looked at yet, or the list is being written
    }
  });
  await fakeFolder(page, { ...FILES, [RECORD]: '{"v":1,' });
  await page.goto('./');
  await page.getByLabel('Your name').fill('Sam');
  await page.getByRole('button', { name: 'Choose folder' }).click();
  await page.getByRole('button', { name: 'Choose a folder…' }).click();
  await page.goto('./#/One');
  await expect.poll(() => kept(page).then((files) => Object.keys(files))).toContain('One/script.md');
  await expect.poll(upToDate).toBe(false); // looked at in full, but for the record
  await writeFile(page, RECORD, '{"v":1,"id":"open0001","kind":"comment","who":"Ben","when":"2026-11-10T09:02:00Z","row":"aaaa1","field":"dialogue","quote":"","text":"Hi."}');
  await expect.poll(upToDate, { timeout: 10_000 }).toBe(true);
});
