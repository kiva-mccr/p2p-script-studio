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
  // As the comment it came from (WL-3), its facts and headings left out; Edit page gives the text.
  await expect(wiki).toContainText('How Photosynthesis Works, row 4 · ');
  await expect(wiki).toContainText('Dialogue They turn it into sugar');
  await expect(wiki).toContainText('Say where the oxygen goes too.');
  await expect(wiki).toContainText('Still open when it was saved.');
  await expect(wiki.getByRole('heading', { name: 'How it ended' })).toHaveCount(0);
  await wiki.getByRole('button', { name: 'Edit page' }).click();
  await expect(wiki.getByRole('heading', { name: 'How it ended' })).toBeVisible();
  // The front matter and the title line that repeats the page's title stay hidden in the live box.
  await expect(wiki.getByText('comment: ben00001')).toHaveCount(0);
  await expect(wiki.getByText('## The row')).toHaveCount(0);
  await expect(wiki.getByText('The row', { exact: true })).toBeVisible();
  await wiki.getByRole('button', { name: 'Done' }).click();
  await expect(wiki.getByRole('button', { name: 'Edit page' })).toBeVisible();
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

// The wiki's Lessons (WL-3, Kiva's picks 2026-12-28): a group of their own, the newest three, each unfolding in place.
const page3 = (title: string, n: number, saved: string, quote = '') => `---\nlesson: ${title}\ncomment: c${n}\nkind: comment\nscript: Leaves\nrow: ${n}\nfield: Dialogue\nfrom: Ben\noutcome: resolved\nsaved: ${saved}\n---\n
# ${title}\n\n## The row\n\nFrom **Leaves**, row ${n}.\n\n- **Dialogue:** A leaf is a tiny factory.\n- **On screen:** A leaf.\n\n## The comment\n
**Ben** commented ${quote ? `on “${quote}” ` : ''}(Dialogue):\n\n> Is it, though?\n\n## Replies\n\n- **Ana:** Close enough.\n\n## How it ended\n\nResolved by Ana, ${saved}.\n`;
const four = {
  'wiki/Lessons/a.md': page3('Oldest of them', 1, '2025-03-01'), 'wiki/Lessons/b.md': page3('Newest of them', 2, '2025-03-09', 'tiny factory'),
  'wiki/Lessons/c.md': page3('Second of them', 3, '2025-03-08'), 'wiki/Lessons/d.md': page3('Third of them', 4, '2025-03-07'),
  'wiki/glossary.md': '# Glossary\n', 'wiki/wording-rules.md': '# Wording rules\n\n- Say petal, not leaf thing\n- One name for each part\n',
};
const openWiki = async (page: import('@playwright/test').Page) => {
  await page.getByRole('button', { name: 'Open the wiki' }).click();
  return page.getByRole('complementary', { name: 'Wiki' });
};

test('the wiki lists lessons apart from its pages, newest first, and one unfolds where it is (WL-3)', async ({ page, studio }) => {
  await studio.open(files(four));
  const wiki = await openWiki(page);
  const lessons = wiki.locator('button.lesson');
  await expect(wiki).toContainText('2 pages · 4 lessons');
  await expect(lessons).toHaveText([/^\s*Newest of them\s*Leaves, row 2 · Mar 9, 2025$/, /^\s*Second/, /^\s*Third/]);
  await expect(wiki.getByText('Lessons/')).toHaveCount(0);
  await wiki.getByRole('button', { name: 'Show all 4' }).click();
  await expect(lessons).toHaveCount(4);
  await lessons.first().click();
  await expect(lessons.first()).toHaveAttribute('aria-expanded', 'true');
  await expect(wiki.locator('mark')).toHaveText('tiny factory');
  await expect(wiki).toContainText('Is it, though?');
  await expect(wiki).not.toContainText('Close enough.'); // replies: on the page
  await wiki.getByRole('button', { name: 'Open page' }).click();
  await expect(wiki.getByRole('heading', { name: 'Newest of them', level: 2 })).toBeVisible();
  await expect(wiki).toContainText('Close enough.');
  await expect(wiki).toContainText('Resolved by Ana, Mar 9, 2025.');
  await expect(wiki.locator('mark')).toHaveText('tiny factory');
  // A search finds a lesson past the newest three, by the words on its page too.
  await wiki.getByRole('button', { name: '‹ Wiki' }).click();
  await wiki.getByLabel('Search the wiki').fill('oldest');
  await expect(lessons).toHaveText([/^\s*Oldest/]);
});

