import { expect, test, type Page } from './base';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { readFile, readJsonFiles, setUp } from './folder';

// Review on the main line (HI-4d): one branch is out for review at a time, and every branch knows which.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const BRANCHES = 'Episode 03/.studio/branches';
const VERSIONS = 'Episode 03/.studio/versions';
const status = (text: string, to: string) => text.replace(/^status:.*$/m, `status: ${to}`);
const working = status(example, 'draft').replace('Slow push-in on a sunlit leaf.', 'Wide shot of a forest.');
const cut = status(example, 'in review').replace('Sun, water drop and CO₂ icons slide in one at a time.', 'Only in the shorter cut.');

// The example's files, so none is missing and nothing is left open before Approve.
const ALL_FILES = Object.fromEntries(readdirSync('docs/example/Episode 03 - How Photosynthesis Works/assets').map((f) => [`Episode 03/assets/${f}`, 'x']));

// The working line changed row 1 and is a draft; "Shorter cut" changed row 2 and was sent for review, which made r1.
function sentFromBranch(): Record<string, string> {
  const files: Record<string, string> = { ...ALL_FILES, [SCRIPT]: working, [`${BRANCHES}/cut00001/script.md`]: cut };
  const list = [
    { id: 'aaaaaaa1', parents: [], kind: 'restart', text: status(example, 'draft') },
    { id: 'bbbbbbb1', parents: ['aaaaaaa1'], kind: 'edit', text: working },
    { id: 'sssssss1', parents: ['aaaaaaa1'], kind: 'split', note: 'Split off', text: status(example, 'draft'), branch: 'cut00001' },
    { id: 'ccccccc1', parents: ['sssssss1'], kind: 'edit', text: status(cut, 'draft'), branch: 'cut00001' },
    { id: 'rrrrrrr1', parents: ['ccccccc1'], kind: 'review', note: 'Sent for review', text: cut, branch: 'cut00001', official: true, series: 'r' },
  ];
  list.forEach((v, i) => {
    const when = new Date(Date.UTC(2026, 10, 1) + i * 60_000).toISOString().replace(/\.\d+Z$/, 'Z');
    const sha256 = createHash('sha256').update(v.text).digest('hex');
    files[`${VERSIONS}/${when.replace(/[-:]/g, '')}_${v.id}.json`] = JSON.stringify({ v: 1, who: 'Sam', when, note: '', sha256, ...v });
  });
  files[`${BRANCHES}/20261101T000200000Z_cut00001.json`] = JSON.stringify({ v: 1, id: 'cut00001', name: 'Shorter cut', who: 'Sam', when: '2026-11-01T00:02:00.000Z', from: 'aaaaaaa1' });
  return files;
}
const tab = (page: Page, name: string) => page.getByRole('banner').getByRole('button', { name, exact: true });

test('another branch in review: the top bar names it, sending waits, and Review leads to it (HI-4d)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', sentFromBranch());
  const bar = page.getByRole('banner');
  // On the working line, a draft: its own name and state come first (#780), the branch that is out is a link after
  // them, and this one cannot be sent meanwhile.
  await expect(bar.getByText('Working line', { exact: true })).toBeVisible();
  await expect(bar.getByText('Draft', { exact: true })).toBeVisible();
  await expect(bar.getByRole('button', { name: 'r1 is in review in Shorter cut' })).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Send for review' })).toBeDisabled();

  await tab(page, 'Review').click();
  const strip = page.getByRole('status').filter({ hasText: 'was sent from' });
  await expect(strip).toHaveText(/r1 was sent from Shorter cut\.\s+You are in the working line, which is not in review\./);
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0); // this branch is not in review
  await expect(page.getByText('Wide shot of a forest.')).toBeVisible(); // its own rows stay below

  // The button goes into the branch that was sent, on Review, where the review happens as it always has.
  await strip.getByRole('button', { name: 'Review Shorter cut' }).click();
  await expect(tab(page, 'Review')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText('Only in the shorter cut.')).toBeVisible();
  await expect(page.getByText('was sent from')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Approve' })).toBeVisible();
  await page.getByRole('button', { name: 'Approve' }).click();
  await expect.poll(() => readFile(page, `${BRANCHES}/cut00001/script.md`)).toContain('status: approved');
  expect(await readFile(page, SCRIPT)).toContain('status: draft');
  const approvals = async () => (await readJsonFiles<{ note: string; branch?: string }>(page, VERSIONS)).filter((v) => v.note.startsWith('Approved')).map((v) => v.branch);
  await expect.poll(approvals).toEqual(['cut00001']);

  // The review is over: back on the working line nothing is out, and it can be sent.
  await tab(page, 'History').click();
  await page.getByRole('region', { name: 'Timeline' }).getByRole('button', { name: 'Work in Working line' }).click();
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Wide shot of a forest.');
  await expect(bar.getByText(/In review/)).toHaveCount(0);
  await expect(bar.getByRole('button', { name: 'Send for review' })).toBeEnabled();
});

