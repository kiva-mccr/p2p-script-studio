// FX-2: saving survives a page closed at any step (the user asked for this to be robust).
import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { changeFile, listFiles, readFile, setUp, writeChange, writeFile } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const leaf = 'Slow push-in on a sunlit leaf.';
const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000);

async function open(page: Page, files: Record<string, string> = {}) {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example, ...files });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
}

test('a change file the keeper never folded in (closed first) is folded in by the next to open', async ({ page }) => {
  await open(page, Object.fromEntries([changeFile('Episode 03', 'Ana', example, example.replace(leaf, 'Ana’s shot.'), minutesAgo(10))]));
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Ana’s shot.');
  await expect.poll(() => readFile(page, SCRIPT)).toContain('Ana’s shot.');
});

test('a keeper closed after writing script.md but before its note: the changes aren’t asked about again', async ({ page, studio }) => {
  // Ana then Lee changed the same place; script.md already holds Lee's (the newer), but no note says so.
  const ana = example.replace(leaf, 'Ana’s shot.');
  const lee = ana.replace('Ana’s shot.', 'Lee’s shot.');
  await open(page, Object.fromEntries([
    [SCRIPT, lee],
    changeFile('Episode 03', 'Ana', example, ana, minutesAgo(10)),
    changeFile('Episode 03', 'Lee', ana, lee, minutesAgo(9)),
  ]));
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Lee’s shot.');
  await studio.settled(); // opening ends: comments and takes are read (AR-9a: it never did)
  await studio.checkRounds(); // a whole round of the check: no question comes
  await expect(page.getByRole('heading', { name: /both changed the same place/ })).toHaveCount(0);
  expect(await readFile(page, SCRIPT)).toContain('Lee’s shot.');
});

test('a change file still being written is skipped, and folded in once it is whole', async ({ page, studio }) => {
  await open(page);
  await writeFile(page, 'Episode 03/.studio/changes/20991231T000000000Z_aaaaaa_ana.json', '{"v":1,"id":"aa');
  await studio.checkRounds(); // a whole check: nothing breaks
  await expect(page.getByRole('status')).toHaveText('Saved');
  await writeChange(page, 'Episode 03', 'Ana', example, example.replace(leaf, 'Ana’s shot.'));
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Ana’s shot.', { timeout: 10000 });
});

test('typing not saved when the page closed is kept in the browser and saved next time', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('save-every', '60000'));
  await open(page);
  // Every write fails from here on, as if the folder were gone, so leaving can't save it either.
  await page.evaluate(() => {
    FileSystemFileHandle.prototype.createWritable = () => Promise.reject(new DOMException('Gone', 'NotFoundError'));
  });
  await page.getByLabel('Dialogue, row 1').fill('Typed just before closing.');
  // Kept in the browser a second after typing.
  await expect.poll(() => page.evaluate(() => Object.entries(localStorage).find(([k]) => k.startsWith('unsaved:'))?.[1] ?? '')).toContain('Typed just before closing.');
  await page.reload();
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('Typed just before closing.');
  await page.keyboard.press('Control+s');
  await expect(page.getByRole('status')).toHaveText('Saved', { timeout: 10000 });
  await expect.poll(() => readFile(page, SCRIPT)).toContain('Typed just before closing.');
});

// KP-16: the keeper clears change files from `.studio/changes/` once script.md holds them and they are over 2 minutes
// old. Never one it hasn't read (still being written), and never one newer than that (another computer may not have
// read it yet). A slip here would lose a teammate's save without a sound.
test('the keeper clears only change files it has read, that script.md holds and that are over 2 minutes old (KP-16)', async ({ page, studio }) => {
  const ana = example.replace(leaf, 'Ana’s shot.');
  const lee = ana.replace('Sun, water drop', 'Lee’s icons, water drop');
  const old = changeFile('Episode 03', 'Ana', example, ana, minutesAgo(10));
  const fresh = changeFile('Episode 03', 'Lee', ana, lee, minutesAgo(0.5));
  const half: [string, string] = [`Episode 03/.studio/changes/${minutesAgo(10).toISOString().replace(/[-:.]/g, '')}_bbbbbb_ben.json`, '{"v":1,"id":"bb'];
  const name = (f: [string, string]) => f[0].split('/').at(-1)!;
  await open(page, Object.fromEntries([old, fresh, half]));
  await expect(page.getByLabel('On screen, row 2')).toHaveValue(/^Lee’s icons/);
  await studio.settled();
  // script.md holds both changes before any file goes.
  await expect.poll(() => readFile(page, SCRIPT)).toContain('Lee’s icons');
  expect(await readFile(page, SCRIPT)).toContain('Ana’s shot.');
  await expect.poll(() => listFiles(page, 'Episode 03/.studio/changes')).not.toContain(name(old));
  await studio.checkRounds();
  const left = await listFiles(page, 'Episode 03/.studio/changes');
  expect(left).toContain(name(fresh)); // read, but only 30 s old
  expect(left).toContain(name(half)); // never read: still being written
  // Once whole, the half-written one is folded in like any other.
  await writeFile(page, half[0], changeFile('Episode 03', 'Ben', lee, lee.replace('Lee’s icons', 'Ben’s icons'))[1]);
  await expect(page.getByLabel('On screen, row 2')).toHaveValue(/^Ben’s icons/, { timeout: 15000 });
  await expect.poll(() => readFile(page, SCRIPT)).toContain('Ben’s icons');
});
