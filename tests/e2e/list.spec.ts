import { expect, test, type Page } from './base';
import { INTROS } from '../../src/lib/intros';
import { readFileSync } from 'node:fs';
import { readFile, setUp } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');

test('lists each script with its title and status', async ({ page }) => {
  await setUp(page, '', {
    'Episode 03/script.md': example,
    'Trailer/script.md': '---\ntitle: Trailer · Season 1\n---\n',
    'Not a script/notes.txt': 'hello',
  });
  const rows = page.locator('a.row');
  await expect(rows).toHaveCount(2);
  await expect(page.getByRole('link', { name: /How Photosynthesis Works.*In review/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Trailer · Season 1\s*Draft/ })).toBeVisible();
  await page.getByRole('link', { name: /How Photosynthesis Works/ }).click();
  await expect(page).toHaveURL(/#\/Episode%2003$/);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
});

test('a new script opens ready to write, with you as its author', async ({ page }) => {
  await setUp(page);
  await page.getByRole('button', { name: 'New script' }).click();
  await page.getByLabel('Name of the new script').fill('Episode 05: Food Chains');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page).toHaveURL(/#\/Episode%2005%20Food%20Chains$/);
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('');
  const text = await readFile(page, 'Episode 05 Food Chains/script.md');
  expect(text).toContain('title: Episode 05: Food Chains');
  expect(text).toContain('authors: [Sam]');
  await page.getByRole('link', { name: 'Video Scripts' }).click();
  await expect(page.getByRole('link', { name: /Episode 05: Food Chains/ })).toBeVisible();
});

test('a name already used is refused plainly', async ({ page }) => {
  await setUp(page, '', { 'Trailer/script.md': '' });
  await page.getByRole('button', { name: 'New script' }).click();
  await page.getByLabel('Name of the new script').fill('trailer');
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('alert')).toHaveText('There is already a script called "trailer".');
});

test("picking one script's folder says which folder to pick", async ({ page }) => {
  await setUp(page, '', { 'script.md': example });
  await expect(page.getByRole('heading', { name: "This is one script's folder" })).toBeVisible();
});

test('an empty name is refused in the page', async ({ page }) => {
  await setUp(page);
  await page.getByRole('button', { name: 'New script' }).click();
  await page.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('alert')).toHaveText('Type a name for the script.');
});

// RV-14: what waits for you, from History and comment files written as other people would.
const json = (o: object) => JSON.stringify({ v: 1, ...o });
const version = (id: string, who: string, note: string, when: string) =>
  json({ id, parents: [], who, when, kind: 'review', note, sha256: '', text: '' });
const comment = (id: string, who: string, kind: string, when: string, about?: string) =>
  json({ id, who, kind, when, text: 'Hi', row: 'r1', field: 'dialogue', quote: '', ...(about ? { about } : {}) });

