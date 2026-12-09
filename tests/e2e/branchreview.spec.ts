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
  // On the working line, a draft: the pill names the branch that is out, and this one cannot be sent meanwhile.
  await expect(bar.getByText('In review · r1 · Shorter cut')).toBeVisible();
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

test("History's main line says which branch each official version came from, and which line is in review (HI-4d)", async ({ page }) => {
  await setUp(page, '#/Episode%2003', sentFromBranch());
  await tab(page, 'History').click();
  const timeline = page.getByRole('region', { name: 'Timeline' });
  await expect(timeline.getByText('from Shorter cut')).toBeVisible();
  await expect(timeline.getByText('Shorter cut · Sam · in review')).toBeVisible();
  await expect(timeline.getByText('Working line · in review')).toHaveCount(0);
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
