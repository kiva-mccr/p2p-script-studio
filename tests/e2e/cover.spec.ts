import { expect, test, type Page } from './base';
import { readsDone, exampleTag } from './folder';
import { globSync, readFileSync } from 'node:fs';
import ts from 'typescript';

// Feedback's Cover on every screen (AP-65): it hides only what is marked as the script's or a person's, so the app's
// own words always show. The example (AP-33) is opened and each screen, tab, panel and menu is checked in feedback
// mode with `window.studioCoverPlan` (what Cover would hide and show of the words on screen): no word of the example's
// script, comments, files or people may show, and nothing hidden may be the app's own.

const DIR = 'docs/example/Episode 03 - How Photosynthesis Works';
const read = (p: string) => readFileSync(p, 'utf8');
// The example's two story files: the photosynthesis script's, and the other two scripts' (BX-24).
const exampleTs = read('src/lib/example.ts') + '\n' + read('src/lib/exampleparts.ts');
const PARTS = globSync('docs/example/{Episode 04,Short}*/*.md').map(read);

// Everything the example puts in the folder: its scripts and plan without the format's own words, and the strings
// src/lib/example.ts writes (comments, notes, people, the changes in Sam's version).
const wikiDir = 'docs/example/wiki';
const wiki = globSync(`${wikiDir}/**/*.md`).map(read); // the wiki's pages and source, front matter and all (AP-69)
const content = [read(`${DIR}/script.md`), read(`${DIR}/plan.md`), ...PARTS, ...wiki]
  .join('\n')
  .split('\n')
  .filter((l) => !/^(---|## \d|Dialogue:|On screen:|Files:|Timeline:|Speaker:|title:|status:|authors:)/.test(l.trim()))
  .join('\n');
const literals: string[] = [];
(function strings(node: ts.Node) {
  if (ts.isStringLiteralLike(node)) literals.push(node.text);
  ts.forEachChild(node, strings);
})(ts.createSourceFile('example.ts', exampleTs, ts.ScriptTarget.Latest));
const files = [...globSync('docs/example/*/assets/*').map((f) => f.split('/').at(-1)!), 'leaf-from-my-garden.jpg', 'reading-time.png']; // the last: the picture Take a picture names after the example's calculator (WK-1)
const texts = files.filter((f) => f.endsWith('.txt')).map((f) => read(`${DIR}/assets/${f}`));
// A file's name shows changed too: an .svg drawn as zoom-sketch.png, a video's leaf-push-in-last-frame.png.
const stems = files.map((f) => f.replace(/\.[^.]+$/, ''));
const people = [...exampleTs.matchAll(/name: '(\w+)', role: '([^']+)'/g)];
const names = people.map((m) => m[1]);
// A page in a folder is shown as its folders and title ("Guides/Recording: tips & checks", AP-73).
const shownPaths = globSync(`${wikiDir}/**/*.md`).map((f) => [f.slice(wikiDir.length + 1).split('/').slice(0, -1), /^# (.+)$/m.exec(read(f))?.[1]] as const)
  .filter(([dirs, title]) => dirs.length && title).map(([dirs, title]) => [...dirs, title].join('/'));
// A lesson the example saves (WL-1) shows as its folder and title, "Lessons/Give a new idea a few seconds on screen".
const lessons = literals.map((l) => `Lessons/${l}`);
const titles = PARTS.map((t) => /^title: (.+)$/m.exec(t)?.[1] ?? ''); // the published video's own title shows on the list
const corpus = [content, ...titles, ...wiki, ...shownPaths, ...lessons, ...globSync(`${wikiDir}/**/*`).map((f) => f.split('/').at(-1)!.replace(/\.[^.]+$/, '')), ...literals, ...files, ...texts, ...people.map((m) => m[2])].join('\n').replace(/\s+/g, ' ').toLowerCase();

// Words that give the script away if they show: the people's names, its files, and its longer words that the app
// never uses itself (the app's own text is everything in src/ but the example).
const appText = globSync('src/**/*.{svelte,ts}').filter((p) => !/example(salt)?\.ts$/.test(p)).map(read).join('\n').toLowerCase();
const words = [...new Set([content, ...literals, ...texts].join('\n').match(/[A-Za-z]{5,}/g) ?? [])].filter((w) => !new RegExp(`\\b${w.toLowerCase()}\\b`).test(appText));
const giveaways = (text: string) => [
  ...names.filter((n) => new RegExp(`\\b${n}\\b`).test(text)),
  ...stems.filter((f) => text.includes(f)),
  ...words.filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(text)),
];
// A hidden piece is the script's when it gives something away or is a piece of what the example wrote (a quote cut
// short ends in …); one or two characters are pieces of a formula (KaTeX draws each on its own).
// The example's citations (AP-8) are the script's too: a mark ([1], or an author and year) and a reference in a Sources
// list, written out by the app from the source's author.
const authors = wiki.flatMap((t) => /^author: (.+)$/m.exec(t)?.[1].split(/,| and /) ?? []).map((a) => a.trim().split(' ').at(-1)!).filter(Boolean);
const cited = (text: string) => /^\[[^\]]+\]$/.test(text.trim()) || authors.some((a) => text.includes(a));
const theScripts = (text: string) => giveaways(text).length > 0 || text.length <= 2 || cited(text) || corpus.includes(text.replace(/…$/, '').trim().toLowerCase());

test.use({ actionTimeout: 5000 });

type Words = { text: string; file: string };
type Plan = { hidden: Words[]; shown: Words[] };
const problems: string[] = [];

async function check(page: Page, screen: string, feedback = true) {
  if (feedback) {
    await page.getByRole('button', { name: 'Help and version' }).first().click();
    await page.getByRole('menuitem', { name: 'Feedback…' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'click a part' })).toBeVisible();
  }
  const plan: Plan = await page.evaluate(() => (window as unknown as { studioCoverPlan: () => Plan }).studioCoverPlan());
  expect(plan.shown.length + plan.hidden.length, `${screen} has words on it`).toBeGreaterThan(0);
  for (const { text, file } of plan.shown) for (const g of giveaways(text)) problems.push(`${screen}, ${file}: shows "${g}" in "${text}"`);
  for (const { text, file } of plan.hidden) if (!theScripts(text)) problems.push(`${screen}, ${file}: hides the app's own "${text}"`);
  if (feedback) await page.locator('[data-feedback-ui]').getByRole('button', { name: 'Stop' }).dispatchEvent('click');
}

async function more(page: Page, item: string) {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: item }).click();
}

