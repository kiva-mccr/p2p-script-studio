import { expect, test } from './base';
import { EXAMPLE, listFiles, readFile } from './folder';

// Save a comment as a lesson (WL-1, Kiva 2026-12-11): a bookmark in each card's corner opens a window for the lesson
// in one line; the comment, its row and how it ended become a page in wiki/Lessons/; the bookmark then has a +.
const SCRIPT = 'Episode 03/script.md';
const COMMENTS = 'Episode 03/.studio/comments';
const id = (n: number) => EXAMPLE.match(new RegExp(`## ${n} <!-- id: (\\w+) -->`))![1];
const draft = EXAMPLE.replace('status: in review', 'status: draft');
const BEN: [string, string] = [`${COMMENTS}/20261110T090200Z_ben00001.json`, JSON.stringify({ v: 1, id: 'ben00001', kind: 'comment', who: 'Ben',
  when: '2026-11-10T09:02:00Z', row: id(4), field: 'dialogue', quote: '', text: 'Say where the oxygen goes too.' })];
const SAVED = '---\nlesson: Name where the oxygen goes\ncomment: ben00001\n---\n\n# Name where the oxygen goes\n';

const files = (more: Record<string, string> = {}) => ({ [SCRIPT]: draft, [BEN[0]]: BEN[1], ...more });

test('the bookmark saves a comment as a lesson page in the wiki, and then opens it', async ({ page, studio }) => {
  await studio.open(files());
  await page.getByRole('button', { name: '1 open comment on row 4' }).click();
  const card = page.getByRole('complementary', { name: 'Comments' }).getByRole('article', { name: 'Comment by Ben' });
  await card.getByRole('button', { name: 'Save as a lesson' }).click();
  const box = page.getByRole('dialog', { name: 'Save as a lesson' });
  await expect(box).toContainText('Row 4 as it is now');
  await expect(box.getByLabel('The lesson, in one line')).toBeFocused(); // typing goes straight in (site crawl, 2026-12-18)
  await expect(box).toContainText("Ben's comment");
  await expect(box).toContainText('How it ended: still open');
  // The lesson is needed before Save.
  await expect(box.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
  await box.getByLabel('The lesson, in one line').fill('Name where the oxygen goes');
  await box.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(box).toHaveCount(0);

  await expect.poll(() => listFiles(page, 'wiki/Lessons')).toEqual(['name-where-the-oxygen-goes.md']);
  const text = await readFile(page, 'wiki/Lessons/name-where-the-oxygen-goes.md');
  expect(text).toContain('lesson: Name where the oxygen goes\ncomment: ben00001\nkind: comment\n');
  expect(text).toContain('row: 4\n');
  expect(text).toContain('outcome: open\n');
  expect(text).toContain('**Ben** commented (Dialogue):\n\n> Say where the oxygen goes too.');

  // Saved: the bookmark has a +, and opens the page in the Wiki tab.
  await card.getByRole('button', { name: 'Saved as a lesson: open it' }).click();
  const wiki = page.getByRole('complementary', { name: 'Wiki' });
  await expect(wiki.getByRole('heading', { name: 'Name where the oxygen goes', level: 2 })).toBeVisible();
  await expect(wiki.getByRole('heading', { name: 'How it ended' })).toBeVisible();
  // Its facts (the front matter) and the title line that repeats the page's title stay hidden in the live box.
  await expect(wiki.getByText('comment: ben00001')).toHaveCount(0);
  await expect(wiki.getByText('## The row')).toHaveCount(0);
  await expect(wiki.getByText('The row', { exact: true })).toBeVisible();
});

test('a saved lesson is known on opening; the right-click menu saves too; Review shows it saved', async ({ page, studio }) => {
  await studio.open(files({ 'wiki/Lessons/name-where-the-oxygen-goes.md': SAVED }));
  await page.getByRole('button', { name: '1 open comment on row 4' }).click();
  const card = page.getByRole('complementary', { name: 'Comments' }).getByRole('article', { name: 'Comment by Ben' });
  await expect(card.getByRole('button', { name: 'Saved as a lesson: open it' })).toBeVisible();
  await card.locator('.who').first().click({ button: 'right' });
  await expect(page.getByRole('menuitem', { name: 'Open the lesson' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Save as a lesson' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: /^Review/ }).click();
  const inReview = page.getByRole('article', { name: 'Comment by Ben' });
  // No wiki beside Review: the bookmark only says it is saved.
  await expect(inReview.getByRole('button', { name: 'Saved as a lesson in the wiki' })).toHaveAttribute('aria-disabled', 'true');
});

test('the menu opens the window, and Cancel writes nothing', async ({ page, studio }) => {
  await studio.open(files());
  await page.getByRole('button', { name: '1 open comment on row 4' }).click();
  const card = page.getByRole('complementary', { name: 'Comments' }).getByRole('article', { name: 'Comment by Ben' });
  await card.locator('.who').first().click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Save as a lesson' }).click();
  const box = page.getByRole('dialog', { name: 'Save as a lesson' });
  await box.getByLabel('The lesson, in one line').fill('Not this one');
  await box.getByRole('button', { name: 'Cancel' }).click();
  await expect(box).toHaveCount(0);
  expect(await listFiles(page, 'wiki/Lessons').catch(() => [])).toEqual([]);
});

test('a lesson saved while its comment was open says how it ended once it is resolved (CM-6)', async ({ page, studio }) => {
  const open = SAVED.replace('comment: ben00001\n', 'comment: ben00001\nkind: comment\noutcome: open\nsaved-by: Kiva\n') +
    '\n## How it ended\n\nStill open when it was saved.\n\n## Notes\n\nKiva added this.\n';
  await studio.open(files({ 'wiki/Lessons/name-where-the-oxygen-goes.md': open }));
  await page.getByRole('button', { name: '1 open comment on row 4' }).click();
  const card = page.getByRole('complementary', { name: 'Comments' }).getByRole('article', { name: 'Comment by Ben' });
  await expect(card.getByRole('button', { name: 'Saved as a lesson: open it' })).toBeVisible();
  await card.getByRole('button', { name: 'Resolve' }).click();
  // Not while Undo is offered; then by itself.
  await expect(card).toContainText('Resolved.');
  expect(await readFile(page, 'wiki/Lessons/name-where-the-oxygen-goes.md')).toContain('outcome: open');
  await expect.poll(() => readFile(page, 'wiki/Lessons/name-where-the-oxygen-goes.md'), { timeout: 10000 }).toContain('outcome: resolved\n');
  expect(await readFile(page, 'wiki/Lessons/name-where-the-oxygen-goes.md')).toContain('decided-by: Sam\n');
  const text = await readFile(page, 'wiki/Lessons/name-where-the-oxygen-goes.md');
  expect(text).toMatch(/## How it ended\n\nResolved by Sam, \d{4}-\d\d-\d\d\.\n\n## Notes\n\nKiva added this\.\n/);
  expect(text).not.toContain('Still open');
});