test("the top bar's link goes into the branch in review, which then names itself first (#780)", async ({ page }) => {
  await setUp(page, '#/Episode%2003', sentFromBranch());
  const bar = page.getByRole('banner');
  await bar.getByRole('button', { name: 'r1 is in review in Shorter cut' }).click();
  await expect(tab(page, 'Review')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText('Only in the shorter cut.')).toBeVisible();
  await expect(bar.getByText('Shorter cut', { exact: true })).toBeVisible();
  await expect(bar.getByRole('button', { name: /is in review in/ })).toHaveCount(0);
  await tab(page, 'Write').click();
  await expect(bar.getByText('In review', { exact: true })).toBeVisible();
});

test("History's main line says which branch each official version came from, and which line is in review (HI-4d)", async ({ page }) => {
  await setUp(page, '#/Episode%2003', sentFromBranch());
  await tab(page, 'History').click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline.getByText('from Shorter cut')).toBeVisible();
  await expect(timeline.getByText('Shorter cut · Sam · in review')).toBeVisible();
  await expect(timeline.getByText('Working line · in review')).toHaveCount(0);
  // "You are here" (#780) is on the working line's one edit, which sits under the line's name: it goes beside the dot,
  // clear of the name.
  const here = await timeline.getByText('You are here').boundingBox();
  const name = await timeline.getByText('Working line', { exact: true }).boundingBox();
  const dot = await timeline.getByRole('button', { name: 'Version: Edited row 1' }).boundingBox();
  expect(here!.y > name!.y + name!.height || here!.x > name!.x + name!.width || here!.y + here!.height < name!.y).toBe(true);
  expect(here!.x).toBeGreaterThan(dot!.x + dot!.width / 2);
});

test('a script with no branches shows no branch on its pills or its status (HI-4d)', async ({ page }) => {
  const sent = status(example, 'in review');
  const when = '2026-11-01T00:00:00Z';
  const version = { v: 1, id: 'rrrrrrr1', parents: [], who: 'Sam', when, kind: 'review', note: 'Sent for review', sha256: createHash('sha256').update(sent).digest('hex'), text: sent, official: true, series: 'r' };
  await setUp(page, '#/Episode%2003', { [SCRIPT]: sent, [`${VERSIONS}/20261101T000000Z_rrrrrrr1.json`]: JSON.stringify(version) });
  const bar = page.getByRole('banner');
  await expect(bar.getByText('In review', { exact: true })).toBeVisible();
  await expect(bar).not.toContainText('Working line');
  await tab(page, 'Review').click();
  await expect(page.getByText('was sent from')).toHaveCount(0);
  await tab(page, 'History').click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline.getByRole('button', { name: /^Version:/ }).first()).toBeVisible();
  await expect(timeline.getByText(/^from /)).toHaveCount(0);
  await expect(timeline).not.toContainText('in review');
});

