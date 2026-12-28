import { expect, test, type Page } from './base';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { readFile, readJsonFiles, setUp } from './folder';

// YT-1c: the published branch is locked everywhere but on the Published video page. Comments and flags stay open;
// from another branch, the top bar and the script list name the published one.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const VIDEO = 'Episode 03/video.md';
const BRANCHES = 'Episode 03/.studio/branches';
const VERSIONS = 'Episode 03/.studio/versions';
const status = (text: string, to: string) => text.replace(/^status:.*$/m, `status: ${to}`);
const out = status(example, 'published');
const video = (branch = '') => `---\ntitle: How Photosynthesis Works, in 30 Seconds\nlink: https://videos.example/watch/abc\npublished: 2026-12-10T10:00:00Z\n${branch ? `branch: ${branch}\n` : ''}---\n`;
const tab = (page: Page, name: string) => page.getByRole('banner').getByRole('button', { name, exact: true });

type Saved = { id: string; parents: string[]; kind: string; text: string; note?: string; branch?: string; official?: boolean; series?: string; was?: string; link?: string };
function history(list: Saved[]): Record<string, string> {
  const files: Record<string, string> = {};
  list.forEach((v, i) => {
    const when = new Date(Date.UTC(2026, 11, 10, 9) + i * 60_000).toISOString().replace(/\.\d+Z$/, 'Z');
    const sha256 = createHash('sha256').update(v.text).digest('hex');
    files[`${VERSIONS}/${when.replace(/[-:]/g, '')}_${v.id}.json`] = JSON.stringify({ v: 1, who: 'Kiva', when, note: '', sha256, ...v });
  });
  return files;
}
// The working line was approved, then published.
const published = (): Record<string, string> => ({
  [SCRIPT]: out,
  [VIDEO]: video(),
  ...history([
    { id: 'aaaaaaa1', parents: [], kind: 'restart', text: status(example, 'approved') },
    { id: 'ppppppp1', parents: ['aaaaaaa1'], kind: 'review', note: 'Published', text: out, official: true, series: 'p', was: 'approved', link: 'https://videos.example/watch/abc' },
  ]),
});
// The same, with a branch "Next video" split off before it was published.
const withBranch = (): Record<string, string> => ({
  ...published(),
  [`${BRANCHES}/next0001/script.md`]: status(example, 'draft'),
  [`${BRANCHES}/20261210T085900000Z_next0001.json`]: JSON.stringify({ v: 1, id: 'next0001', name: 'Next video', who: 'Sam', when: '2026-12-10T08:59:00.000Z', from: 'aaaaaaa1' }),
});

