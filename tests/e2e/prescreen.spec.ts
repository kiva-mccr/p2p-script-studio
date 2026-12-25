import { expect, test } from './base';
import { EXAMPLE, listFiles } from './folder';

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
  await two.getByRole('button', { name: "Doesn't apply" }).click();
  await expect(two).toHaveCount(0);
  await expect(panel.getByRole('button', { name: 'Past lessons · 1 may apply' })).toBeVisible();
  await expect.poll(() => listFiles(page, HIDES)).toHaveLength(1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(two).toBeVisible();
  await expect.poll(() => listFiles(page, HIDES)).toHaveLength(0);

  // Set aside again, and it stays aside after a reload.
  await two.getByRole('button', { name: "Doesn't apply" }).click();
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
