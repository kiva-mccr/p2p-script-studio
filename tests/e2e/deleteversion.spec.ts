import { expect, test, type Page } from './base';
import { readJsonFiles } from './folder';

// Deleting a version with nothing in it of its own (HI-9, src/lib/history.md "unchanged"): a branch that holds only
// its split, from the bin on its name, and a version made with no change (here a hand-published one), with Undo.
const BRANCHES = 'Episode 03/.studio/branches';
const VERSIONS = 'Episode 03/.studio/versions';
type Record = { id: string; name: string; removed?: string };
const records = (page: Page) => readJsonFiles<Record>(page, BRANCHES);
const kinds = async (page: Page) => (await readJsonFiles<{ kind: string }>(page, VERSIONS)).map((v) => v.kind).sort();

test('a branch split off by mistake is deleted from the bin on its name, and Undo brings it back (HI-9)', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel('On screen, row 1').fill('Pass one text.');
  await expect(page.getByRole('status')).toHaveText('Saved');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await timeline.getByRole('button', { name: 'Split Off', exact: true }).click();
  await page.getByLabel('Name the new branch').fill('Oops');
  await page.getByLabel('Name the new branch').press('Enter');
  await expect(page.getByRole('banner')).toContainText('Oops');
  await expect.poll(() => kinds(page)).toEqual(['edit', 'restart', 'split']);

  // In History, its name has a bin (shown on hover, like the pencil), and its split dot a Delete button.
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(timeline.getByRole('button', { name: 'Delete Working line' })).toHaveCount(0);
  const bin = timeline.getByRole('button', { name: 'Delete Oops' });
  await expect(bin).toHaveCSS('opacity', '0');
  await expect(page.getByRole('button', { name: 'Delete this branch' })).toBeVisible();
  await bin.click();

  // Back on the working line, still on History; the branch is gone from the timeline and the folder's lists.
  await expect(page.getByRole('banner')).not.toContainText('Oops');
  await expect(timeline.getByText('Oops')).toHaveCount(0);
  await expect(page.locator('[data-undo]')).toContainText('Oops deleted. Undo brings it back.');
  expect(await kinds(page)).toEqual(['edit', 'restart']);
  expect((await records(page)).at(-1)?.removed).toBeTruthy();
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Pass one text.');
  await page.getByRole('button', { name: 'History', exact: true }).click();

  // Undo, from a fresh delete: the branch and its split come back, and the script opens in it again.
  await timeline.getByRole('button', { name: 'Split Off', exact: true }).click();
  await page.getByLabel('Name the new branch').fill('Oops again');
  await page.getByLabel('Name the new branch').press('Enter');
  await expect(page.getByRole('banner')).toContainText('Oops again');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await page.getByRole('button', { name: 'Delete this branch' }).click();
  await expect(page.getByRole('banner')).not.toContainText('Oops again');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('banner')).toContainText('Oops again');
  await expect.poll(() => kinds(page)).toEqual(['edit', 'restart', 'split']);
  expect((await records(page)).at(-1)).toMatchObject({ name: 'Oops again' });
  expect((await records(page)).at(-1)?.removed).toBeUndefined();

  // Once something is saved in it, it stays: no bin, no Delete.
  await page.getByRole('button', { name: 'Write', exact: true }).click();
  await page.getByLabel('On screen, row 1').fill('Pass two text.');
  await expect(page.getByRole('status')).toHaveText('Saved');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(timeline.getByRole('button', { name: 'Work in Working line' })).toBeVisible();
  await expect(timeline.getByRole('button', { name: 'Delete Oops again' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Delete this/ })).toHaveCount(0);
});

test('a version published with no change is deleted, and Undo brings it back (HI-9)', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel('On screen, row 1').fill('Ready to name.');
  await expect(page.getByRole('status')).toHaveText('Saved');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  // The newest save changed something: it stays.
  await expect(page.getByRole('button', { name: /^Delete this/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Publish official version' }).click();
  await page.getByLabel('Name it').fill('Too early');
  await page.getByRole('button', { name: 'Publish w1' }).click();
  await expect(page.getByRole('heading', { name: 'w1 · Too early' })).toBeVisible();
  await expect.poll(() => kinds(page)).toEqual(['edit', 'official', 'restart']);

  await page.getByRole('button', { name: 'Delete this version' }).click();
  await expect(page.locator('[data-undo]')).toContainText('Version deleted. Undo brings it back.');
  await expect(page.getByRole('heading', { name: 'w1 · Too early' })).toHaveCount(0);
  expect(await kinds(page)).toEqual(['edit', 'restart']);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('heading', { name: 'w1 · Too early' })).toBeVisible();
  expect(await kinds(page)).toEqual(['edit', 'official', 'restart']);
});