test('For me shows only the scripts waiting for you, with labels saying why', async ({ page }) => {
  await setUp(page, '', {
    'Ep 03/script.md': '---\ntitle: Ep 03\nstatus: in review\n---\n',
    'Ep 03/.studio/versions/20261109T140000Z_a.json': version('a', 'Ana', 'Sent for review', '2026-11-09T14:00:00Z'),
    'Ep 03/.studio/comments/20261109T141000Z_c.json': comment('c', 'Sam', 'comment', '2026-11-09T14:10:00.000Z'),
    'Ep 03/.studio/comments/20261109T142000Z_d.json': comment('d', 'Ana', 'reply', '2026-11-09T14:20:00.000Z', 'c'),
    'Ep 04/script.md': '---\ntitle: Ep 04\nstatus: draft\n---\n',
    'Ep 04/.studio/versions/20261109T140000Z_b.json': version('b', 'Sam', 'Sent for review', '2026-11-09T14:00:00Z'),
    'Ep 04/.studio/versions/20261109T150000Z_e.json': version('e', 'Ana', 'Sent back to writer', '2026-11-09T15:00:00Z'),
    'Ep 05/script.md': '---\ntitle: Ep 05\nstatus: in review\n---\n',
    'Ep 05/.studio/versions/20261109T140000Z_f.json': version('f', 'Sam', 'Sent for review', '2026-11-09T14:00:00Z'),
    'Ep 06/script.md': '---\ntitle: Ep 06\nstatus: approved\n---\n',
  });
  const rows = page.locator('a.row');
  await expect(rows).toHaveCount(4);
  await expect(page.getByRole('link', { name: /Ep 03\s*Your review\s*1 reply/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Ep 04\s*Sent back to you/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'For me 2' })).toBeVisible();

  await page.getByRole('button', { name: /For me/ }).click();
  await expect(rows).toHaveCount(2);
  await expect(page.getByRole('link', { name: /Ep 05/ })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: /For me/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(rows).toHaveCount(2);
  await page.getByRole('button', { name: /^All/ }).click();
  await expect(rows).toHaveCount(4);
});

test('For me counts the missing shots given to you to find (#211)', async ({ page }) => {
  const files = (title: string, who: string) => `---\ntitle: ${title}\n---\n\n## 1 <!-- id: aaaaa -->\nDialogue: Hi\n\nOn screen:\n\nFiles:\n- Drone shot (to find: ${who})\n- Map (to find: sam)\n`;
  await setUp(page, '', { 'Ep 07/script.md': files('Ep 07', 'Ana, Sam'), 'Ep 08/script.md': files('Ep 08', 'Ana').replace('sam', 'Lee') });
  await expect(page.getByRole('link', { name: /Ep 07\s*2 to find/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'For me 1' })).toBeVisible();
});

test('For me with nothing waiting says so, with a way back to all', async ({ page }) => {
  await setUp(page, '', { 'Ep 06/script.md': '---\ntitle: Ep 06\nstatus: approved\n---\n' });
  await page.getByRole('button', { name: /For me/ }).click();
  await expect(page.getByRole('heading', { name: 'Nothing waiting for you' })).toBeVisible();
  await page.getByRole('button', { name: 'Show all 1' }).click();
  await expect(page.locator('a.row')).toHaveCount(1);
});

// Two replies to Sam on Ep 03 (CM-5).
const withReplies = (page: Page, status = 'draft') => {
  const row = (n: number) => example.match(new RegExp(`## ${n} <!-- id: (\\w+) -->`))![1];
  const say = (id: string, who: string, kind: string, when: string, text: string, at: string, about?: string) =>
    json({ id, who, kind, when, text, row: at, field: 'on_screen', quote: '', ...(about ? { about } : {}) });
  return setUp(page, '', {
    'Ep 03/script.md': example.replace('status: in review', `status: ${status}`),
    'Ep 03/.studio/comments/20261109T141000Z_c.json': say('c1', 'Sam', 'comment', '2026-11-09T14:10:00.000Z', 'Real leaf?', row(1)),
    'Ep 03/.studio/comments/20261109T142000Z_d.json': say('d1', 'Ana', 'reply', '2026-11-09T14:20:00.000Z', 'I can film one on Friday.', row(1), 'c1'),
    'Ep 03/.studio/comments/20261109T143000Z_e.json': say('c2', 'Sam', 'comment', '2026-11-09T14:30:00.000Z', 'Too fast?', row(3)),
    'Ep 03/.studio/comments/20261109T150000Z_f.json': say('d2', 'Leo', 'reply', '2026-11-09T15:00:00.000Z', 'Slowed it down.', row(3), 'c2'),
  });
};

test('For me lists replies to you, newest first; one opens its script at the comment and leaves the list (CM-5)', async ({ page }) => {
  await withReplies(page);
  await page.getByRole('button', { name: /For me/ }).click();
  const list = page.getByRole('region', { name: 'Replies to you' });
  const replies = list.getByRole('link');
  await expect(replies).toHaveCount(2);
  await expect(replies.first()).toContainText('Leo replied on How Photosynthesis Works · row 3 · On screen');
  await expect(replies.nth(1)).toContainText('Ana replied on How Photosynthesis Works · row 1 · On screen “I can film one on Friday.”');
  await replies.nth(1).click();
  await expect(page).toHaveURL(/#\/Ep%2003$/);
  const card = page.getByRole('complementary', { name: 'Comments' }).getByRole('article', { name: 'Comment by Sam' }).filter({ hasText: 'Real leaf?' });
  await expect(card).toHaveClass(/active/);
  await page.getByRole('link', { name: 'Back to Video Scripts' }).click();
  await expect(replies).toHaveCount(1);
  await expect(replies.first()).toContainText('Leo replied');
});

test('replies on an archived script stay off the list, with the script (code audit 2026-12-17, KP-68)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('list-replies', 'tab'));
  await withReplies(page, 'archived');
  const show = page.getByRole('group', { name: 'Show' });
  await expect(show.getByRole('button', { name: 'Replies', exact: true })).toBeVisible(); // no count beside it
  await show.getByRole('button', { name: 'Replies', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Replies to you' }).getByRole('link')).toHaveCount(0);
});

test('the replies ask once where they show; Own tab moves them to a Replies tab, Off hides them (CM-5)', async ({ page }) => {
  await page.addInitScript((met) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('helpers-met', met);
  }, INTROS.map((i) => i.id).filter((id) => id !== 'replies-ask').join(' '));
  await withReplies(page);
  const show = page.getByRole('group', { name: 'Show' });
  await show.getByRole('button', { name: /For me/ }).click();
  const ask = page.getByRole('region', { name: 'Where should replies show?' });
  await expect(ask.getByRole('button')).toHaveText(['Keep here', 'Own tab', 'Off']);
  await ask.getByRole('button', { name: 'Own tab' }).click();
  await expect(ask).toHaveCount(0);
  // For me keeps the script, without the list; the Replies tab holds the list and counts it.
  await expect(page.locator('a.row')).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Replies to you' })).toHaveCount(0);
  await show.getByRole('button', { name: 'Replies 2' }).click();
  await expect(page.getByRole('region', { name: 'Replies to you' }).getByRole('link')).toHaveCount(2);
  await expect(page.locator('a.row')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('helpers-met'))).toContain('replies-ask');
  // Asked once: back on the list it doesn't ask again. Settings › Script list changes it.
  await page.reload();
  await expect(page.getByRole('region', { name: 'Replies to you' }).getByRole('link')).toHaveCount(2);
  await expect(ask).toHaveCount(0);
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('radiogroup', { name: 'Shows' }).getByRole('radio', { name: 'Replies' })).toBeChecked();
  await page.getByRole('radiogroup', { name: 'Replies to you' }).getByRole('radio', { name: 'Off' }).check();
  await page.keyboard.press('Escape');
  await expect(show.getByRole('button', { name: /^Replies/ })).toHaveCount(0);
  await expect(show.getByRole('button', { name: /For me/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('a.row')).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Replies to you' })).toHaveCount(0);
});

test('after New script, typing goes straight into the name box (site crawl, 2026-12-18)', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByRole('button', { name: 'New script' }).first().click();
  await page.keyboard.type('Why the sky is blue');
  await expect(page.getByLabel('Name of the new script')).toHaveValue('Why the sky is blue');
});
