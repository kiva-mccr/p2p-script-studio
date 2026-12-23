import { expect, test, type Page } from './base';
import { exampleMenu, exampleTag } from './folder';

// The big example (BX-2): fetched from beside the website into this browser from Settings, one file at a time, then
// opened in place of the small one. Here the website's files are two small made-up ones.
const SCRIPT = '---\ntitle: How the Water Cycle Works\n---\n\n## 1 <!-- id: wc1aa -->\nDialogue:\nEvery drop of water has been on a journey.\n\nOn screen:\nThe planet.\n\nFiles:\n';
const LIST = { tag: 'big-example-test', files: [
  { path: 'Episode 07 - How the Water Cycle Works/script.md', bytes: SCRIPT.length },
  { path: 'CREDITS.md', bytes: 9 },
] };

async function website(page: Page, failFirst = false) {
  const asked: string[] = [];
  let failed = !failFirst;
  await page.route('**/big-example/files.json', (r) => r.fulfill({ json: LIST }));
  await page.route('**/big-example/big-example-test/*', (r) => {
    const n = r.request().url().split('/').at(-1)!;
    asked.push(n);
    if (n === '1' && !failed) return (failed = true), r.fulfill({ status: 500, body: '' });
    return r.fulfill({ body: n === '0' ? SCRIPT : '# Credits' });
  });
  return asked;
}

async function settings(page: Page) {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Big example', exact: true }).click();
}

test('the big example is fetched from Settings, picks up where it left off, opens, starts over, and can be removed', async ({ page }) => {
  const asked = await website(page, true);
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  await settings(page);
  await page.getByRole('button', { name: 'Get the big example' }).click();
  await expect(page.getByRole('alert')).toContainText("The big example couldn't be fetched");
  await page.getByRole('button', { name: 'Get the big example' }).click();
  // The second try fetches only the file the first one didn't get. It doesn't open by itself: Open breathes.
  const open = page.locator('#settings-big').getByRole('button', { name: 'Open', exact: true });
  await expect(open).toHaveClass(/breathe/);
  await expect(exampleTag(page).filter({ hasText: 'Big example' })).toBeHidden();
  expect(asked).toEqual(['0', '1', '1']);
  await open.click();
  await expect(exampleTag(page)).toHaveText('Big example');
  await page.getByText('How the Water Cycle Works').click();
  await expect(page.getByText('Every drop of water has been on a journey.')).toBeVisible();

  // Start over fetches it again, with Undo.
  await settings(page);
  await page.locator('#settings-big').getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByText('The big example is back as new.')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('The big example is back as new.')).toBeHidden();

  // A reload stays in it; Remove closes it and takes it out of this browser.
  await page.reload();
  await expect(exampleTag(page)).toHaveText('Big example');
  await settings(page);
  await expect(page.getByText('In this browser, open now.')).toBeVisible();
  await page.locator('#settings-big').getByRole('button', { name: 'Remove' }).click();
  await expect(exampleTag(page).filter({ hasText: 'Big example' })).toBeHidden();
  await expect.poll(() => page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    return root.getDirectoryHandle('Big example').then(() => 'there', () => 'gone');
  })).toBe('gone');
});

// The bug (2026-12-10): with the big example in this browser but not open, Start over showed nothing for minutes (it
// copies the old one for Undo and fetches it all again), and then opened it by itself.
test('Start over while the big example is closed shows its progress, stays in Settings, and offers Undo', async ({ page }) => {
  const asked = await website(page);
  let release: () => void = () => {};
  const held = new Promise<void>((r) => (release = r));
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  await settings(page);
  const section = page.locator('#settings-big');
  await section.getByRole('button', { name: 'Get the big example' }).click();
  await expect(section.getByRole('button', { name: 'Open', exact: true })).toBeVisible();
  // The big example's script is changed, so Undo has something to bring back.
  await page.evaluate(async () => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('Big example');
    const w = await (await dir.getFileHandle('CREDITS.md')).createWritable();
    await w.write('changed');
    await w.close();
  });
  await page.unroute('**/big-example/big-example-test/*');
  await page.route('**/big-example/big-example-test/*', async (r) => {
    asked.push(r.request().url().split('/').at(-1)!);
    await held;
    return r.fulfill({ body: r.request().url().endsWith('/0') ? SCRIPT : '# Credits' });
  });
  await section.getByRole('button', { name: 'Start over' }).click();
  await expect(section.getByText(/^Starting over/)).toBeVisible();
  await expect(section.getByRole('progressbar')).toBeVisible();
  release();
  await expect(section.getByText('Ready, as new.')).toBeVisible();
  await expect(section.getByRole('button', { name: 'Open', exact: true })).toHaveClass(/breathe/);
  await expect(exampleTag(page).filter({ hasText: 'Big example' })).toBeHidden();
  const credits = () => page.evaluate(async () => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('Big example');
    return (await (await dir.getFileHandle('CREDITS.md')).getFile()).text();
  }).catch(() => 'not there yet'); // Undo takes the new copy away, then puts the old one back
  expect(await credits()).toBe('# Credits');
  await section.getByRole('button', { name: 'Undo' }).click();
  await expect(section.getByRole('button', { name: 'Start over' })).toBeVisible();
  await expect.poll(credits).toBe('changed');
  await section.getByRole('button', { name: 'Open', exact: true }).click();
  await expect(exampleTag(page)).toHaveText('Big example');
});

// BX-16 (Kiva 2026-12-19): once the big example is all in this browser, See the example and the first screen's Try it
// with an example open it in place of the small one. Removed, or its folder gone, they open the small one again.
test('once the big example is in this browser, See the example and Open the example open it', async ({ page }) => {
  await website(page);
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  await settings(page);
  const section = page.locator('#settings-big');
  await section.getByRole('button', { name: 'Get the big example' }).click();
  await expect(section.getByRole('button', { name: 'Open', exact: true })).toBeVisible();
  await expect(exampleTag(page)).toHaveText('Example'); // getting it still doesn't jump into it
  await page.keyboard.press('Escape');
  await exampleMenu(page, 'Open your scripts folder');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await expect(exampleTag(page)).toHaveText('Big example');
  await expect(page.getByText('How the Water Cycle Works')).toBeVisible();

  // Its folder gone (the browser's storage cleared): the small one opens.
  await exampleMenu(page, 'Open your scripts folder');
  await page.evaluate(async () => (await navigator.storage.getDirectory()).removeEntry('Big example', { recursive: true }));
  await page.getByRole('button', { name: 'Open the example' }).click();
  await expect(exampleTag(page)).toHaveText('Example');
});
