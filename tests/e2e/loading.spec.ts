import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { readJsonFiles, setUp } from './folder';

// Loading signs (AP-75, mock-up "Loading signs" agreed by the user, 2026-12-07): where something is still being read
// or written, a spinner says so instead of "No open comments", a row with no take, or a blank screen. Reads here are
// held back on purpose: listing a folder or reading a file whose name is in `window.hold` waits until it is taken
// out, and a file being written waits while `window.holdWrites` is true.

const EXAMPLE = 'docs/example/Episode 03 - How Photosynthesis Works';
const example = readFileSync(`${EXAMPLE}/script.md`, 'utf8');
const id = (n: number) => example.match(new RegExp(`## ${n} <!-- id: (\\w+) -->`))![1];
const comment = (n: number, text: string): [string, string] => [`Episode 03/.studio/comments/20261110T09000${n}Z_c000000${n}.json`,
  JSON.stringify({ v: 1, id: `c000000${n}`, kind: 'comment', who: 'Ana', when: `2026-11-10T09:00:0${n}Z`, row: id(n), field: 'dialogue', quote: '', text })];
const FILES = {
  'Episode 03/script.md': example.replace('status: in review', 'status: draft'),
  'Episode 03/voice/row-k3f9a.json': readFileSync(`${EXAMPLE}/voice/row-k3f9a.json`, 'utf8'),
  ...Object.fromEntries([comment(1, 'Shorter?'), comment(2, 'A real leaf?')]),
};

async function holding(page: Page, names: string[]) {
  await page.addInitScript((names) => {
    const w = window as unknown as { hold: string[]; holdWrites: boolean };
    w.hold = names;
    w.holdWrites = false;
    const wait = async (held: () => boolean) => {
      while (held()) await new Promise((resolve) => setTimeout(resolve, 20));
    };
    const dirs = FileSystemDirectoryHandle.prototype as unknown as Record<string, (...a: unknown[]) => AsyncIterable<unknown>>;
    for (const name of ['keys', 'entries', 'values']) {
      const list = dirs[name];
      dirs[name] = function (this: FileSystemDirectoryHandle, ...a: unknown[]) {
        const all = list.apply(this, a);
        const folder = this.name;
        return (async function* () {
          await wait(() => w.hold.includes(folder));
          yield* all;
        })();
      };
    }
    const getFile = FileSystemFileHandle.prototype.getFile;
    FileSystemFileHandle.prototype.getFile = async function (this: FileSystemFileHandle) {
      await wait(() => w.hold.includes(this.name));
      return getFile.call(this);
    };
    const close = FileSystemWritableFileStream.prototype.close;
    FileSystemWritableFileStream.prototype.close = async function (this: FileSystemWritableFileStream) {
      await wait(() => w.holdWrites);
      return close.call(this);
    };
  }, names);
}
const release = (page: Page) => page.evaluate(() => ((window as unknown as { hold: string[] }).hold = []));

test('opening a script says so until script.md is read', async ({ page }) => {
  await holding(page, ['script.md']);
  await setUp(page, '#/Episode%2003', FILES);
  await expect(page.getByText('Opening the script…')).toBeVisible();
  await release(page);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(page.getByText('Opening the script…')).toHaveCount(0);
});