test('a page counts as lessons from its ⋯ menu, for everyone, and stops again (WL-3)', async ({ page, studio }) => {
  await studio.open(files({ 'wiki/wording-rules.md': four['wiki/wording-rules.md'], 'wiki/Lessons/a.md': four['wiki/Lessons/a.md'] }));
  const wiki = await openWiki(page);
  await expect(wiki).toContainText('1 page · 1 lesson');
  await wiki.getByRole('button', { name: /^Wording rules/ }).click();
  await wiki.getByRole('button', { name: 'More for this page' }).click();
  await page.getByRole('menuitem', { name: 'Count its list as lessons' }).click();
  await expect(wiki).toContainText('Each line of its lists is a lesson');
  await expect.poll(() => listFiles(page, '.studio/screenpages')).toHaveLength(1);
  expect(await readFile(page, 'wiki/wording-rules.md')).toBe(four['wiki/wording-rules.md']); // the page isn't touched
  await wiki.getByRole('button', { name: '‹ Wiki' }).click();
  await expect(wiki.locator('button.lesson')).toHaveText([/^\s*Oldest/, /^\s*Say petal, not leaf thing\s*Wording rules$/, /^\s*One name for each part/]);
  await wiki.locator('button.lesson').nth(1).click();
  await wiki.getByRole('button', { name: 'Open page' }).click();
  await expect(wiki.getByRole('heading', { name: 'Wording rules', level: 2 })).toBeVisible();
  await wiki.getByRole('button', { name: 'More for this page' }).click();
  await page.getByRole('menuitem', { name: 'Stop counting its list as lessons' }).click();
  await expect(wiki).not.toContainText('Each line of its lists is a lesson');
  await wiki.getByRole('button', { name: '‹ Wiki' }).click();
  await expect(wiki).toContainText('1 page · 1 lesson');
});

test('what someone added to a lesson shows under its card, links and all; typing never takes the box away (WL-3)', async ({ page, studio }) => {
  const added = `${four['wiki/Lessons/a.md']}\n## Notes\n\nSee [[Glossary]].\n`;
  await studio.open(files({ 'wiki/glossary.md': '# Glossary\n', 'wiki/Lessons/a.md': added, 'wiki/Lessons/b.md': four['wiki/Lessons/b.md'].replace('# Newest of them\n', '# Newest of them\n\nx\n') }));
  const wiki = await openWiki(page);
  await wiki.getByRole('button', { name: /Newest of them/ }).click();
  await wiki.getByRole('button', { name: 'Open page' }).click();
  // A line of its own under the title: the text box. Taking it out makes the page a lesson's again, box and cursor kept.
  await wiki.getByText('x', { exact: true }).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  await expect(wiki.getByRole('button', { name: 'Done' })).toBeVisible();
  await expect(wiki.locator('.cm-content').first()).toBeFocused();
  await wiki.getByRole('button', { name: 'Done' }).click();
  await expect(wiki.getByRole('button', { name: 'Edit page' })).toBeVisible();
  await wiki.getByRole('button', { name: '‹ Wiki' }).click();
  await wiki.getByRole('button', { name: /Oldest of them/ }).click();
  await wiki.getByRole('button', { name: 'Open page' }).click();
  await wiki.getByRole('link', { name: 'Glossary' }).or(wiki.getByRole('button', { name: 'Glossary' })).click();
  await expect(wiki.getByRole('heading', { name: 'Glossary', level: 2 })).toBeVisible();
});
