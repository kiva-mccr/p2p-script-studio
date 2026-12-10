import { expect, test, type Page } from './base';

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
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Big example', exact: true }).click();
}

test('the big example is fetched from Settings, picks up where it left off, opens, starts over, and can be removed', async ({ page }) => {
  const asked = await website(page, true);
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').click();
  await settings(page);
  await page.getByRole('button', { name: 'Open the big example' }).click();
  await expect(page.getByRole('alert')).toContainText("The big example couldn't be fetched");
  await page.getByRole('button', { name: 'Open the big example' }).click();
  // The second try fetches only the file the first one didn't get.
  await expect(page.getByText('Big example.')).toBeVisible();
  expect(asked).toEqual(['0', '1', '1']);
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
  await expect(page.getByText('Big example.')).toBeVisible();
  await settings(page);
  await expect(page.getByText('In this browser, open now.')).toBeVisible();
  await page.locator('#settings-big').getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByText('Big example.')).toBeHidden();
  await expect.poll(() => page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    return root.getDirectoryHandle('Big example').then(() => 'there', () => 'gone');
  })).toBe('gone');
});
