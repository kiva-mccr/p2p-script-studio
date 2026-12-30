import { expect, test, type Locator, type Page } from './base';
import { EXAMPLE, listFiles, readFile, writeFile } from './folder';

// The pre-screen (WL-2a, Kiva's picks 2026-12-25): rows whose words match a saved lesson or a suggestion accepted
// before, in this script or another, as one folded line under Write's comments; "Doesn't apply" sets one aside.
const id = (n: number) => EXAMPLE.match(new RegExp(`## ${n} <!-- id: (\\w+) -->`))![1];
const draft = EXAMPLE.replace('status: in review', 'status: draft');
const note = (dir: string, name: string, n: object) => ({ [`${dir}/.studio/comments/${name}.json`]: JSON.stringify({ v: 1, ...n }) });
const LESSON = [
  '---', 'lesson: Show the real thing, not an actor', 'comment: old00001', 'kind: comment', 'script: How Soil Forms', 'row: 7', 'field: On screen', 'outcome: resolved', '---', '',
  '# Show the real thing, not an actor', '', '## The row', '', 'From **How Soil Forms**, row 7.', '', '- **On screen:** A student takes a deep breath.', '',
  '## The comment', '', '**Ana** commented on “deep breath” (On screen):', '', '> Film the forest instead.', '',
].join('\n');
const files = {
  'Episode 03/script.md': draft,
  ...note('Episode 03', '20261110T090200Z_open0001', { id: 'open0001', kind: 'comment', who: 'Ben', when: '2026-11-10T09:02:00Z', row: id(1), field: 'dialogue', quote: '', text: 'Nice opening.' }),
  'wiki/Lessons/show-the-real-thing.md': LESSON,
  // Another script, where "simple" was replaced once.
  'Episode 04/script.md': draft.replace('title: How Photosynthesis Works', 'title: How Volcanoes Erupt'),
  ...note('Episode 04', '20261109T111000Z_sugg0001', { id: 'sugg0001', kind: 'suggestion', who: 'Ana', when: '2026-11-09T11:10:00Z', row: id(2), field: 'dialogue', quote: 'simple', replace: 'everyday' }),
  ...note('Episode 04', '20261109T115900Z_acpt0001', { id: 'acpt0001', kind: 'accept', who: 'Jo', when: '2026-11-09T11:59:00Z', about: 'sugg0001' }),
};
const HIDES = 'Episode 03/.studio/prescreen';
// Doesn't apply, and past the line for why (WL-7).
const setAside = async (card: Locator) => {
  await card.getByRole('button', { name: "Doesn't apply" }).click();
  await card.getByRole('button', { name: 'Save', exact: true }).click();
};
// Resolve comes once a note is said to apply (WL-7).
const resolveNote = async (card: Locator) => {
  await card.getByRole('button', { name: 'Applies' }).click();
  await card.getByRole('button', { name: 'Save', exact: true }).click();
  await card.getByRole('button', { name: 'Resolve' }).click();
};

