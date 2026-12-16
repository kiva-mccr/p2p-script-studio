import { expect, test, type Page } from './base';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { readFile, readJsonFiles, setUp, writeChange } from './folder';

// Branches that hold their own text (HI-4c, src/lib/branches.md).
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const BRANCHES = 'Episode 03/.studio/branches';
const versions = (page: Page) => page.getByRole('navigation', { name: 'Versions' }).getByRole('button');

test('Split Off starts from the one dot clicked on the timeline (HI-4j)', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel('On screen, row 1').fill('Wide shot of a forest.');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(versions(page)).toHaveCount(2);
  const dots = timeline.locator('[data-dot]');
  const splitOff = timeline.getByRole('button', { name: 'Split Off' });
  const form = page.getByRole('form', { name: 'Split Off' });
  // The older dot lit by a click (the base stays on the newest): Split Off isn't shown off, makes it the base and
  // asks for a name; Cancel puts the base back.
  await dots.first().click();
  await expect(dots.first()).toHaveAttribute('aria-pressed', 'true');
  await expect(splitOff).not.toHaveClass(/\boff\b/);
  await splitOff.click();
  await expect(form).toBeVisible();
  await expect(dots.first()).toHaveAttribute('aria-current', 'true');
  await form.getByRole('button', { name: 'Cancel' }).click();
  await expect(form).toHaveCount(0);
  await expect(dots.last()).toHaveAttribute('aria-current', 'true');
  await expect(dots.first()).toHaveAttribute('aria-pressed', 'true');
  // Again, and named: straight into the new branch, with the older text.
  await splitOff.click();
  await form.getByLabel('Name the new branch').fill('From the click');
  await form.getByLabel('Name the new branch').press('Enter');
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Slow push-in on a sunlit leaf.');
  await expect(page.getByRole('banner')).toContainText('From the click');
});

test('Split Off from the newest save starts a new named pass, and the last one is a click away (HI-4k)', async ({ page, studio }) => {
  await studio.openExample();
  await page.getByLabel('On screen, row 1').fill('Pass one text.');
  await expect(page.getByRole('status')).toHaveText('Saved');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(versions(page)).toHaveCount(2);
  await expect(timeline.getByText('New branch', { exact: true })).toHaveCount(0);
  const splitOff = timeline.getByRole('button', { name: 'Split Off', exact: true });
  await expect(splitOff).not.toHaveClass(/\boff\b/);
  await splitOff.click();
  const form = page.getByRole('form', { name: 'Split Off' });
  await expect(timeline.getByText('New branch', { exact: true })).toBeVisible();
  await form.getByLabel('Name the new branch').press('Escape');
  await expect(form).toHaveCount(0);
  await expect(timeline.getByText('New branch', { exact: true })).toHaveCount(0);
  await splitOff.click();
  await form.getByLabel('Name the new branch').fill('Pass 2');
  await form.getByLabel('Name the new branch').press('Enter');

  // In Pass 2, with the newest text; saves go to its own copy.
  await expect(page.getByRole('banner')).toContainText('Pass 2');
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Pass one text.');
  await page.getByLabel('On screen, row 1').fill('Pass two text.');
  await expect(page.getByRole('status')).toHaveText('Saved');
  const [record] = await readJsonFiles<{ id: string }>(page, BRANCHES);
  await expect.poll(() => readFile(page, `${BRANCHES}/${record.id}/script.md`)).toContain('Pass two text.');
  const saved = await readJsonFiles<{ id: string; parents: string[]; kind: string; branch?: string }>(page, 'Episode 03/.studio/versions');
  const tip = saved.find((v) => v.kind === 'edit' && !v.branch)!;
  expect(saved.find((v) => v.kind === 'split')).toMatchObject({ parents: [tip.id] });
  expect(await readFile(page, SCRIPT)).toContain('Pass one text.');
  expect(await readFile(page, SCRIPT)).not.toContain('Pass two text.');

  // The last pass is one click on its name away, as it was left.
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await timeline.getByRole('button', { name: 'Work in Working line' }).click();
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Pass one text.');
  await expect(page.getByRole('banner')).not.toContainText('Pass 2');

  // Pass 2's newest dot clicked from the working line: Split Off starts from it too (HI-4j), Cancel puts the base back.
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const base = timeline.locator('[data-dot][aria-current="true"]');
  const baseBefore = await base.getAttribute('data-dot');
  expect(baseBefore).not.toBe('0');
  await timeline.locator('[data-dot="0"]').click(); // the newest save of all: Pass 2's
  await splitOff.click();
  await expect(form).toBeVisible();
  await expect(base).toHaveAttribute('data-dot', '0');
  await expect(timeline.getByRole('heading')).toHaveText('Starting a new branch');
  await form.getByRole('button', { name: 'Cancel' }).click();
  await expect(base).toHaveAttribute('data-dot', baseBefore!);
});