test('a published script is locked in Write: no typing, no row tools, no takes; reading, Play, Find and flags stay', async ({ page }) => {
  await setUp(page, '#/Episode%2003', published());
  const strip = page.getByRole('note').filter({ hasText: 'Published, so the script is locked.' });
  await expect(strip).toContainText('It stays as the video was made. The Published video page can still be changed.');
  await expect(page.getByRole('banner').getByText('Published', { exact: true })).toBeVisible();

  // Typing in any cell.
  const dialogue = page.getByLabel('Dialogue, row 1');
  const before = await dialogue.inputValue();
  await dialogue.click();
  await page.keyboard.type('Changed ');
  await page.keyboard.press('Control+b');
  await expect(dialogue).toHaveValue(before);
  await expect(page.getByLabel('On screen, row 1')).toHaveAttribute('readonly', '');
  await expect(page.getByLabel('Section title').first()).toHaveAttribute('readonly', '');
  // Row tools, + Add, takes, files, Planning and Send for review are gone.
  for (const name of ['Move row 1 up', 'Add a row below row 1', 'Delete row 1', 'Turn row 1 into a section', 'Record row 1', 'Use a sound file for row 1', 'Move section up', 'Delete section',
    '+ Add row', '+ Add section', "Add to row 1's files", 'Open planning', 'Send for review']) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);
  }
  await expect(page.getByRole('button', { name: /^Remove / })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^(Edit|Rename) / })).toHaveCount(0); // no pencil on a link or a placeholder
  // The keys that add, move or delete a row do nothing.
  await dialogue.click();
  await page.keyboard.press('Control+Enter');
  await page.keyboard.press('Control+Shift+Backspace');
  await expect(page.locator('[data-row]')).toHaveCount((example.match(/^## \d+/gm) ?? []).length);
  expect(await readFile(page, SCRIPT)).toBe(out);

  // The flag is the row tool that stays, with its note.
  await page.getByRole('button', { name: 'Flag row 1' }).click();
  await page.getByLabel('Flag note, row 1').fill('Check the date');
  await page.getByLabel('Flag note, row 1').press('Enter');
  await expect(page.getByText('1 flagged')).toBeVisible();
  // Find stays, without Replace.
  await page.keyboard.press('Control+f');
  await page.getByRole('textbox', { name: 'Find', exact: true }).fill('leaf');
  await expect(page.getByRole('search').getByRole('status')).not.toHaveText('No matches');
  await expect(page.getByRole('button', { name: 'Replace all' })).toHaveCount(0);
  // Play and every Export stay.
  await expect(page.getByRole('banner').getByRole('button', { name: 'Play the script' })).toBeEnabled();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await expect(page.locator('.menu > button')).toHaveCount(10); // the exports and Screen with an assistant (WL-2f)
  await page.keyboard.press('Escape');
  expect(await readFile(page, SCRIPT)).toBe(out);
});

test('comments stay open on a published script; accepting a suggestion waits for Unpublish', async ({ page }) => {
  const suggestion = { v: 1, id: 'sug00001', kind: 'suggestion', who: 'Leo', when: '2026-12-10T09:30:00.000Z', row: 'k3f9a', field: 'dialogue', quote: 'tiny', replace: 'small', text: '' };
  await setUp(page, '#/Episode%2003', { ...published(), 'Episode 03/.studio/comments/20261210T093000000Z_sug00001.json': JSON.stringify(suggestion) });
  await tab(page, 'Review').click();
  const card = page.locator('article[data-id="sug00001"]');
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Accept' }).click();
  await expect(page.getByText('Published, so the script is locked. Unpublish to change it.')).toBeVisible();
  expect(await readFile(page, SCRIPT)).toBe(out);
  // A reply is written as ever.
  await card.getByRole('button', { name: 'Reply' }).click();
  await card.getByLabel('Reply').fill('After the next version.');
  await card.getByRole('button', { name: 'Reply' }).click();
  await expect.poll(async () => (await readJsonFiles<{ kind: string; text?: string }>(page, 'Episode 03/.studio/comments')).some((n) => n.text === 'After the next version.')).toBe(true);
  // History reads, and offers no Restore.
  await tab(page, 'History').click();
  await expect(page.getByText('Published').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Restore this version' })).toHaveCount(0);
});

test('the strip opens the Published video page, and Unpublish to edit puts the status back and unlocks', async ({ page }) => {
  await setUp(page, '#/Episode%2003', published());
  const strip = page.getByRole('note').filter({ hasText: 'Published, so the script is locked.' });
  await strip.getByRole('button', { name: 'Open the Published video page' }).click();
  // The page can still be changed while the script is locked.
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('A better title');
  await expect.poll(() => readFile(page, VIDEO)).toContain('title: A better title');
  await page.getByRole('button', { name: 'Back to the script' }).click();

  await strip.getByRole('button', { name: 'Unpublish to edit' }).click();
  await expect(strip).toHaveCount(0);
  await expect.poll(() => readFile(page, SCRIPT)).toContain('status: approved');
  await expect.poll(() => readFile(page, VIDEO)).not.toContain('published:');
  expect(await readFile(page, VIDEO)).toContain('title: A better title');
  const dialogue = page.getByLabel('Dialogue, row 1');
  await dialogue.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Again.');
  await expect(dialogue).toHaveValue(/ Again\.$/);
  await expect(page.getByRole('button', { name: '+ Add row' })).toBeVisible();
});

test('from another branch, the top bar names the published one; that branch is not locked, and cannot publish meanwhile', async ({ page }) => {
  await setUp(page, '#/Episode%2003', withBranch());
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.evaluate(() => localStorage.setItem('branch:Video Scripts/Episode 03', 'next0001'));
  await page.reload();
  const bar = page.getByRole('banner');
  await expect(bar.getByText('Published · Dec 10 · Working line')).toBeVisible();
  await expect(page.getByText('Published, so the script is locked.')).toHaveCount(0);
  // This branch is edited as usual.
  const dialogue = page.getByLabel('Dialogue, row 1');
  await dialogue.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' More.');
  await expect.poll(() => readFile(page, `${BRANCHES}/next0001/script.md`)).toContain(' More.');
  expect(await readFile(page, SCRIPT)).toBe(out);
  // The Published video page says where the video was made, in place of Publish.
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Published video' }).click();
  await expect(page.getByText('The video was made from that branch. Unpublish it there to publish this one.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Publish', exact: true })).toHaveCount(0);
});

test('published from a named branch: only that branch is locked, and the pill and the list name it', async ({ page }) => {
  const files = withBranch();
  files[SCRIPT] = status(example, 'approved');
  files[`${BRANCHES}/next0001/script.md`] = out;
  files[VIDEO] = video('next0001');
  await setUp(page, '', files);
  // The list: the chip names the branch.
  const row = page.getByRole('link', { name: /^How Photosynthesis Works/ });
  await expect(row).toContainText('Published · Next video');
  await expect(row).toContainText('How Photosynthesis Works, in 30 Seconds · Dec 10');
  await page.getByRole('button', { name: /^Published/ }).click();
  const card = page.getByRole('link', { name: /^How Photosynthesis Works, in 30 Seconds/ });
  await expect(card).toBeVisible();

  // The working line: open, with the pill naming the branch.
  await card.click();
  await expect(page.getByRole('banner').getByText('Published · Dec 10 · Next video')).toBeVisible();
  await expect(page.getByRole('button', { name: '+ Add row' })).toBeVisible();
  // The branch itself is the locked one.
  await page.evaluate(() => localStorage.setItem('branch:Video Scripts/Episode 03', 'next0001'));
  await page.reload();
  await expect(page.getByText('Published, so the script is locked.')).toBeVisible();
  await expect(page.getByRole('button', { name: '+ Add row' })).toHaveCount(0);
});