test('rows that match a past lesson or an accepted suggestion fold under the comments; one can be set aside', async ({ page, studio }) => {
  await studio.open(files);
  await page.getByRole('button', { name: '1 open comment on row 1' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  // Folded: one line, no cards.
  const fold = panel.getByRole('button', { name: 'Past lessons · 2 may apply' });
  await expect(fold).toHaveAttribute('aria-expanded', 'false');
  await expect(panel.getByRole('article', { name: /^Past lesson/ })).toHaveCount(0);
  await fold.click();

  const two = panel.getByRole('article', { name: 'Past lesson for row 2' });
  await expect(two).toContainText('Say “everyday”, not “simple”');
  await expect(two).toContainText('Matched on “simple” · from How Volcanoes Erupt');
  await expect(two.getByRole('button', { name: 'Open lesson' })).toHaveCount(0); // a suggestion has no page
  const five = panel.getByRole('article', { name: 'Past lesson for row 5' });
  await expect(five).toContainText('Show the real thing, not an actor');
  await expect(five).toContainText('Matched on “deep … breath … breathing” · from How Soil Forms, row 7'); // "breathing" in Dialogue goes on from "breath"

  // Doesn't apply: gone for this row, a file for everyone, and Undo brings it back.
  await setAside(two);
  await expect(two).toHaveCount(0);
  await expect(panel.getByRole('button', { name: 'Past lessons · 1 may apply' })).toBeVisible();
  await expect.poll(() => listFiles(page, HIDES)).toHaveLength(1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(two).toBeVisible();
  await expect.poll(() => listFiles(page, HIDES)).toHaveLength(0);

  // Set aside again, and it stays aside after a reload.
  await setAside(two);
  await expect(two).toHaveCount(0);
  await expect.poll(() => listFiles(page, HIDES)).toHaveLength(1);
  await page.reload();
  await expect(panel.getByRole('button', { name: 'Past lessons · 1 may apply' })).toBeVisible();

  // Typing the words away takes the match with them: the line goes.
  await page.getByLabel('On screen, row 5').fill('Cut to the forest canopy.');
  await expect(panel.getByRole('button', { name: /^Past lessons/ })).toHaveCount(0);
});

test('a lesson opens in the Wiki, and a click on its card goes to the row', async ({ page, studio }) => {
  await studio.open(files);
  await page.getByRole('button', { name: '1 open comment on row 1' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  await panel.getByRole('button', { name: 'Past lessons · 2 may apply' }).click();
  const five = panel.getByRole('article', { name: 'Past lesson for row 5' });
  await five.locator('.where').click({ button: 'right' });
  await expect(page.getByRole('menuitem', { name: "Doesn't apply" })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Open the lesson' }).click();
  await expect(page.getByRole('complementary', { name: 'Wiki' }).getByRole('heading', { name: 'Show the real thing, not an actor', level: 2 })).toBeVisible();
});

// Screening with an assistant (WL-2f, Kiva's Go 2026-12-28): the script, the lessons and the brief are copied by
// hand, and the pasted answer comes back as cards under Past lessons. Flags and swaps of 8 words at most; the
// answer is plain words and never changes the script.
test('the script is copied for an assistant, and its pasted answer shows as cards that change nothing', async ({ page, studio, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await studio.open({ ...files, 'wiki/screening-guide.md': '# Screening guide\n\nCheck the tone is warm.\n' });
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Screen with an assistant…' }).click();
  const win = page.getByRole('dialog', { name: 'Screen with an assistant' });
  await expect(win).toContainText('2 past lessons and accepted suggestions');
  await expect(win).toContainText('The brief: the wiki page “Screening guide”');
  await expect(win).toContainText('Only paste this into an assistant your workplace has approved');
  await win.getByRole('button', { name: 'Copy for an assistant' }).click();
  await expect(win.getByRole('button', { name: 'Copied' })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('Never rewrite a row');
  expect(copied).toContain('[L-00001] Show the real thing, not an actor (about the words “deep breath”)');
  expect(copied).toContain('[L-g0001] Say “everyday”, not “simple”');
  expect(copied).toContain('Check the tone is warm.');
  expect(copied).toContain('SCRIPT: How Photosynthesis Works');
  expect(copied).toMatch(/ROW 2\nDialogue: .*simple/);
  expect(copied).not.toContain('Ben'); // who commented stays in the folder

  // The answer: one flag by a lesson with a short swap, one whole rewrite (its swap is left out), one line for a
  // row that isn't there, and markup that must stay words.
  const before = await readFile(page, 'Episode 03/script.md');
  const add = win.getByRole('button', { name: 'Add the notes' });
  await expect(add).toBeDisabled();
  await win.getByLabel("The assistant's answer").fill([
    'Here are my flags:',
    'ROW 2 | simple | The team says everyday for this. | everyday | L-g0001',
    'ROW 5 | deep breath | <img src=x onerror="document.title=1"> Show the forest. | Instead the whole forest breathes in and out slowly all day long | EDITOR',
    'ROW 99 | x | No such row. | - | EDITOR',
  ].join('\n'));
  await expect(win.getByRole('status')).toContainText("2 notes read. 1 suggestion over 8 words left out. 1 line couldn't be read.");
  await add.click();
  await expect(win).toHaveCount(0);
  await expect(page.getByText('2 notes added under Past lessons, in Comments.')).toBeVisible();

  await page.getByRole('button', { name: '1 open comment on row 1' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  await panel.getByRole('button', { name: 'Past lessons · 4 may apply' }).click();
  const two = panel.getByRole('article', { name: "Assistant's note for row 2" });
  await expect(two).toContainText('row 2 · from the assistant');
  await expect(two).toContainText('The team says everyday for this.');
  await expect(two).toContainText('Suggests “everyday”');
  await expect(two).toContainText('On “simple” · lesson: Say “everyday”, not “simple”');
  const five = panel.getByRole('article', { name: "Assistant's note for row 5" });
  await expect(five).toContainText('<img src=x onerror="document.title=1"> Show the forest.'); // as words
  await expect(five.locator('img')).toHaveCount(0);
  await expect(five).not.toContainText('Suggests');
  await expect(five).toContainText('On “deep breath” · screening editor');
  // Nothing on a note writes to the script (the first button is the bookmark, WL-5).
  await expect(two.getByRole('button')).toHaveText(['', 'Applies', "Doesn't apply"]);
  expect(await readFile(page, 'Episode 03/script.md')).toBe(before);
  await expect.poll(() => listFiles(page, 'Episode 03/.studio/screening')).toHaveLength(1);

  // Set aside, for everyone and after a reload; typing the flagged words away takes the other with them.
  await setAside(two);
  await expect(two).toHaveCount(0);
  await expect.poll(() => listFiles(page, HIDES)).toHaveLength(1);
  await page.reload();
  await expect(panel.getByRole('button', { name: 'Past lessons · 3 may apply' })).toBeVisible();
  await page.getByLabel('On screen, row 5').fill('Cut to the forest canopy.');
  await expect(panel.getByRole('button', { name: 'Past lessons · 1 may apply' })).toBeVisible();
});

// Wiki pages to check against (WL-2g, Kiva's picks 2026-12-28): added in the window, remembered for everyone in the
// folder, each rule copied as a lesson; a note that goes by one names its page and opens it.
test('a wiki page of wording rules is added to the copy, remembered, and named on the note that comes back', async ({ page, studio, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await studio.open({
    ...files,
    'wiki/wording-rules.md': '# Wording rules\n\n- Say "people", not "folk".\n- No fancy words.\n\n![[chart.png]]\n',
    'wiki/Guides/filming.md': '# Filming\n\nTwo takes.\n',
    'wiki/screening-guide.md': '# Screening guide\n\nCheck the tone is warm.\n',
  });
  const open = async () => {
    await page.getByRole('button', { name: 'Export / Share' }).click();
    await page.getByRole('button', { name: 'Screen with an assistant…' }).click();
  };
  await open();
  const win = page.getByRole('dialog', { name: 'Screen with an assistant' });
  const add = win.getByRole('button', { name: 'Add a page' });
  await add.click();
  // Lessons and the brief are copied anyway: not offered.
  await expect(win.locator('.item .name')).toHaveText(['Guides/Filming', 'Wording rules']);
  const find = win.getByLabel('Find a page');
  await find.press('Escape'); // the box, not the window
  await expect(find).toHaveCount(0);
  await add.click();
  await win.locator('.item').first().press('Escape'); // from a page in it too
  await expect(find).toHaveCount(0);
  await add.click();
  await find.fill('word');
  await find.press('Enter');
  await expect(win).toContainText('2 lessons, about 7 words.');
  await win.getByRole('button', { name: 'Copy for an assistant' }).click();
  await expect(win.getByRole('button', { name: 'Copied' })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('LESSONS from “Wording rules”');
  expect(copied).not.toContain('chart.png');
  expect(copied).not.toContain('Two takes.');
  const code = /\[(L-\w+)\] No fancy words\./.exec(copied)![1];
  await expect.poll(() => listFiles(page, '.studio/screenpages')).toHaveLength(1);

  // Still there after a reload; an answer pasted then names the rule by its code.
  await page.reload();
  await open();
  await expect(win.getByRole('button', { name: 'Take off Wording rules' })).toBeVisible();
  await win.getByLabel("The assistant's answer").fill(`ROW 2 | simple | A fancy word. | - | ${code}`);
  await win.getByRole('button', { name: 'Add the notes' }).click();
  await page.getByRole('button', { name: '1 open comment on row 1' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  await panel.getByRole('button', { name: 'Past lessons · 3 may apply' }).click();
  const two = panel.getByRole('article', { name: "Assistant's note for row 2" });
  await expect(two).toContainText('lesson from Wording rules: No fancy words.');
  await two.getByRole('button', { name: 'Open page' }).click();
  await expect(page.getByRole('complementary', { name: 'Wiki' }).getByRole('heading', { name: 'Wording rules', level: 2 })).toBeVisible();

  // Taken off: the copy is as it was before.
  await open();
  await win.getByRole('button', { name: 'Take off Wording rules' }).click();
  await expect(win).toContainText('each rule counts as a lesson');
  await expect.poll(() => listFiles(page, '.studio/screenpages')).toHaveLength(2);
});

// The words a card is about are marked in the rows (WL-2e, Kiva's picks 2026-12-28): blue and dashed while the list is
// open, the clicked card's stronger, a note on a whole row as a line at the row's edge.
const flag = (row: string, words: string, text: string) => ({ row, words, note: text, swap: '', lesson: '', path: '' });
const marked = (page: Page, name: string) => page.evaluate((name) => [...(CSS.highlights.get(name) ?? [])].map((mark) => {
  const range = document.createRange();
  range.setStart(mark.startContainer, mark.startOffset);
  range.setEnd(mark.endContainer, mark.endOffset);
  return range.toString();
}).sort(), name);

test("the words the cards are about are marked in the rows while the list is open, the clicked card's stronger", async ({ page, studio }) => {
  await studio.open({
    'Episode 03/script.md': draft
      .replace('three simple ingredients', 'three **simple** ingredients')
      .replace('now [@how-leaves-make-food].', 'now [@how-leaves-make-food], “free”.')
      .replace('A glucose molecule builds', 'With $x^2$ it builds'),
    ...note('Episode 03', '20261110T090200Z_open0001', { id: 'open0001', kind: 'comment', who: 'Ben', when: '2026-11-10T09:02:00Z', row: id(1), field: 'dialogue', quote: '', text: 'Nice opening.' }),
    'Episode 03/.studio/screening/20261228T150000Z_abc12345.json': JSON.stringify({ v: 1, who: 'Ana', when: '2026-12-28T15:00:00Z', notes: [
      flag(id(1), '', 'Two ideas in one row.'),
      flag(id(2), 'Three simple  ingredients', 'It takes more.'), // other case and spacing, across bold
      flag(id(4), 'x^2 it', 'What is this?'), // an equation, and never the "it" inside "With"
      flag(id(5), 'now, "free"', 'Odd word.'), // past a citation, straight quote marks
    ] }),
  });
  await page.getByRole('button', { name: '1 open comment on row 1' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  const fold = panel.getByRole('button', { name: 'Past lessons · 4 may apply' });
  await expect(fold).toBeVisible();
  expect(await marked(page, 'note')).toEqual([]);
  await fold.click();
  await expect.poll(() => marked(page, 'note')).toHaveLength(3);
  const all = await marked(page, 'note');
  expect(all).toContain('three simple ingredients');
  expect(all.some((words) => words.startsWith('now') && words.endsWith('“free”'))).toBe(true);
  const row = (n: number) => page.locator(`[data-row="${id(n)}"]`);
  await expect(row(1)).toHaveClass(/\bnoted\b/);
  await expect(row(2)).not.toHaveClass(/\bnoted\b/);
  await expect(panel.getByRole('article', { name: "Assistant's note for row 1" })).toContainText('On the whole row · screening editor');

  await panel.getByRole('article', { name: "Assistant's note for row 2" }).click();
  await expect.poll(() => marked(page, 'note-on')).toEqual(['three simple ingredients']);
  await expect.poll(() => marked(page, 'note')).toHaveLength(2);

  // Set aside, its mark goes; folded, they all do.
  await setAside(panel.getByRole('article', { name: "Assistant's note for row 2" }));
  await expect.poll(() => marked(page, 'note-on')).toEqual([]);
  await panel.getByRole('button', { name: 'Past lessons · 3 may apply' }).click();
  await expect.poll(() => marked(page, 'note')).toEqual([]);
  await expect(row(1)).not.toHaveClass(/\bnoted\b/);
});

test('the words a past lesson matched on are marked too, and go as they are typed away', async ({ page, studio }) => {
  await studio.open(files);
  await page.getByRole('button', { name: '1 open comment on row 1' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  await panel.getByRole('button', { name: 'Past lessons · 2 may apply' }).click();
  await expect.poll(() => marked(page, 'note')).toEqual(['breath', 'breathing', 'deep', 'simple']);
  await page.getByLabel('Dialogue, row 2').fill('It needs three ingredients.');
  await page.getByLabel('Dialogue, row 2').blur();
  await expect.poll(() => marked(page, 'note')).toEqual(['breath', 'breathing', 'deep']);
});

// Discard (WL-4, Kiva's picks and Go 2026-12-28): the pasted notes go at once, for everyone, the app's own matches
// stay, Undo brings them back, and an updated answer can be added after.
test('an answer goes by the row numbers it was given, though the script was left and changed since', async ({ page, studio, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await studio.open(files);
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Screen with an assistant…' }).click();
  const win = page.getByRole('dialog', { name: 'Screen with an assistant' });
  await win.getByRole('button', { name: 'Copy for an assistant' }).click();
  await expect(win.getByRole('button', { name: 'Copied' })).toBeVisible();
  // Off to the list, where a colleague's new first row arrives; then back.
  await page.evaluate(() => void (location.hash = '#/'));
  await expect(page.getByRole('link', { name: /How Volcanoes Erupt/ })).toBeVisible();
  await writeFile(page, 'Episode 03/script.md', draft.replace('## 1 <!--', '## 1 <!-- id: newr1 -->\nDialogue:\nWelcome back.\n\n## 2 <!--'), { outside: true });
  await page.evaluate(() => void (location.hash = '#/Episode%2003'));
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('Welcome back.');
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Screen with an assistant…' }).click();
  await win.getByLabel("The assistant's answer").fill('ROW 2 | simple | A fancy word. | - | EDITOR');
  await win.getByRole('button', { name: 'Add the note' }).click();
  await page.getByRole('button', { name: '1 open comment on row 2' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  await panel.getByRole('button', { name: /^Past lessons/ }).click();
  await expect(panel.getByRole('article', { name: "Assistant's note for row 3" })).toContainText('A fancy word.');
});

test("the assistant's notes are discarded at once, with Undo, and a new answer shows as usual", async ({ page, studio }) => {
  await studio.open(files);
  const paste = async (answer: string) => {
    await page.getByRole('button', { name: 'Export / Share' }).click();
    await page.getByRole('button', { name: 'Screen with an assistant…' }).click();
    const win = page.getByRole('dialog', { name: 'Screen with an assistant' });
    await win.getByLabel("The assistant's answer").fill(answer);
    await win.getByRole('button', { name: 'Add the notes' }).click();
    await expect(win).toHaveCount(0);
  };
  await page.getByRole('button', { name: '1 open comment on row 1' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  const fold = panel.getByRole('button', { name: /^Past lessons/ });
  const discard = panel.getByRole('button', { name: "Discard assistant's notes" });
  await fold.click();
  await expect(fold).toHaveText(/2 may apply/);
  await expect(discard).toHaveCount(0); // nothing from an assistant yet

  await paste('ROW 2 | simple | Too plain. | everyday | EDITOR\nROW 5 | - | Two ideas at once. | - | EDITOR');
  await expect(fold).toHaveText(/4 may apply/);
  await discard.click();
  await expect(page.getByText("The assistant's 2 notes discarded.")).toBeVisible();
  await expect(fold).toHaveText(/2 may apply/);
  await expect(panel.getByRole('article', { name: /^Assistant's note/ })).toHaveCount(0);
  await expect(panel.getByRole('article', { name: /^Past lesson/ })).toHaveCount(2);
  await expect(discard).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(fold).toHaveText(/4 may apply/);

  // Discarded again, it stays so after a reload; an updated answer shows as usual.
  await discard.click();
  await expect(fold).toHaveText(/2 may apply/);
  await page.reload();
  await fold.click();
  await expect(fold).toHaveText(/2 may apply/);
  await paste('ROW 2 | simple | Still too plain. | - | EDITOR');
  await expect(fold).toHaveText(/3 may apply/);
  await expect(panel.getByRole('article', { name: "Assistant's note for row 2" })).toContainText('Still too plain.');
});

// Notes teach as comments do (WL-5, Kiva's picks and Go 2026-12-28): a bookmark and Resolve on each, a fold of the
// resolved ones, a used swap counts as an accepted suggestion, and the next copy says what was set aside anywhere.
test("an assistant's notes are resolved, saved as lessons and learned from in the next copy", async ({ page, studio, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const answer = (name: string, notes: object[]) => ({ [`${name}/.studio/screening/20261228T150000Z_abc12345.json`]: JSON.stringify({ v: 1, who: 'Ana', when: '2026-12-28T15:00:00Z', notes }) });
  await studio.open({
    ...files,
    ...answer('Episode 03', [
      flag(id(1), '', 'Two ideas in one row.'),
      { ...flag(id(2), 'three simple ingredients', 'It talks down.'), swap: 'three ingredients' },
      flag(id(3), 'chloroplasts', 'Nobody knows this word.'),
      flag(id(4), '', 'Slow row.'),
    ]),
    ...answer('Episode 04', [flag(id(1), 'tiny factory', 'Too cute.')]),
    'Episode 04/.studio/prescreen/20261228T160000Z_hide0001.json': JSON.stringify({ v: 1, lesson: '20261228T150000Z_abc12345#0', row: id(1), who: 'Ana', when: '2026-12-28T16:00:00Z' }),
  });
  await page.getByRole('button', { name: '1 open comment on row 1' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  const fold = panel.getByRole('button', { name: /^Past lessons/ });
  await expect(fold).toHaveText(/6 may apply/);
  await fold.click();
  const card = (n: number) => panel.getByRole('article', { name: `Assistant's note for row ${n}` });
  const done = panel.getByRole('button', { name: /^Resolved · \d/ });

  // Resolve: into the fold, for everyone, with Undo and Reopen.
  await resolveNote(card(1));
  await expect(card(1)).toHaveCount(0);
  await expect(done).toHaveText(/Resolved · 1/);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(card(1)).toBeVisible();
  await card(1).getByRole('button', { name: 'Resolve' }).click();
  await done.click();
  await expect(card(1)).toContainText('Resolved by Sam');
  await card(1).getByRole('button', { name: 'Reopen' }).click();
  await expect(done).toHaveCount(0);
  await expect(card(1).getByRole('button', { name: 'Resolve' })).toBeVisible();

  // Typing the swap in resolves the note by itself; there is nothing to reopen, and it can still be saved.
  await page.getByLabel('Dialogue, row 2').fill('It needs three ingredients.');
  await expect(card(2)).toContainText('Resolved: its suggestion was used');
  await expect(card(2).getByRole('button', { name: 'Reopen' })).toHaveCount(0);
  await expect.poll(async () => (await listFiles(page, HIDES)).length, { timeout: 15_000 }).toBe(1); // kept once it stood

  // The bookmark: a lesson page like a comment's, and the bookmark opens it.
  await card(3).getByRole('button', { name: 'Save as a lesson' }).click();
  const win = page.getByRole('dialog', { name: 'Save as a lesson' });
  await expect(win).toContainText("The assistant's comment");
  await win.getByLabel('The lesson, in one line').fill('Explain a new word');
  await win.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(card(3).getByRole('button', { name: 'Saved as a lesson: open it' })).toBeVisible();
  expect(await readFile(page, 'wiki/Lessons/explain-a-new-word.md')).toContain('**The assistant** commented on “chloroplasts” (Dialogue):');

  await setAside(card(4));
  await expect(card(4)).toHaveCount(0);

  // The next copy has the lesson, the used swap, and what was set aside here and in the other script.
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Screen with an assistant…' }).click();
  const screen = page.getByRole('dialog', { name: 'Screen with an assistant' });
  await expect(screen).toContainText('4 past lessons and accepted suggestions');
  await expect(screen).toContainText('What was set aside with “Doesn\'t apply”, here and in other scripts');
  await screen.getByRole('button', { name: 'Copy for an assistant' }).click();
  await expect(screen.getByRole('button', { name: 'Copied' })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('Explain a new word (about the words “chloroplasts”)');
  expect(copied).toContain('Say “three ingredients”, not “three simple ingredients”');
  expect(copied).toContain('On the whole row in row 4: Slow row.');
  expect(copied).toContain('On “tiny factory”: Too cute.');
  expect(copied).toContain('Flag them again while they still do.\nOn the whole row in row 1: Two ideas in one row.'); // resolved and opened again: it applies (WL-7)
});

// The team rulebook (WL-6, Kiva's picks and Go 2026-12-29): every comment that ended, in every script, is copied with
// the rulebook; the assistant's changes come back, each is ticked by a person before it is saved to the wiki page.
test('the team rulebook learns from every comment that ended, and only ticked changes are saved', async ({ page, studio, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await studio.open({
    ...files,
    ...note('Episode 03', '20261110T091000Z_done0001', { id: 'done0001', kind: 'comment', who: 'Ben', when: '2026-11-10T09:10:00Z', row: id(3), field: 'dialogue', quote: '', text: 'No exclamation marks, please.', line: 'Wow!' }),
    ...note('Episode 03', '20261110T092000Z_rslv0001', { id: 'rslv0001', kind: 'resolve', who: 'Ana', when: '2026-11-10T09:20:00Z', about: 'done0001' }),
  });
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Screen with an assistant…' }).click();
  const win = page.getByRole('dialog', { name: 'Screen with an assistant' });
  await win.getByRole('button', { name: 'Update the rulebook' }).click();
  await expect(win).toContainText('2 comments have ended since the last update, in 2 scripts.');
  await expect(win).toContainText('No rulebook yet: saving makes the wiki page “Team rulebook”');
  const box = win.getByLabel("The assistant's changes");
  await expect(box).toBeDisabled(); // the answer names the comments as copied
  await win.getByRole('button', { name: 'Copy for an assistant' }).click();
  await expect(win.getByRole('button', { name: 'Copied' })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('RULEBOOK (with how often the assistant raised each rule, and how often that was set aside)\n(none yet)');
  expect(copied).toContain('C1. In “How Volcanoes Erupt”, on “simple”');
  expect(copied).toContain('Ended: suggestion accepted');
  expect(copied).toContain('C2. In “How Photosynthesis Works”, on the whole row in: “Wow!”\n   Comment: No exclamation marks, please.\n   Ended: resolved');
  expect(copied).not.toContain('Nice opening.'); // still open
  for (const name of ['Ana', 'Ben', 'Jo']) expect(copied).not.toContain(name); // who commented or decided stays in the folder

  await box.fill([
    'NEW | Leave exclamation marks out of dialogue. | a quote | C2',
    'NEW | Say "everyday", not "simple". | - | C1',
    'NEW | Warmer colours. | - | C9',
  ].join(' ')); // one block, as some assistants answer (WL-8)
  await expect(win).toContainText("2 changes read. 1 line couldn't be read.");
  const save = win.getByRole('button', { name: /^Save/ });
  await expect(save).toBeDisabled(); // nothing is saved until a person ticks it
  await win.getByRole('checkbox', { name: /Leave exclamation marks/ }).check();
  await expect(save).toHaveText('Save 1 change');
  await save.click();
  await expect(win).toHaveCount(0);
  await expect.poll(() => readFile(page, 'wiki/team-rulebook.md')).toContain('- Leave exclamation marks out of dialogue.\n  Not when: a quote\n');
  expect(await readFile(page, 'wiki/team-rulebook.md')).not.toContain('everyday');
  await expect.poll(() => listFiles(page, '.studio/rulebook')).toHaveLength(1);
  await expect.poll(async () => (await listFiles(page, '.studio/screenpages')).length).toBe(1); // screening reads it now

  // Undo takes the page and the taken-in comments back.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => listFiles(page, '.studio/rulebook')).toHaveLength(0);
  await expect.poll(() => readFile(page, 'wiki/team-rulebook.md')).toBe('# Team rulebook\n');
});

// Rules for the rules (WL-10, Kiva's picks and Go 2026-12-30): what was kept, reworded or turned down is remembered, and
// an assistant improves the instructions from it, ticked by a person.
test('the picks among suggested rules improve how the next rules are written', async ({ page, studio, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await studio.open({
    ...files,
    ...note('Episode 03', '20261110T091000Z_done0001', { id: 'done0001', kind: 'comment', who: 'Ben', when: '2026-11-10T09:10:00Z', row: id(3), field: 'dialogue', quote: '', text: 'No exclamation marks, please.', line: 'Wow!' }),
    ...note('Episode 03', '20261110T092000Z_rslv0001', { id: 'rslv0001', kind: 'resolve', who: 'Ana', when: '2026-11-10T09:20:00Z', about: 'done0001' }),
  });
  const win = page.getByRole('dialog', { name: 'Screen with an assistant' });
  const clip = () => page.evaluate(() => navigator.clipboard.readText());
  const openBook = async () => {
    await page.getByRole('button', { name: 'Export / Share' }).click();
    await page.getByRole('button', { name: 'Screen with an assistant…' }).click();
    await win.getByRole('button', { name: 'Update the rulebook' }).click();
  };
  const suggest = async () => {
    await win.getByRole('button', { name: 'Copy for an assistant' }).click();
    await expect(win.getByRole('button', { name: 'Copied' })).toBeVisible();
    await win.getByLabel("The assistant's changes", { exact: true }).fill('NEW | Leave shouting out. | - | C2\nNEW | Warmer colours. | - | C1');
  };
  await openBook();
  await expect(win.getByText('Improve how rules are written', { exact: true })).toBeVisible(); // no picks yet, no count
  await suggest();
  expect(await clip()).toContain('HOW THIS TEAM WANTS RULES WRITTEN\n- Word a rule to catch');

  // None are right: no page is written, the picks are kept, and Undo takes them back.
  await win.getByRole('button', { name: 'None are right' }).click();
  await expect(win).toHaveCount(0);
  await expect.poll(() => listFiles(page, '.studio/rulebook')).toHaveLength(1);
  expect(await listFiles(page, 'wiki')).not.toContain('team-rulebook.md');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => listFiles(page, '.studio/rulebook')).toHaveLength(0);

  // One reworded and kept, one left unticked with why.
  await openBook();
  await suggest();
  const items = win.getByRole('list', { name: 'Changes the assistant suggests' }).getByRole('listitem');
  await items.nth(0).getByText('Leave shouting out.').dblclick();
  await items.nth(0).getByRole('textbox').fill('Leave exclamation marks out.');
  await items.nth(0).getByRole('textbox').press('Enter');
  await items.nth(1).getByRole('button', { name: /^Why not/ }).click();
  const why = items.nth(1).getByLabel('Why not', { exact: true });
  await expect(why).toBeFocused();
  await why.press('Escape'); // drops the reason, not the window
  await expect(why).toHaveCount(0);
  await items.nth(1).getByRole('button', { name: /^Why not/ }).click();
  await items.nth(1).getByLabel('Why not', { exact: true }).fill('One taste');
  await win.getByRole('button', { name: 'Save 1 change' }).click();
  await expect(win).toHaveCount(0);

  await openBook();
  await win.getByText('Improve how rules are written (2 new picks)').click();
  await win.getByRole('button', { name: 'Copy the picks' }).click();
  await expect(win.getByRole('button', { name: 'Picks copied' })).toBeVisible();
  const copied = await clip();
  expect(copied).toContain('P1. Suggested a new rule: “Leave shouting out.”\n   From 1 comment: No exclamation marks, please. (resolved)\n   The person reworded it to “Leave exclamation marks out.” and kept it.');
  expect(copied).toContain('The person turned it down. Why: One taste');
  for (const name of ['Ana', 'Ben', 'Jo']) expect(copied).not.toContain(name);
  await win.getByLabel("The assistant's changes to the instructions").fill('NEW | No rule about looks from one comment. | - | P2 NEW | Name the mark. | - | P1');
  const better = win.getByRole('list', { name: 'Instructions the assistant suggests' }).getByRole('listitem');
  await better.nth(0).getByRole('button', { name: 'from 1 pick' }).hover();
  await expect(better.nth(0).getByRole('note')).toContainText('Warmer colours.');
  await expect(better.nth(0).getByRole('note')).toContainText('turned down: One taste');
  await better.nth(0).getByRole('checkbox').check();
  await win.getByRole('button', { name: 'Save 1 instruction' }).click();
  await expect(win).toHaveCount(0);
  await expect.poll(() => readFile(page, 'wiki/rules-for-the-rules.md')).toContain('- No rule about looks from one comment.\n');
  expect(await readFile(page, 'wiki/rules-for-the-rules.md')).not.toContain('Name the mark.');

  // Undo brings the picks and the instructions back.
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => readFile(page, 'wiki/rules-for-the-rules.md')).toBe('# Rules for the rules\n');
  await openBook();
  await win.getByText('Improve how rules are written (2 new picks)').click();
  await win.getByRole('button', { name: 'Copy the picks' }).click();
  await win.getByRole('button', { name: 'Nothing to change' }).click(); // the assistant suggested nothing
  await expect.poll(() => listFiles(page, '.studio/rulebook')).toHaveLength(2);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => listFiles(page, '.studio/rulebook')).toHaveLength(1);
  await openBook();
  await win.getByText('Improve how rules are written (2 new picks)').click();
  await win.getByRole('button', { name: 'Copy the picks' }).click();
  await win.getByLabel("The assistant's changes to the instructions").fill('NEW | No rule about looks from one comment. | - | P2');
  await better.nth(0).getByRole('checkbox').check();
  await win.getByRole('button', { name: 'Save 1 instruction' }).click();
  await expect(win).toHaveCount(0);

  // The picks are used up, and the instructions are the team's own.
  await openBook();
  await win.getByText('Improve how rules are written', { exact: true }).click();
  await expect(win).toContainText('No picks since the last time.');
  await expect(win.locator('[data-rule-guide]')).toContainText('No rule about looks from one comment.');
});

// Rules reworded in the tick list, their "Not when" picked or written, and the comments behind them (WL-9, Kiva's picks
// and Go 2026-12-30).
test('a suggested rule is reworded and given its exception before it is saved', async ({ page, studio, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await studio.open({
    ...files,
    'wiki/team-rulebook.md': '# Team rulebook\n\n- Cut filler words.\n  Not when: the row ends the film\n',
    ...note('Episode 03', '20261110T091000Z_done0001', { id: 'done0001', kind: 'comment', who: 'Ben', when: '2026-11-10T09:10:00Z', row: id(3), field: 'dialogue', quote: '', text: 'No exclamation marks, please.', line: 'Wow!' }),
    ...note('Episode 03', '20261110T092000Z_rslv0001', { id: 'rslv0001', kind: 'resolve', who: 'Ana', when: '2026-11-10T09:20:00Z', about: 'done0001' }),
  });
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Screen with an assistant…' }).click();
  const win = page.getByRole('dialog', { name: 'Screen with an assistant' });
  await win.getByRole('button', { name: 'Update the rulebook' }).click();
  await win.getByRole('button', { name: 'Copy for an assistant' }).click();
  await expect(win.getByRole('button', { name: 'Copied' })).toBeVisible();
  const answer = ['NEW | Leave shouting out. | a quote | C2', 'NEW | Say it plainly. | - | C1 C2', 'NEW | Warmer colours. | - | C1'].join('\n');
  const box = win.getByLabel("The assistant's changes");
  await box.fill(answer);
  const items = win.getByRole('list', { name: 'Changes the assistant suggests' }).getByRole('listitem');
  const [one, two, three] = [items.nth(0), items.nth(1), items.nth(2)];
  const save = win.getByRole('button', { name: /^Save/ });

  // Esc drops the words and leaves the window open; a double-click ticks nothing by itself.
  await one.getByText('Leave shouting out.').dblclick();
  const rule = one.getByLabel('The rule', { exact: true });
  await expect(rule).toBeFocused();
  await rule.fill('Something else');
  await rule.press('Escape');
  await expect(one.getByText('Leave shouting out.')).toBeFocused();
  await expect(save).toBeDisabled();

  // Enter keeps them and ticks the rule; Put back brings the assistant's words back.
  await page.keyboard.press('F2');
  await rule.fill('Leave exclamation\nmarks out.');
  await rule.press('Enter');
  await expect(one.getByText('Leave exclamation marks out.')).toBeVisible();
  await expect(one.getByRole('checkbox')).toBeChecked();
  await one.getByRole('button', { name: 'Put back' }).click();
  await expect(one.getByText('Leave shouting out.')).toBeVisible();
  await one.hover();
  await one.getByRole('button', { name: /^Reword/ }).click();
  await rule.fill('Leave exclamation marks out.');
  await two.getByText('Say it plainly.').click(); // leaving the box keeps them too

  // "Not when": the assistant's own, the common ones, the rulebook's, or one written here.
  const not = (item: Locator) => item.getByRole('combobox', { name: 'Not when' });
  await expect(not(one)).toHaveValue('a quote');
  await not(one).selectOption("someone else's quoted words");
  await not(two).selectOption('the row ends the film');
  await expect(two.getByRole('checkbox')).toBeChecked();
  await not(three).selectOption('Write your own…');
  const own = three.getByRole('textbox', { name: 'Not when' });
  await own.press('Escape');
  await expect(not(three)).toHaveValue('');
  await expect(three.getByRole('checkbox')).not.toBeChecked();
  await not(three).selectOption('Write your own…');
  await own.fill('it is a map');
  await own.press('Enter');
  await expect(not(three)).toHaveValue('it is a map');
  await three.getByRole('checkbox').uncheck();

  // The comments behind a rule, under the pointer: whole, over the list's edge, never who.
  await two.getByRole('button', { name: 'from 2 comments' }).hover();
  const peek = page.getByRole('note', { name: 'The comments behind this rule' });
  await expect(peek).toContainText('How Volcanoes Erupt');
  await expect(peek).toContainText('How Photosynthesis Works');
  await expect(peek).toContainText('No exclamation marks, please.');
  await expect(peek).not.toContainText(/Ana|Ben|Jo/);
  await expect(peek).toBeInViewport({ ratio: 1 });
  await peek.hover(); // the pointer can go into it
  await page.waitForTimeout(300); // longer than the popup waits to go
  await expect(peek).toBeVisible();
  await box.hover();
  await expect(peek).toHaveCount(0);
  await two.getByRole('button', { name: 'from 2 comments' }).focus();
  await expect(peek).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(peek).toHaveCount(0);
  await expect(win).toBeVisible();

  await expect(save).toHaveText('Save 2 changes');
  await save.click();
  await expect(win).toHaveCount(0);
  await expect.poll(() => readFile(page, 'wiki/team-rulebook.md')).toBe(
    "# Team rulebook\n\n- Cut filler words.\n  Not when: the row ends the film\n- Leave exclamation marks out.\n  Not when: someone else's quoted words\n- Say it plainly.\n  Not when: the row ends the film\n");
});

// Applies or doesn't, and why (WL-7, Kiva's picks and Go 2026-12-29): kept at once, one line for why that can be
// skipped, the card stays until the row is fixed, and both the next copy and the rulebook's update say it.
test("a lesson is said to apply or not, with why, and the assistant's next copies learn it", async ({ page, studio, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await studio.open({
    ...files,
    'Episode 03/.studio/screening/20261228T150000Z_abc12345.json': JSON.stringify({ v: 1, who: 'Ana', when: '2026-12-28T15:00:00Z', notes: [flag(id(3), 'chloroplasts', 'Nobody knows this word.')] }),
  });
  await page.getByRole('button', { name: '1 open comment on row 1' }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  const fold = panel.getByRole('button', { name: /^Past lessons/ });
  await fold.click();
  await expect(fold).toHaveText(/3 may apply/);
  const two = panel.getByRole('article', { name: 'Past lesson for row 2' });
  const three = panel.getByRole('article', { name: "Assistant's note for row 3" });
  const five = panel.getByRole('article', { name: 'Past lesson for row 5' });
  const why = (card: Locator) => card.getByLabel(/Why\?/);

  // Applies: kept before anything is typed, the line has the cursor, and the card stays.
  await three.getByRole('button', { name: 'Applies' }).click();
  await expect(why(three)).toBeFocused();
  await expect.poll(() => listFiles(page, HIDES)).toHaveLength(1);
  await why(three).fill('We always explain a new word');
  await why(three).press('Enter');
  await expect(three).toContainText('Applies: We always explain a new word');
  await expect(three.getByRole('button', { name: 'Resolve' })).toBeVisible();
  await expect(fold).toHaveText(/3 may apply/);

  // Undo takes an answer back; one of the app's own matches is answered the same way.
  await two.getByRole('button', { name: 'Applies' }).click();
  await two.getByRole('button', { name: 'Undo' }).click();
  await expect(two.getByRole('button', { name: "Doesn't apply" })).toBeVisible();
  await expect.poll(() => listFiles(page, HIDES)).toHaveLength(2); // row 3's two

  // A reason typed and left is kept when another card is answered.
  await five.getByRole('button', { name: "Doesn't apply" }).click();
  await why(five).fill('No people in this one');
  await two.getByRole('button', { name: 'Applies' }).click();
  await expect(five).toHaveCount(0);
  await two.getByRole('button', { name: 'Save', exact: true }).click(); // skipped: no reason
  await expect(two).toContainText('Applies');
  await expect.poll(() => listFiles(page, HIDES)).toHaveLength(5);

  // Set aside, then off to another tab before the line is done with: Undo is still offered.
  await two.getByRole('button', { name: 'Undo' }).click();
  await two.getByRole('button', { name: "Doesn't apply" }).click();
  await expect(why(two)).toBeFocused();
  await panel.getByRole('button', { name: 'Planning' }).click();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => listFiles(page, HIDES)).toHaveLength(4);
  await page.getByRole('button', { name: 'Comments · 1' }).click();
  await fold.click();
  await two.getByRole('button', { name: 'Applies' }).click();
  await two.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(two).toContainText('Applies');

  // For everyone, after a reload.
  await page.reload();
  await fold.click();
  await expect(fold).toHaveText(/2 may apply/);
  await expect(three).toContainText('Applies: We always explain a new word');
  await expect(two).toContainText('Applies');

  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Screen with an assistant…' }).click();
  const win = page.getByRole('dialog', { name: 'Screen with an assistant' });
  await expect(win).toContainText('What was said to apply');
  const copy = async () => {
    await win.getByRole('button', { name: 'Copy for an assistant' }).click();
    await expect(win.getByRole('button', { name: 'Copied' })).toBeVisible();
    return page.evaluate(() => navigator.clipboard.readText());
  };
  const copied = await copy();
  expect(copied).toContain("Don't flag them again.\n[L-00001] in row 5. Why: No people in this one\n");
  expect(copied).toMatch(/JUDGED TO APPLY: .*\n(.*\n)?On “chloroplasts” in row 3: Nobody knows this word\. Why: We always explain a new word\n/);
  expect(copied).not.toContain('Sam'); // never who said it

  await win.getByRole('button', { name: 'Update the rulebook' }).click();
  await expect(win).toContainText('1 comment has ended and 2 lessons were judged, with why, since the last update, in 2 scripts.');
  const book = await copy();
  expect(book).toContain("The assistant's note: Nobody knows this word.\n   Ended: a person said it applies. Why: We always explain a new word");
  expect(book).toContain("By the lesson “Show the real thing, not an actor”\n   Ended: a person said it doesn't apply. Why: No people in this one");
  expect(book).not.toContain('Sam');
  await win.getByRole('button', { name: 'Close', exact: true }).last().click();

  // Fixing the row resolves the note by itself; what was said stays on it.
  await page.getByLabel('Dialogue, row 3').fill('Each cell catches the light.');
  await panel.getByRole('button', { name: 'Resolved · 1' }).click();
  await expect(three).toContainText('Applies: We always explain a new word');
});
