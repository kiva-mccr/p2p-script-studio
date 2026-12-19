import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './base';
import { setUp } from './folder';

// ME-2: each person's comments marked in the colour they picked in Settings › You (ME-1); someone with no pick keeps
// the yellow. Where two people's comments share words, the newest is drawn there, and the one being read above all.
// The card's quote has its line in the same colour.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const COMMENTS = 'Episode 03/.studio/comments';
const PEOPLE = '.studio/people';
const id = (n: number) => example.match(new RegExp(`## ${n} <!-- id: (\\w+) -->`))![1];
const note = (o: Record<string, string>): [string, string] => [`${COMMENTS}/${o.when.replace(/[-:]/g, '')}_${o.id}.json`, JSON.stringify({ v: 1, ...o })];
const person = (pid: string, name: string, colour: string): [string, string] =>
  [`${PEOPLE}/20261109T090000Z_${pid}_aaaaaaaa.json`, JSON.stringify({ v: 1, id: pid, name, role: '', email: '', linkedin: '', who: name, when: '2026-11-09T09:00:00.000Z', colour })];
// Ana picked the first set colour (blue), Ben a pale green of his own, Sam (you) the fourth (rust); Leo picked none.
const FILES = Object.fromEntries([
  person('ana00000', 'Ana', '1'),
  person('ben00000', 'Ben', '#9ad9c6'),
  person('sam00000', 'Sam', '4'),
  note({ id: 'sam00001', kind: 'comment', who: 'Sam', when: '2026-11-10T09:04:00Z', row: id(4), field: 'dialogue', quote: 'sugar', text: 'Glucose?' }),
  note({ id: 'ana00001', kind: 'comment', who: 'Ana', when: '2026-11-10T09:00:00Z', row: id(1), field: 'on_screen', quote: 'sunlit leaf', text: 'Could we shoot a real leaf?' }),
  note({ id: 'ben00001', kind: 'comment', who: 'Ben', when: '2026-11-10T09:01:00Z', row: id(1), field: 'on_screen', quote: 'sunlit leaf', text: 'Or a stock clip.' }),
  note({ id: 'ana00002', kind: 'comment', who: 'Ana', when: '2026-11-10T09:02:00Z', row: id(3), field: 'dialogue', quote: 'chloroplasts', text: 'Say it slowly.' }),
  note({ id: 'leo00001', kind: 'comment', who: 'Leo', when: '2026-11-10T09:03:00Z', row: id(2), field: 'dialogue', quote: 'three simple ingredients', text: 'Show them as a list?' }),
]);
const draft = example.replace('status: in review', 'status: draft');

// A highlight's words, each read through a Range (the marks are StaticRanges, which have no toString).
const marked = (page: Page, name: string) => page.evaluate((name) => [...(CSS.highlights.get(name) ?? [])].map((r) => {
  const range = document.createRange();
  range.setStart(r.startContainer, r.startOffset);
  range.setEnd(r.endContainer, r.endOffset);
  return r.startContainer.isConnected ? range.toString() : '';
}).sort(), name);
// What a highlight is drawn with: the page's rule for it.
const drawn = (page: Page, name: string) => page.evaluate((name) => {
  for (const sheet of [...document.styleSheets, ...document.adoptedStyleSheets])
    for (const rule of sheet.cssRules) if (rule.cssText.startsWith(`::highlight(${name})`)) return rule.cssText;
  return '';
}, name);

test("each person's comments are marked in their colour; no colour keeps the yellow; the newest wins shared words", async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: draft, ...FILES });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();

  // Write: Ben's newer comment is drawn on the words he shares with Ana; Leo, with no colour, is yellow.
  await expect.poll(() => marked(page, 'comment-c9ad9c6')).toEqual(['sunlit leaf']);
  await expect.poll(() => marked(page, 'comment-c1')).toEqual(['chloroplasts']);
  await expect.poll(() => marked(page, 'comment')).toEqual(['three simple ingredients']);
  expect(await drawn(page, 'comment-c1')).toContain('rgb(42, 91, 215)'); // --person-1's line
  expect(await drawn(page, 'comment-c9ad9c6')).not.toContain('rgb(154, 217, 198)'); // a pale pick's line is darkened

  // Review: the same, and a card picked is drawn above the newer one on the words they share.
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect.poll(() => marked(page, 'comment-c9ad9c6')).toEqual(['sunlit leaf']);
  await expect.poll(() => marked(page, 'comment')).toEqual(['three simple ingredients']);
  const ana = page.getByRole('article', { name: 'Comment by Ana' }).filter({ hasText: 'Could we shoot a real leaf?' });
  await ana.getByText('Could we shoot a real leaf?').click();
  await expect.poll(() => marked(page, 'comment-c1-on')).toEqual(['sunlit leaf']);
  await expect.poll(() => marked(page, 'comment-c9ad9c6')).toEqual([]);

  // A card's quote (shown while the comment is edited) has its line in the same colour.
  await expect.poll(() => marked(page, 'comment-c4')).toEqual(['sugar']);
  const sam = page.getByRole('article', { name: 'Comment by Sam' });
  await sam.getByRole('button', { name: 'Edit' }).click();
  await expect(sam.locator('blockquote')).toHaveCSS('border-left-color', 'rgb(164, 80, 15)'); // --person-4
});