test('Split Off starts a named branch from an older version, with its own text, and a line name goes back (HI-4c)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example });
  await page.getByLabel('On screen, row 1').fill('Wide shot of a forest.');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(versions(page)).toHaveCount(2);

  // At the newest save, nothing lit: no new line is previewed until Split Off is clicked (HI-4k).
  const splitOff = timeline.getByRole('button', { name: 'Split Off' });
  await expect(timeline.getByText('New branch', { exact: true })).toHaveCount(0);

  // An older version lit alone: the new line is previewed, and Split Off asks for a name.
  await versions(page).last().click();
  await expect(timeline.getByText('New branch', { exact: true })).toBeVisible();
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

// A script with a branch already split off: the working line changed row 1, "Shorter cut" (from the first version)
// changed row 2. script.md and the branch's working copy are their newest texts.
const VERSIONS = 'Episode 03/.studio/versions';
const working = example.replace('Slow push-in on a sunlit leaf.', 'Wide shot of a forest.');
const cut = example.replace('Sun, water drop and CO₂ icons slide in one at a time.', 'Only in the shorter cut.');
function withBranch(more: Record<string, string> = {}): Record<string, string> {
  const files: Record<string, string> = { [SCRIPT]: working, [`${BRANCHES}/cut00001/script.md`]: cut, ...more };
  const list = [
    { id: 'aaaaaaa1', parents: [], kind: 'restart', text: example },
    { id: 'bbbbbbb1', parents: ['aaaaaaa1'], kind: 'edit', text: working },
    { id: 'sssssss1', parents: ['aaaaaaa1'], kind: 'split', note: 'Split off', text: example, branch: 'cut00001' },
    { id: 'ccccccc1', parents: ['sssssss1'], kind: 'edit', text: cut, branch: 'cut00001' },
  ];
  list.forEach((v, i) => {
    const when = new Date(Date.UTC(2026, 10, 1) + i * 60_000).toISOString().replace(/\.\d+Z$/, 'Z');
    const sha256 = createHash('sha256').update(v.text).digest('hex');
    files[`${VERSIONS}/${when.replace(/[-:]/g, '')}_${v.id}.json`] = JSON.stringify({ v: 1, who: 'Sam', when, note: '', sha256, ...v });
  });
  files[`${BRANCHES}/20261101T000200000Z_cut00001.json`] = JSON.stringify({ v: 1, id: 'cut00001', name: 'Shorter cut', who: 'Sam', when: '2026-11-01T00:02:00.000Z', from: 'aaaaaaa1' });
  return files;
}
// The joins made: the branch each is in, and what it took from (its first parent is the save the join was made on).
const merged = async (page: Page) =>
  (await readJsonFiles<{ kind: string; parents: string[]; branch?: string }>(page, VERSIONS)).filter((v) => v.kind === 'merge').map((v) => ({ branch: v.branch ?? '', took: v.parents.slice(1) }));

test('a join with the base on another open branch lands in that branch (HI-4c)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', withBranch());
  // Every heading the bar shows while History is read: never the branch's newest save as the base, even for a moment.
  await page.evaluate(() => {
    const seen = ((window as unknown as { headings: Set<string> }).headings = new Set<string>());
    new MutationObserver(() => {
      const bar = document.querySelector('[aria-label="Timeline"] h2');
      if (bar?.textContent) seen.add(bar.textContent);
    }).observe(document.body, { characterData: true, childList: true, subtree: true });
  });
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline.getByRole('heading')).toHaveText('You are at the newest save');
  expect(await page.evaluate(() => [...(window as unknown as { headings: Set<string> }).headings])).toEqual(['You are at the newest save']);
  // The working line's newest save is lit to start with, though the branch saved later.
  await expect(timeline.getByRole('button', { name: 'Version: Edited row 1' })).toHaveAttribute('aria-current', 'true');
  await versions(page).filter({ hasText: 'Edited row 2' }).click(); // the base: the branch's newest
  await timeline.getByRole('button', { name: 'Version: Edited row 1' }).click();
  await expect(timeline.getByRole('heading')).toHaveText('Joining into Shorter cut');
  await page.getByRole('button', { name: 'Take On screen of row 1 from Sam · Edited row 1' }).click();
  await expect(timeline).toContainText('1 cell taken. Join Lines puts it into Shorter cut.');
  await expect(page.getByLabel(/Close the branch/)).toHaveCount(0); // taken from the working line, which never closes
  await page.getByRole('button', { name: 'Join Lines' }).click();

  await expect(page.getByRole('banner')).toContainText('Shorter cut');
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Wide shot of a forest.');
  await expect(page.getByLabel('On screen, row 2')).toHaveValue('Only in the shorter cut.');
  await expect.poll(() => readFile(page, `${BRANCHES}/cut00001/script.md`)).toContain('Wide shot of a forest.');
  expect(await readFile(page, SCRIPT)).not.toContain('Only in the shorter cut.');
  await expect.poll(() => merged(page)).toEqual([{ branch: 'cut00001', took: ['bbbbbbb1'] }]);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Slow push-in on a sunlit leaf.');
});