// Comments stay in their branch and follow their row through a join (HI-4d, src/lib/comealong.md).
const COMMENTS = 'Episode 03/.studio/comments';
const inTheCut = { v: 1, id: 'leo00001', kind: 'comment', who: 'Leo', when: '2026-11-01T00:03:30.000Z', row: 'p8x2m', field: 'on_screen', quote: 'shorter cut', text: 'Too short?', branch: 'cut00001' };
const withComment = () => ({ ...sentFromBranch(), [`${COMMENTS}/20261101T000330Z_leo00001.json`]: JSON.stringify(inTheCut) });
const follows = async (page: Page) => (await readJsonFiles<{ kind: string; about?: string; branch?: string; from?: string }>(page, COMMENTS)).filter((n) => n.kind.endsWith('follow')).map((n) => [n.kind, n.about, n.branch, n.from ?? '']).sort(); // by kind: file names keep only seconds
// On the working line: takes row 2's On screen from the branch's save and joins.
async function joinRowTwo(page: Page) {
  await tab(page, 'History').click();
  await page.getByRole('region', { name: 'Timeline' }).getByRole('button', { name: 'Version: Edited row 2' }).click();
  await page.getByRole('button', { name: 'Take On screen of row 2 from Sam · Edited row 2' }).click();
  await page.getByRole('button', { name: 'Join Lines' }).click();
  await expect(page.getByLabel('On screen, row 2')).toHaveValue('Only in the shorter cut.');
}

test('a comment shows only in its branch, and comes along, marked, when a join takes its cell (HI-4d)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', withComment());
  await tab(page, 'Review').click();
  await expect(page.getByText('No open comments.')).toBeVisible(); // made in Shorter cut: not the working line's
  await joinRowTwo(page);
  await expect.poll(() => follows(page)).toEqual([['follow', 'leo00001', '', 'Shorter cut']]);
  await tab(page, 'Review').click();
  const card = page.getByRole('article', { name: 'Comment by Leo' });
  await expect(card).toContainText('Too short?');
  await expect(card.getByText('from Shorter cut')).toBeVisible();
  // It is one comment: resolved here, it is resolved in the branch it was made in too.
  await card.getByRole('button', { name: 'Resolve' }).click();
  await tab(page, 'History').click();
  await page.getByRole('region', { name: 'Timeline' }).getByRole('button', { name: 'Work in Shorter cut' }).click();
  await expect(page.getByRole('banner')).toContainText('Shorter cut');
  await tab(page, 'Review').click();
  await expect(page.getByText('No open comments.')).toBeVisible();
});

test("a join's Undo sends the comments that came along back, and a new comment names its branch (HI-4d)", async ({ page }) => {
  await setUp(page, '#/Episode%2003', withComment());
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Wide shot of a forest.');
  await joinRowTwo(page);
  await expect.poll(() => follows(page)).toEqual([['follow', 'leo00001', '', 'Shorter cut']]);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByLabel('On screen, row 2')).not.toHaveValue('Only in the shorter cut.');
  await expect.poll(() => follows(page)).toEqual([['follow', 'leo00001', '', 'Shorter cut'], ['unfollow', 'leo00001', '', '']]);
  await tab(page, 'Review').click();
  await expect(page.getByText('No open comments.')).toBeVisible();

  // In the branch, its own comment is there, and a new one is written with the branch's id.
  await page.getByRole('button', { name: 'Review Shorter cut' }).click();
  await expect(page.getByRole('article', { name: 'Comment by Leo' })).toBeVisible();
  await page.getByRole('button', { name: 'Comment on row 3' }).click();
  await page.getByLabel('Comment', { exact: true }).fill('Is this too fast?');
  await page.getByRole('form', { name: 'New comment' }).getByRole('button', { name: 'Add comment' }).click();
  const mine = async () => (await readJsonFiles<{ text?: string; branch?: string }>(page, COMMENTS)).filter((n) => n.text === 'Is this too fast?').map((n) => n.branch);
  await expect.poll(mine).toEqual(['cut00001']);
});