test('Cover hides the script and names on every screen, and none of the app\'s own words', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto('./');
  await check(page, 'First time');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await expect(exampleTag(page)).toBeVisible();
  await check(page, 'List');
  await page.getByRole('button', { name: /^New script/ }).click();
  await check(page, 'List, new script menu', false);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'People' }).click();
  await check(page, 'People', false);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Wiki', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Wiki' })).toBeVisible(); // fetched when opened (IM-1)
  await check(page, 'List, wiki', false);
  await page.keyboard.press('Escape');

  await page.getByText('How Photosynthesis Works').first().click();
  await expect(page.getByText('Every leaf you have ever seen').first()).toBeVisible();
  await check(page, 'Write');
  await page.getByRole('button', { name: /^Timeline/ }).first().click();
  await check(page, 'Write, timeline open');
  await page.getByRole('button', { name: /^Row 3 · / }).click();
  await check(page, 'Write, a row picked on the timeline');
  // BD-2: the timeline's Storyboard layout, its frames drawn.
  await page.getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name: 'Storyboard', exact: true }).click();
  await expect.poll(() => page.getByTestId('storyboard').getByRole('figure').count()).toBeGreaterThan(3);
  await check(page, 'Write, timeline as a storyboard', false); // it covers Help, so no Feedback from here
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Open planning' }).click();
  await check(page, 'Write, planning');
  await page.getByRole('button', { name: /^Comments · / }).click();
  await check(page, 'Write, comments');
  await page.getByRole('button', { name: 'Save as a lesson' }).first().click();
  await check(page, 'Write, save as a lesson', false);
  await page.getByRole('dialog', { name: 'Save as a lesson' }).getByRole('button', { name: 'Cancel' }).click();
  await page.getByRole('button', { name: 'Close comments' }).click();
  await page.getByRole('button', { name: 'Open the wiki' }).click();
  await expect(page.getByRole('complementary', { name: 'Wiki' }).getByRole('button', { name: /^Style guide/ })).toBeVisible(); // fetched when opened (IM-1)
  await check(page, 'Write, wiki');
  await page.getByRole('complementary', { name: 'Wiki' }).getByRole('button', { name: /^Style guide/ }).click();
  await check(page, 'Write, a wiki page');
  // A picture the page's calculator made (WK-1): its name is the team's, the offer's words the app's.
  await page.getByRole('complementary', { name: 'Wiki' }).getByRole('button', { name: 'Take a picture' }).click();
  await expect(page.getByRole('complementary', { name: 'Wiki' }).getByText('It made')).toBeVisible();
  await check(page, 'Write, a calculator made a picture');
  await page.getByRole('complementary', { name: 'Wiki' }).getByRole('button', { name: 'Add to this page' }).click();
  await page.getByRole('menuitem', { name: 'Build a calculator…' }).click();
  await check(page, 'Write, build a calculator', false);
  await page.getByRole('dialog', { name: 'Build a calculator' }).getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: '‹ Wiki' }).click();
  await page.getByRole('complementary', { name: 'Wiki' }).getByRole('button', { name: /^How Leaves Make Food/ }).click();
  await check(page, 'Write, a wiki source');
  await page.getByRole('button', { name: 'Close wiki' }).click();
  await page.getByRole('button', { name: /· 3 h ago$/ }).click();
  await check(page, 'Write, who was here', false);
  await page.keyboard.press('Escape');
  await more(page, 'Find and replace');
  await page.getByRole('search').getByRole('textbox').first().fill('leaf');
  await check(page, 'Write, find');
  await page.keyboard.press('Escape');
  await more(page, 'Plugins');
  await expect(page.getByRole('dialog', { name: /Plugins/ })).toBeVisible(); // fetched when opened (IM-1)
  await check(page, 'Write, plugins', false);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await check(page, 'Write, export and share menu', false);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^Add to row \d+'s files$/ }).first().click();
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await readsDone(page); // the files it offers are listed
  await check(page, 'Write, reuse a file', false);
  await page.getByRole('group', { name: 'View' }).getByRole('button', { name: 'List' }).click();
  await check(page, 'Write, reuse a file, list', false);
  await page.keyboard.press('Escape');
  await page.getByLabel('Dialogue, row 1').click();
  await page.getByLabel('Dialogue, row 1').evaluate((el: HTMLTextAreaElement) => (el.setSelectionRange(0, 5), el.dispatchEvent(new Event('select'))));
  await page.getByRole('toolbar', { name: 'Formatting' }).getByRole('button', { name: 'Cite' }).click();
  await page.getByRole('button', { name: '+ New source' }).click();
  await check(page, 'Write, cite a new source', false);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('button', { name: 'Approve' })).toBeVisible(); // fetched when opened (IM-1)
  await check(page, 'Review');
  await page.getByRole('button', { name: 'Approve' }).click();
  await check(page, 'Review, still open before Approve', false);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Send back to writer' }).click();
  await check(page, 'Review, send back', false);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /On hold · / }).click();
  await page.getByRole('button', { name: /Resolved · / }).click();
  await check(page, 'Review, on hold and resolved comments');

  await page.getByRole('button', { name: 'History', exact: true }).click();
  await expect(page.locator('button.entry').first()).toBeVisible(); // fetched when opened (IM-1)
  await check(page, 'History');
  await page.locator('button.entry').nth(1).click(); // r1: the saves between are folded under r2 (BX-15a)
  await check(page, 'History, an older version');
  await page.getByRole('button', { name: 'Play this version' }).click(); // HI-7: the old words over the picture
  await page.getByRole('complementary', { name: 'Player' }).getByRole('button', { name: 'Pause' }).click();
  await check(page, 'History, an older version playing');
  await page.keyboard.press('Escape');
  await page.getByRole('region', { name: 'Timeline' }).locator('[data-dot]').last().click();
  await expect(page.getByRole('region', { name: 'Rows to join' })).toBeVisible();
  await check(page, 'History, rows to join');
  // Split Off (HI-4c): the name typed is the person's, in the box and on the previewed line.
  await page.getByRole('navigation', { name: 'Versions' }).getByRole('button').last().click();
  await page.getByRole('region', { name: 'Timeline' }).getByRole('button', { name: 'Split Off', exact: true }).click();
  await page.getByLabel('Name the new branch').fill('Shorter cut');
  await check(page, 'History, Split Off');
  await page.getByRole('button', { name: 'Cancel' }).click();

  await page.getByRole('button', { name: /^Assets/ }).click();
  await check(page, 'Assets');

  for (const [what, item] of [['Print', 'Print…'], ['Storyboard', 'Storyboard…'], ['Fountain', 'Fountain (.fountain)'], ['Final Draft', 'Final Draft (.fdx)'],
    ['Voice-over', 'Voice-over (.mp3, .wav)'], ['Resolve / Premiere', 'Resolve / Premiere (.zip)'], ['Video', 'Video (.mp4)']]) {
    await page.getByRole('button', { name: 'Export / Share' }).click();
    await page.getByRole('button', { name: item }).click();
    await expect(page.getByRole('button', { name: 'Back to the script' })).toBeVisible(); // fetched when opened (IM-1)
    await readsDone(page); // what the export reads to show itself is read
    await check(page, `Export, ${what}`);
    await page.getByRole('button', { name: 'Back to the script' }).click();
    await expect(page.getByRole('button', { name: 'Export / Share' })).toBeVisible();
  }
  // Subtitles (CC-1, EX-5): the drop area, then the script's words as subtitles timed like the timeline.
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Subtitles (.srt, .vtt)' }).click();
  await check(page, 'Export, Subtitles');
  await page.getByLabel("The script's timeline (no video yet)").check();
  await expect(page.getByRole('list', { name: 'Subtitles' })).toBeVisible();
  await check(page, 'Export, Subtitles from the timeline');
  await page.getByRole('button', { name: 'Back to the script' }).click();
  // Published video (YT-1): the title and description typed are the person's words (here, the script's own).
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Published video' }).click();
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('How Photosynthesis Works');
  await page.getByRole('textbox', { name: 'Description' }).fill('Every leaf you have ever seen is running a tiny factory.');
  await check(page, 'Export, Published video');
  await page.getByRole('button', { name: 'Back to the script' }).click();

  await page.getByRole('button', { name: /^Write/ }).first().click();
  await more(page, 'Credits');
  await expect(page.getByRole('dialog', { name: 'Credits' })).toBeVisible(); // fetched when opened (IM-1)
  await check(page, 'Credits', false);
  await page.keyboard.press('Escape');
  await more(page, 'Settings');
  await check(page, 'Settings', false);
  // EQ-1: the strip under a cell, with MathLive's field, in the Helpers picture (the script itself has no equation).
  const pic = page.getByRole('group', { name: 'Type equations visually on: try it' });
  await pic.locator('.shown .math').first().scrollIntoViewIfNeeded();
  const spot = (await pic.locator('.shown .math').first().boundingBox())!;
  await page.mouse.click(spot.x + spot.width / 2, spot.y + spot.height / 2);
  await expect(pic.locator('math-field')).toBeFocused();
  await check(page, 'Settings, an equation in MathLive', false);
  await page.keyboard.press('Escape'); // out of the field, back to its cell
  await expect(pic.locator('math-field')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await more(page, 'Teleprompter');
  await expect(page.getByRole('dialog', { name: 'Teleprompter' })).toBeVisible(); // fetched when opened (IM-1)
  await check(page, 'Teleprompter');
  await page.goto('./#for-it');
  await expect(page.getByRole('heading', { name: 'Where the data goes' })).toBeVisible();
  await check(page, 'For IT');
  // A new version went live (KP-11): the old build's files are gone and the tab comes back.
  await page.route(/\/assets\//, (r) => r.fulfill({ status: 404, body: '' }));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByRole('status', { name: 'New version' })).toBeVisible();
  await page.unrouteAll({ behavior: 'ignoreErrors' });
  await check(page, 'A new version is live');

  expect(problems).toEqual([]);
});