test('a join can close the branch it took from, and Undo opens it again (HI-4c)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', withBranch());
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await timeline.getByRole('button', { name: 'Version: Edited row 2' }).click();
  await expect(timeline.getByRole('heading')).toHaveText('Joining into the newest save');
  await page.getByRole('button', { name: 'Take On screen of row 2 from Sam · Edited row 2' }).click();
  await page.getByLabel(/Close the branch I took from/).check();
  await page.getByRole('button', { name: 'Join Lines' }).click();

  await expect(page.getByLabel('On screen, row 2')).toHaveValue('Only in the shorter cut.');
  await expect(page.getByRole('banner')).not.toContainText('Shorter cut'); // still on the working line
  await expect.poll(() => readFile(page, SCRIPT)).toContain('Only in the shorter cut.');
  const records = () => readJsonFiles<{ id: string; closed?: string }>(page, BRANCHES);
  await expect.poll(async () => (await records()).map((r) => !!r.closed)).toEqual([false, true]);
  expect(await merged(page)).toEqual([{ branch: '', took: ['ccccccc1'] }]);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('On screen, row 2')).not.toHaveValue('Only in the shorter cut.');
  await expect.poll(async () => (await records()).map((r) => !!r.closed)).toEqual([false, true, false]);
});

test('a closed branch ends on the timeline, cannot be gone into, and opens the script itself (HI-4c)', async ({ page }) => {
  const closed = JSON.stringify({ v: 1, id: 'cut00001', name: 'Shorter cut', who: 'Sam', when: '2026-11-01T00:02:00.000Z', from: 'aaaaaaa1', closed: '2026-11-01T00:09:00.000Z' });
  await setUp(page, '#/Episode%2003', withBranch({ [`${BRANCHES}/20261101T000900000Z_cut00001.json`]: closed }));
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.evaluate(() => localStorage.setItem('branch:Video Scripts/Episode 03', 'cut00001'));
  await page.reload();
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Wide shot of a forest.'); // script.md, not the branch
  await expect(page.getByRole('banner')).not.toContainText('Shorter cut');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline).toContainText('Shorter cut · closed');
  await expect(timeline.getByRole('button', { name: 'Work in Shorter cut' })).toHaveCount(0);
});

test('a join from an older version starts a new branch, named first (HI-4c)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', withBranch());
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await versions(page).last().click(); // the base: the first version, no line's newest
  await timeline.getByRole('button', { name: 'Version: Edited row 2' }).click();
  await expect(timeline.getByRole('heading')).toHaveText('Joining from History starts here into a new branch');
  await expect(timeline.getByText('New branch', { exact: true })).toBeVisible(); // previewed on a line of its own
  await page.getByRole('button', { name: 'Take On screen of row 2 from Sam · Edited row 2' }).click();
  await expect(timeline).toContainText('1 cell taken. Join Lines puts it into a new branch.');
  await timeline.getByRole('button', { name: 'Join Lines' }).click();
  const form = page.getByRole('form', { name: 'Join Lines' });
  await form.getByRole('button', { name: 'Join Lines' }).click();
  await expect(form.getByRole('alert')).toHaveText('Give it a name first.');
  await form.getByLabel('Name the new branch').fill('Mix');
  await form.getByLabel('Name the new branch').press('Enter');

  await expect(page.getByRole('banner')).toContainText('Mix');
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Slow push-in on a sunlit leaf.');
  await expect(page.getByLabel('On screen, row 2')).toHaveValue('Only in the shorter cut.');
  const mix = (await readJsonFiles<{ id: string; name: string }>(page, BRANCHES)).find((b) => b.name === 'Mix')!;
  await expect.poll(() => readFile(page, `${BRANCHES}/${mix.id}/script.md`)).toContain('Only in the shorter cut.');
  const all = await readJsonFiles<{ id: string; kind: string; parents: string[]; branch?: string }>(page, VERSIONS);
  const split = all.find((v) => v.kind === 'split' && v.branch === mix.id)!;
  expect(split.parents).toEqual(['aaaaaaa1']);
  await expect.poll(() => merged(page)).toEqual([{ branch: mix.id, took: ['ccccccc1'] }]);
  expect(await readFile(page, SCRIPT)).toBe(working);
});