// #780: a join that closes a branch sets its other open comments aside, folded under Open; Split Off brings open
// comments along.
const elsewhereInTheCut = { ...inTheCut, id: 'leo00002', row: 'z4r5e', field: 'dialogue', quote: '', text: 'Should the ending stay this long?', when: '2026-11-01T00:03:31.000Z' };
const twoInTheCut = () => ({ ...withComment(), [`${COMMENTS}/20261101T000331Z_leo00002.json`]: JSON.stringify(elsewhereInTheCut) });

test("a join that closes a branch folds its other open comments under Open, not counted (#780)", async ({ page }) => {
  await setUp(page, '#/Episode%2003', twoInTheCut());
  await tab(page, 'History').click();
  await page.getByRole('region', { name: 'Timeline' }).getByRole('button', { name: /^Version: r1/ }).click(); // the cut's newest: closable
  await page.getByRole('button', { name: 'Take On screen of row 2 from Sam · r1' }).click();
  await page.getByLabel(/Close the branch I took from/).check();
  await page.getByRole('button', { name: 'Join Lines' }).click();
  await expect(page.getByLabel('On screen, row 2')).toHaveValue('Only in the shorter cut.');
  // Write's Comments panel folds it the same way.
  await page.getByRole('button', { name: 'Open planning' }).click();
  await page.getByRole('button', { name: 'Comments · 1' }).click(); // the open one only
  await expect(page.getByRole('button', { name: 'From closed Shorter cut · 1' })).toBeVisible();
  await expect(page.getByText('Should the ending stay this long?')).toHaveCount(0);
  await page.getByRole('button', { name: 'Close comments' }).click();
  await tab(page, 'Review').click();
  // The taken cell's comment is open, as before; the other is set aside, folded and not counted.
  await expect(page.getByRole('heading', { name: 'Open · 1' })).toBeVisible();
  await expect(page.getByText('Too short?')).toBeVisible();
  await expect(page.getByText('Should the ending stay this long?')).toHaveCount(0);
  const fold = page.getByRole('button', { name: 'From closed Shorter cut · 1' });
  await fold.click();
  const card = page.getByRole('article', { name: 'Comment by Leo' }).filter({ hasText: 'Should the ending' });
  await expect(card.getByText('from Shorter cut')).toBeVisible();
  // Unfolded it works as usual: resolved, it goes to Resolved.
  await card.getByRole('button', { name: 'Resolve' }).click();
  await expect(page.getByRole('button', { name: /^Resolved · 1/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^From closed/ })).toHaveCount(0);
});

test('Split Off brings the open comments along, marked from where it split, and leaves resolved ones (#780)', async ({ page }) => {
  const mine = { ...inTheCut, id: 'ana00001', who: 'Ana', branch: undefined, row: 'k3f9a', field: 'dialogue', quote: '', text: 'Can the opening line be shorter?' };
  const done = { ...mine, id: 'ana00002', row: 't1q7c', text: 'Already fixed.', when: '2026-11-01T00:03:32.000Z' };
  const resolve = { v: 1, id: 'res00001', kind: 'resolve', who: 'Sam', about: 'ana00002', when: '2026-11-01T00:03:33.000Z' };
  await setUp(page, '#/Episode%2003', { ...sentFromBranch(), [`${COMMENTS}/20261101T000330Z_ana00001.json`]: JSON.stringify(mine), [`${COMMENTS}/20261101T000332Z_ana00002.json`]: JSON.stringify(done), [`${COMMENTS}/20261101T000333Z_res00001.json`]: JSON.stringify(resolve) });
  await tab(page, 'History').click();
  await page.getByRole('button', { name: 'Split Off', exact: true }).click();
  await page.getByLabel('Name the new branch').fill('Pass 2');
  await page.getByRole('form', { name: 'Split Off' }).getByRole('button', { name: 'Split Off' }).click();
  await expect(page.getByRole('banner').getByText('Pass 2', { exact: true })).toBeVisible();
  await tab(page, 'Review').click();
  await expect(page.getByRole('heading', { name: 'Open · 1' })).toBeVisible();
  const card = page.getByRole('article', { name: 'Comment by Ana' });
  await expect(card).toContainText('Can the opening line be shorter?');
  await expect(card.getByText('from Working line')).toBeVisible();
  await expect(page.getByText('Already fixed.')).toHaveCount(0); // resolved: it stays behind
});