test('comments and takes still being read show a spinner, never "No open comments" or a row with no take', async ({ page }) => {
  await holding(page, ['comments', 'voice']);
  await setUp(page, '#/Episode%2003', FILES);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open comments, still reading them' })).toBeVisible();
  await page.getByRole('button', { name: 'Open comments, still reading them' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  await expect(panel.getByText('Reading comments…')).toBeVisible();
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'true');
  await expect(panel.getByText('No open comments.')).toHaveCount(0);
  await expect(page.getByText('Reading the take…').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Record row 1' })).toBeVisible(); // still recordable meanwhile

  await release(page);
  await expect(page.getByRole('button', { name: 'Comments · 2' })).toBeVisible();
  await expect(panel.getByText('Shorter?')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Record row 1 again' })).toBeVisible();
  await expect(page.getByText('Reading the take…')).toHaveCount(0);
  await expect(panel.getByText('Reading comments…')).toHaveCount(0);
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false');
});

test('the list says it is reading the scripts until the folder is listed', async ({ page }) => {
  await holding(page, ['Video Scripts']);
  await setUp(page, '', FILES);
  await expect(page.getByText('Reading the scripts…')).toBeVisible();
  await release(page);
  await expect(page.getByRole('link', { name: /How Photosynthesis Works/ })).toBeVisible();
  await expect(page.getByText('Reading the scripts…')).toHaveCount(0);
});

test('missing files are found on opening; History\'s tab turns while what is waiting is saved first', async ({ page }) => {
  await holding(page, []);
  const script = FILES['Episode 03/script.md'].replace('Files:\n', 'Files:\n- assets/gone.png\n');
  await setUp(page, '#/Episode%2003', { ...FILES, 'Episode 03/script.md': script });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  // No background check has run yet (the first is 5 s in here): the look on opening found it.
  await expect(page.getByLabel('1 missing')).toBeVisible({ timeout: 3000 });
  await expect(page.getByRole('button', { name: 'Record row 1 again' })).toBeVisible(); // all read

  // Something typed, so there is something to save (with nothing new, History opens at once, TS-2).
  await page.getByLabel('Dialogue, row 1').click();
  await page.keyboard.type(' More.');
  await page.evaluate(() => ((window as unknown as { hold: string[] }).hold = ['versions']));
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.getByTitle('Saving first, then opening it')).toBeVisible();
  await release(page);
  await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByTitle('Saving first, then opening it')).toHaveCount(0);
});

test('a comment being added says "Adding…" and can\'t be sent twice; a card\'s Resolve says "Resolving…"', async ({ page }) => {
  await holding(page, []);
  await setUp(page, '#/Episode%2003', FILES);
  await page.getByRole('button', { name: 'Review', exact: true }).click();
  const aside = page.getByRole('complementary', { name: 'Comments' });
  await expect(aside.getByText('Shorter?')).toBeVisible();

  await page.evaluate(() => ((window as unknown as { holdWrites: boolean }).holdWrites = true));
  await aside.getByRole('button', { name: 'Resolve' }).first().click();
  const resolving = aside.getByRole('button', { name: 'Resolving…' });
  await expect(resolving).toBeDisabled();
  await expect(aside.getByRole('button', { name: 'Put on hold' }).first()).toBeDisabled();
  await page.evaluate(() => ((window as unknown as { holdWrites: boolean }).holdWrites = false));
  await expect(resolving).toHaveCount(0);
  await expect(aside.getByText('Shorter?')).toHaveCount(0); // resolved, out of the open ones

  // A new comment: "Adding…" till it is written, and a second click sends nothing more.
  await expect.poll(() => page.getByLabel('Dialogue, row 1').evaluate((el) => {
    const node = [...el.childNodes].find((n) => n.textContent?.includes('tiny factory'));
    if (!node) return false;
    const at = node.textContent!.indexOf('tiny factory');
    const range = document.createRange();
    range.setStart(node.firstChild ?? node, at);
    range.setEnd(node.firstChild ?? node, at + 'tiny factory'.length);
    getSelection()!.removeAllRanges();
    getSelection()!.addRange(range);
    el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    return true;
  })).toBe(true);
  const form = page.getByRole('form', { name: 'New comment' });
  await form.getByRole('textbox', { name: 'Comment' }).fill('Too cute?');
  await page.evaluate(() => ((window as unknown as { holdWrites: boolean }).holdWrites = true));
  await form.getByRole('button', { name: 'Add comment' }).click();
  await expect(form.getByRole('button', { name: 'Adding…' })).toBeDisabled();
  await form.evaluate((f: HTMLFormElement) => f.requestSubmit()); // Ctrl+Enter or a second press
  await page.evaluate(() => ((window as unknown as { holdWrites: boolean }).holdWrites = false));
  await expect(aside.getByText('Too cute?')).toHaveCount(1);
  // The two comments, the resolve and this one; no second copy of it.
  await expect.poll(async () => (await readJsonFiles(page, 'Episode 03/.studio/comments')).length).toBe(4);
  await page.waitForTimeout(500); // a window: no second copy comes
  expect((await readJsonFiles<{ text?: string }>(page, 'Episode 03/.studio/comments')).filter((n) => n.text === 'Too cute?')).toHaveLength(1);
});