test('an open branch is renamed in place on the timeline: Enter keeps, Esc puts it back, Undo too (HI-4)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', withBranch());
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const records = () => readJsonFiles<{ id: string; name: string; renamed?: { by: string; was: string } }>(page, BRANCHES);
  // The working line has no pencil: it isn't a named branch.
  await expect(timeline.getByRole('button', { name: 'Rename Working line' })).toHaveCount(0);
  const pen = timeline.getByRole('button', { name: 'Rename Shorter cut' });
  await expect(pen).toHaveCSS('opacity', '0');
  await timeline.getByRole('button', { name: 'Work in Shorter cut' }).hover();
  await expect(pen).toHaveCSS('opacity', '1');

  // Esc puts the old name back and writes nothing.
  await pen.click();
  const field = timeline.getByRole('textbox', { name: 'Rename Shorter cut' });
  await expect(field).toBeFocused();
  await field.fill('Never kept');
  await field.press('Escape');
  await expect(timeline.getByRole('button', { name: 'Work in Shorter cut' })).toBeVisible();
  expect(await records()).toHaveLength(1);

  // Enter keeps it: one more record, and the line goes by its new name.
  await pen.click();
  await field.fill('60-second cut');
  await field.press('Enter');
  await expect(timeline.getByRole('button', { name: 'Work in 60-second cut' })).toBeVisible();
  await expect.poll(async () => (await records()).map((r) => r.name)).toEqual(['Shorter cut', '60-second cut']);
  expect((await records())[1].renamed).toEqual({ by: 'Sam', was: 'Shorter cut' });
  await expect(page.locator('[data-undo]')).toContainText('Shorter cut renamed.');

  // Undo puts the old name back, as one more record.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(timeline.getByRole('button', { name: 'Work in Shorter cut' })).toBeVisible();
  await expect.poll(async () => (await records()).map((r) => r.name)).toEqual(['Shorter cut', '60-second cut', 'Shorter cut']);

  // AR-7: a double-click on the name renames it too, and never goes to the branch; with the pencils helper off
  // there is no pencil and the double-click still works.
  await page.evaluate(() => document.documentElement.classList.add('no-pencils'));
  await timeline.getByRole('button', { name: 'Work in Shorter cut' }).hover();
  await expect(pen).toBeHidden();
  await timeline.getByRole('button', { name: 'Work in Shorter cut' }).dblclick();
  await expect(field).toBeFocused();
  await page.waitForTimeout(400); // past the wait for a second click: the first click's job must not run
  await expect(field).toBeFocused();
  await field.press('Escape');
  await expect(page.getByRole('button', { name: 'History', exact: true })).toHaveAttribute('aria-current', 'page');
  // By keyboard too, with no pencil (CR-12): F2 on the name.
  await timeline.getByRole('button', { name: 'Work in Shorter cut' }).focus();
  await page.keyboard.press('F2');
  await expect(field).toBeFocused();
  await field.press('Escape');
  await page.evaluate(() => document.documentElement.classList.remove('no-pencils'));

  // In the branch, the top bar follows the new name.
  await timeline.getByRole('button', { name: 'Work in Shorter cut' }).click();
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await timeline.getByRole('button', { name: 'Rename Shorter cut' }).click();
  await timeline.getByRole('textbox', { name: 'Rename Shorter cut' }).fill('Short one');
  await timeline.getByRole('textbox', { name: 'Rename Shorter cut' }).press('Enter');
  await expect(page.getByRole('banner')).toContainText('Short one');
});

test("a branch's person sits right after its name, with the hidden pencil and bin after them (#791)", async ({ page }) => {
  await setUp(page, '#/Episode%2003', withBranch());
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  const name = await timeline.getByRole('button', { name: 'Work in Shorter cut' }).boundingBox();
  const who = await timeline.locator('.name').filter({ hasText: 'Shorter cut' }).getByText('Sam', { exact: true }).boundingBox();
  // Only " · " between them: the hidden pencil once left about 22 px more.
  expect(who!.x - (name!.x + name!.width)).toBeLessThan(16);
  const pen = await timeline.getByRole('button', { name: 'Rename Shorter cut' }).boundingBox();
  expect(pen!.x).toBeGreaterThan(who!.x + who!.width - 1);
});

test('a closed branch has no pencil (HI-4)', async ({ page }) => {
  const closed = JSON.stringify({ v: 1, id: 'cut00001', name: 'Shorter cut', who: 'Sam', when: '2026-11-01T00:02:00.000Z', from: 'aaaaaaa1', closed: '2026-11-01T00:09:00.000Z' });
  await setUp(page, '#/Episode%2003', withBranch({ [`${BRANCHES}/20261101T000900000Z_cut00001.json`]: closed }));
  await page.getByRole('button', { name: 'History', exact: true }).click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline).toContainText('Shorter cut · closed');
  await expect(timeline.getByRole('button', { name: /^Rename/ })).toHaveCount(0);
});