// Flags stay in their branch too, and follow their row through a join like a comment (src/lib/comealong.md).
const flagNote = (id: string, extra: object) => ({ [`${COMMENTS}/20261101T000340Z_${id}.json`]: JSON.stringify({ v: 1, id, kind: 'flag', who: 'Leo', when: '2026-11-01T00:03:40.000Z', row: 'p8x2m', ...extra }) });
async function workInTheCut(page: Page) {
  await tab(page, 'History').click();
  await page.getByRole('region', { name: 'Timeline' }).getByRole('button', { name: 'Work in Shorter cut' }).click();
  await expect(page.getByRole('banner')).toContainText('Shorter cut');
  await tab(page, 'Write').click();
}

test('a flag set in a branch shows only there, and comes along when a join takes its row', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { ...sentFromBranch(), ...flagNote('leo0flag', { text: 'Check the cut', branch: 'cut00001' }) });
  await expect(page.getByLabel('On screen, row 1')).toHaveValue('Wide shot of a forest.');
  await expect(page.getByLabel('Flag note, row 2')).toHaveCount(0); // set in Shorter cut: not the working line's
  await joinRowTwo(page);
  await expect.poll(() => follows(page)).toEqual([['follow', 'leo0flag', '', 'Shorter cut']]);
  await tab(page, 'Write').click();
  await expect(page.getByLabel('Flag note, row 2')).toHaveValue('Check the cut');
  // A flag set now on the working line names it (''), and stays out of the branch.
  await page.getByRole('button', { name: 'Flag row 4' }).click();
  await expect(page.getByLabel('Flag note, row 4')).toBeFocused();
  const flagged = async () => (await readJsonFiles<{ kind: string; who: string; branch?: string }>(page, COMMENTS)).filter((n) => n.kind === 'flag' && n.who !== 'Leo').map((n) => n.branch);
  await expect.poll(flagged).toEqual(['']);
  await workInTheCut(page);
  await expect(page.getByLabel('Flag note, row 2')).toHaveValue('Check the cut');
  await expect(page.getByLabel('Flag note, row 4')).toHaveCount(0);
});

test('a flag from before flags kept a branch shows in every branch', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { ...sentFromBranch(), ...flagNote('old0flag', { text: 'From before' }) });
  await expect(page.getByLabel('Flag note, row 2')).toHaveValue('From before');
  await workInTheCut(page);
  await expect(page.getByLabel('Flag note, row 2')).toHaveValue('From before');
});

test('For me lists a branch someone else sent for review, and the row opens it on Review (HI-4d)', async ({ page }) => {
  const files = sentFromBranch();
  // Ana sent the branch; the working line is approved, so its own History would not be read without the branch.
  for (const [name, text] of Object.entries(files)) if (name.endsWith('_rrrrrrr1.json')) files[name] = text.replace('"who":"Sam"', '"who":"Ana"');
  files[SCRIPT] = status(working, 'approved');
  await setUp(page, '', files);
  const row = page.getByRole('link', { name: /How Photosynthesis Works\s*Your review · Shorter cut\s*Approved/ });
  await expect(row).toBeVisible();
  await page.getByRole('button', { name: 'For me 1' }).click();
  await expect(page.locator('a.row')).toHaveCount(1);
  await row.click();
  await expect(tab(page, 'Review')).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText('Only in the shorter cut.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve' })).toBeVisible();
});

test('a branch you sent yourself does not wait for you in For me (HI-4d)', async ({ page }) => {
  await setUp(page, '', sentFromBranch());
  await expect(page.getByRole('link', { name: /How Photosynthesis Works/ })).toBeVisible();
  await expect(page.getByText('Your review')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'For me', exact: true })).toBeVisible();
});
