import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { readFile, readJsonFiles, setUp, writeChange } from './folder';

// Branches that hold their own text (HI-4c, src/lib/branches.md).
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const BRANCHES = 'Episode 03/.studio/branches';
const versions = (page: Page) => page.getByRole('navigation', { name: 'Versions' }).getByRole('button');

test('Split Off starts a named branch from an older version, with its own text, and a line name goes back (HI-4c)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example });
  await page.getByLabel('On screen, row 1').fill('Wide shot of a forest.');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(versions(page)).toHaveCount(2);

  // At the newest save there is nothing to split from: the button says why.
  const splitOff = timeline.getByRole('button', { name: 'Split Off' });
  await splitOff.click();
  await expect(timeline.getByRole('status')).toContainText('Click a dot that is not the newest of its line first.');
  await expect(page.getByRole('form', { name: 'Split Off' })).toHaveCount(0);

  // An older version lit alone: the new line is previewed, and Split Off asks for a name.
  await versions(page).last().click();
  await expect(timeline.getByText('New branch')).toBeVisible();
  await splitOff.click();
  const form = page.getByRole('form', { name: 'Split Off' });
  await form.getByRole('button', { name: 'Split Off' }).click();
  await expect(form.getByRole('alert')).toHaveText('Give it a name first.');
  await form.getByLabel('Name the new branch').fill('Shorter cut');
  await expect(timeline.getByText('Shorter cut')).toBeVisible(); // the preview takes the name as it is typed
  await form.getByLabel('Name the new branch').press('Enter');

  // Straight into it, in Write: the older text, and the top bar names the branch.
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Slow push-in on a sunlit leaf.');
  await expect(page.getByRole('banner')).toContainText('Shorter cut');
  const [record] = await readJsonFiles<{ id: string; name: string; who: string }>(page, BRANCHES);
  expect(record).toMatchObject({ name: 'Shorter cut', who: 'Sam' });
  const copy = `${BRANCHES}/${record.id}/script.md`;

  // Typing here is saved in the branch's working copy; script.md keeps its own text.
  await page.getByLabel('On screen, row 2').fill('Only in the shorter cut.');
  await expect(page.getByRole('status')).toHaveText('Saved');
  await expect.poll(() => readFile(page, copy)).toContain('Only in the shorter cut.');
  expect(await readFile(page, SCRIPT)).toContain('Wide shot of a forest.');
  expect(await readFile(page, SCRIPT)).not.toContain('Only in the shorter cut.');

  // Opening the script again stays in the branch.
  await page.reload();
  await expect(page.getByLabel('On screen, row 2')).toHaveValue('Only in the shorter cut.');
  await expect(page.getByRole('banner')).toContainText('Shorter cut');

  // History: the branch's saves are on its own line, made from the version it split from.
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(timeline.getByText('Shorter cut')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Changes' })).toContainText('This is the current version.');
  const saved = await readJsonFiles<{ id: string; parents: string[]; kind: string; branch?: string; text: string }>(page, 'Episode 03/.studio/versions');
  const split = saved.find((v) => v.kind === 'split')!;
  const first = saved.find((v) => v.kind === 'restart')!;
  const working = saved.find((v) => v.kind === 'edit' && !v.branch)!;
  expect(split).toMatchObject({ branch: record.id, parents: [first.id] });
  expect(saved.find((v) => v.kind === 'edit' && v.branch)).toMatchObject({ branch: record.id, parents: [split.id] });
  expect(saved.filter((v) => !v.branch)).toHaveLength(2);

  // The working line's name goes back to script.md, as it was left.
  await timeline.getByRole('button', { name: 'Work in Working line' }).click();
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Wide shot of a forest.');
  await expect(page.getByLabel('On screen, row 2')).not.toHaveValue('Only in the shorter cut.');
  await expect(page.getByRole('banner')).not.toContainText('Shorter cut');

  // A save in script.md follows script.md's newest version, not the branch's.
  await page.getByLabel('On screen, row 3').fill('Back on the working line.');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(timeline.getByRole('button', { name: 'Work in Shorter cut' })).toBeVisible();
  const after = await readJsonFiles<{ id: string; parents: string[]; branch?: string }>(page, 'Episode 03/.studio/versions');
  const newest = after.find((v) => !saved.some((old) => old.id === v.id))!;
  expect(newest.branch).toBeUndefined();
  expect(newest.parents).toEqual([working.id]);
});

test('people in different branches save apart: only a save in your own branch reaches you (HI-4c)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example });
  await page.getByLabel('On screen, row 1').fill('Wide shot of a forest.');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await versions(page).last().click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await timeline.getByRole('button', { name: 'Split Off' }).click();
  await page.getByLabel('Name the new branch').fill('Shorter cut');
  await page.getByLabel('Name the new branch').press('Enter');
  await expect(page.getByRole('banner')).toContainText('Shorter cut');
  const [{ id }] = await readJsonFiles<{ id: string }>(page, BRANCHES);
  const copy = `${BRANCHES}/${id}`;

  // Ana saves in script.md, the working line: nothing of it comes into the branch.
  const working = await readFile(page, SCRIPT);
  await writeChange(page, 'Episode 03', 'Ana', working, working.replace('Wide shot of a forest.', 'Ana, on the working line.'));
  // Then Ana saves in the branch: that one is folded in here, and into the branch's working copy.
  await writeChange(page, copy, 'Ana', example, example.replace('Slow push-in on a sunlit leaf.', 'Ana, in the shorter cut.'));
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Ana, in the shorter cut.', { timeout: 15_000 });
  await expect.poll(() => readFile(page, `${copy}/script.md`)).toContain('Ana, in the shorter cut.');
  expect(await readFile(page, `${copy}/script.md`)).not.toContain('Ana, on the working line.');
  expect(await readFile(page, SCRIPT)).not.toContain('Ana, in the shorter cut.');

  // Back on the working line, Ana's save there is taken in, and the branch's is not.
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await timeline.getByRole('button', { name: 'Work in Working line' }).click();
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Ana, on the working line.');
  await expect.poll(() => readFile(page, SCRIPT)).toContain('Ana, on the working line.');
});

test('a branch that is no longer in the folder opens the script itself (HI-4c)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.evaluate(() => localStorage.setItem('branch:Video Scripts/Episode 03', 'gone1234'));
  await page.reload();
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Slow push-in on a sunlit leaf.');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('branch:Video Scripts/Episode 03'))).toBeNull();
});
