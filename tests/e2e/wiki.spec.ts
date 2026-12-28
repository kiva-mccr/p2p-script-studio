import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { listFiles, readFile, setUp } from './folder';
import { CALC_STARTER } from '../../src/lib/calcstarter';

// The wiki (AP-69): pages, sources and calculators in the shared folder's wiki/, in Write's side panel and from the list.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const cited = example.replace('running a tiny factory.', 'running a tiny factory [@wiki/Style guide#Numbers].');
const STYLE = `# Style guide

How we write.

## Numbers

- Spell out one to nine.
- [ ] Check the **glossary**: [[Glossary]]
`;
const GLOSSARY = '# Glossary\n\nChloroplast: where light is caught. Back to [[Style guide#Numbers]].\n';
const SOURCE = `---
title: How Leaves Make Food
author: Ana Lima
date: 2023
---

> Each leaf is a factory floor.
`;
// A calculator: inline script works, the page it sits in can't be reached, and nothing can be fetched.
const CALC = `<!doctype html><html><body>
<label>Words <input id="w" value="300"></label><output id="out"></output><p id="parent"></p><p id="loaded"></p>
<script>
  const w = document.getElementById('w');
  const show = () => (document.getElementById('out').textContent = (w.value / 150).toFixed(1) + ' min');
  w.addEventListener('input', show); show();
  try { document.getElementById('parent').textContent = parent.document.title; } catch { document.getElementById('parent').textContent = 'parent locked'; }
  document.addEventListener('DOMContentLoaded', () => (document.getElementById('loaded').textContent = 'loaded'));
  document.getElementById('parent').dataset.studio = typeof window.studio;
</script></body></html>`;

async function openWiki(page: Page, files: Record<string, string> = {}) {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: cited, 'wiki/Style guide.md': STYLE, 'wiki/Glossary.md': GLOSSARY, 'wiki/sources/how-leaves.md': SOURCE, ...files });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: 'Open the wiki' }).click();
  return page.getByRole('complementary', { name: 'Wiki' });
}

test('the Wiki tab lists pages and sources, searches them, and shows a page with its links and citations', async ({ page }) => {
  const wiki = await openWiki(page);
  await expect(wiki.getByText('2 pages · 1 source')).toBeVisible();
  await expect(wiki.getByRole('button', { name: /How Leaves Make Food.*not cited/ })).toBeVisible();
  await wiki.getByLabel('Search the wiki').fill('chloroplast');
  await expect(wiki.getByRole('button', { name: /^Glossary/ })).toBeVisible();
  await expect(wiki.getByRole('button', { name: /^Style guide/ })).toHaveCount(0);
  await wiki.getByLabel('Search the wiki').fill('');
  await wiki.getByRole('button', { name: /^Style guide/ }).click();

  await expect(wiki.getByRole('heading', { name: 'Style guide', level: 2 })).toBeVisible();
  await expect(wiki.getByRole('heading', { name: 'Numbers' })).toBeVisible();
  await expect(wiki.getByText('• Spell out one to nine.')).toBeVisible();
  await expect(wiki.locator('strong', { hasText: 'glossary' })).toBeVisible();
  await expect(wiki.getByText(/Cited in:.*row 1/)).toBeVisible();
  await expect(wiki.getByText(/Linked from:\s*Glossary/)).toBeVisible();

  // A [[link]] goes to the page; back to the list.
  await wiki.getByRole('link', { name: 'Glossary' }).click();
  await expect(wiki.getByRole('heading', { name: 'Glossary', level: 2 })).toBeVisible();
  await wiki.getByRole('button', { name: '‹ Wiki' }).click();
  await expect(wiki.getByText('2 pages · 1 source')).toBeVisible();
});

test('the wiki shows its pages and sources at once, and what cites them once every script is read (AR-10f)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: cited, 'wiki/Style guide.md': STYLE, 'wiki/sources/how-leaves.md': SOURCE });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  // Every script.md read waits from here until `release()`.
  await page.evaluate(() => {
    const getFile = FileSystemFileHandle.prototype.getFile;
    let release!: () => void;
    const held = new Promise<void>((resolve) => (release = resolve));
    (window as unknown as { release: () => void }).release = release;
    FileSystemFileHandle.prototype.getFile = async function () {
      if (this.name === 'script.md') await held;
      return getFile.call(this);
    };
  });
  await page.getByRole('button', { name: 'Open the wiki' }).click();
  const wiki = page.getByRole('complementary', { name: 'Wiki' });
  await expect(wiki.getByText('1 page · 1 source')).toBeVisible();
  await expect(wiki.getByRole('button', { name: /^How Leaves Make Food$/ })).toBeVisible();
  await wiki.getByRole('button', { name: /^Style guide/ }).click();
  await expect(wiki.getByRole('heading', { name: 'Numbers' })).toBeVisible();
  await expect(wiki.getByText(/Cited in:/)).toHaveCount(0);
  await page.evaluate(() => (window as unknown as { release: () => void }).release());
  await expect(wiki.getByText(/Cited in:.*row 1/)).toBeVisible();
  await wiki.getByRole('button', { name: '‹ Wiki' }).click();
  await expect(wiki.getByRole('button', { name: /How Leaves Make Food\s*not cited/ })).toBeVisible();
});

test('a new page is written to wiki/, saved as you type; a major version is kept and can be brought back', async ({ page }) => {
  const wiki = await openWiki(page);
  await wiki.getByRole('button', { name: '+ New page' }).click();
  await wiki.getByRole('button', { name: 'Make the page' }).click();
  await expect(wiki.getByRole('alert')).toHaveText('Give the page a title.');
  await wiki.getByLabel('Title of the new page').fill('Glossary');
  await wiki.getByRole('button', { name: 'Make the page' }).click();
  await expect(wiki.getByRole('alert')).toHaveText('There is a page with that title already.');
  await wiki.getByLabel('Title of the new page').fill('How to record');
  await wiki.getByRole('button', { name: 'Make the page' }).click();
  await expect(wiki.getByRole('heading', { name: 'How to record', level: 2 })).toBeVisible();

  await wiki.getByLabel('The page').fill('# How to record\n\nFind a quiet room.\n');
  await expect.poll(() => readFile(page, 'wiki/how-to-record.md')).toBe('# How to record\n\nFind a quiet room.\n');
  await expect(wiki.getByText('Find a quiet room.')).toBeVisible();

  // Versions and Save as a major version are in the page's ⋯ (the wiki-dots helper, on to begin with).
  const more = wiki.getByRole('button', { name: 'More for this page' });
  await more.click();
  await page.getByRole('menuitem', { name: 'Save as a major version' }).click();
  await expect(wiki.getByText(/Kept as a major version/)).toBeVisible();
  await expect.poll(async () => (await listFiles(page, 'wiki/.versions/how-to-record')).filter((n) => n.endsWith(' Sam.md')).length).toBe(1);

  await wiki.getByLabel('The page').fill('# How to record\n\nAnywhere will do.\n');
  await expect.poll(() => readFile(page, 'wiki/how-to-record.md')).toContain('Anywhere will do.');
  await more.click();
  await page.getByRole('menuitem', { name: 'Versions · 1' }).click();
  await wiki.getByRole('button', { name: /Sam$/ }).click();
  await expect(wiki.getByText('Find a quiet room.')).toBeVisible();
  await wiki.getByRole('button', { name: 'Bring this version back' }).click();
  await expect.poll(() => readFile(page, 'wiki/how-to-record.md')).toContain('Find a quiet room.');
  await more.click();
  await expect(page.getByRole('menuitem', { name: 'Versions · 2' })).toBeVisible(); // the page before was kept too
});

test('a title may have any character: the file is a short slug, the title its heading, links find it by title', async ({ page }) => {
  const wiki = await openWiki(page, { 'wiki/Index.md': '# Index\n\nSee [[Pros/cons: "A" or B?]].\n' });
  await wiki.getByRole('button', { name: '+ New page' }).click();
  await wiki.getByLabel('Title of the new page').fill('Pros/cons: "A" or B?');
  await wiki.getByRole('button', { name: 'Make the page' }).click();
  await expect(wiki.getByRole('heading', { name: 'Pros/cons: "A" or B?', level: 2 })).toBeVisible();
  await expect.poll(() => readFile(page, 'wiki/pros-cons-a-or-b.md')).toBe('# Pros/cons: "A" or B?\n\n');
  await expect(wiki.getByText(/Linked from:\s*Index/)).toBeVisible();

  await wiki.getByRole('button', { name: '‹ Wiki' }).click();
  await expect(wiki.getByRole('button', { name: 'Pros/cons: "A" or B?' })).toBeVisible();
  await wiki.getByRole('button', { name: 'Index' }).click();
  await wiki.getByRole('link', { name: 'Pros/cons: "A" or B?' }).click();
  await expect(wiki.getByRole('heading', { name: 'Pros/cons: "A" or B?', level: 2 })).toBeVisible();
  await wiki.getByRole('button', { name: '‹ Wiki' }).click();
  await wiki.getByRole('button', { name: '+ New page' }).click();
  await wiki.getByLabel('Title of the new page').fill('pros/cons: "a" or b?');
  await wiki.getByRole('button', { name: 'Make the page' }).click();
  await expect(wiki.getByRole('alert')).toHaveText('There is a page with that title already.');
});

test('a calculator runs in a locked box: its script works, the app is out of reach', async ({ page }) => {
  const wiki = await openWiki(page, { 'wiki/Reading time.md': '# Reading time\n\n![[calc.html]]\n', 'wiki/assets/calc.html': CALC });
  await expect(wiki.getByRole('button', { name: /Reading time\s*runs/ })).toBeVisible();
  await wiki.getByRole('button', { name: /^Reading time/ }).click();
  await expect(wiki.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts');
  const calc = page.frameLocator('iframe[title="calc.html"]');
  await expect(calc.locator('#out')).toHaveText('2.0 min');
  await calc.locator('#w').fill('450');
  await expect(calc.locator('#out')).toHaveText('3.0 min');
  await expect(calc.locator('#parent')).toHaveText('parent locked');
  await expect(calc.locator('#parent')).toHaveAttribute('data-studio', 'undefined'); // a plugin's way to the site (PL-1c) is no calculator's
  await expect(calc.locator('#loaded')).toHaveText('loaded');
});

// WK-1: a calculator's own Download and the site's Take a picture are caught as an offer, saved where the person says.
const CHART = `<!doctype html><html><body><canvas id="c" width="40" height="20"></canvas><button id="dl">Download picture</button>
<script>
  const c = document.getElementById('c'); c.getContext('2d').fillRect(0, 0, 40, 20);
  document.getElementById('dl').addEventListener('click', () => c.toBlob((blob) => {
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = '../chart.png'; link.click();
  }));
</script></body></html>`;
const PNG = 'base64:iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const png = async (page: Page, path: string) => page.evaluate(async (path) => {
  let dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('Video Scripts');
  const parts = path.split('/');
  for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
  const bytes = new Uint8Array(await (await (await dir.getFileHandle(parts.at(-1)!)).getFile()).arrayBuffer());
  return { size: bytes.length, png: bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 };
}, path);

test("a calculator's Download is offered to the script's files: Replace swaps it on the rows, Keep both adds a copy (WK-1)", async ({ page }) => {
  const shows = cited.replace('- assets/leaf-closeup.jpg', '- assets/chart.png (edit: crop 0 0 50 50)').replace('Timeline: clip runs', 'Timeline: without assets/chart.png, clip runs');
  const wiki = await openWiki(page, { [SCRIPT]: shows, 'Episode 03/assets/chart.png': PNG, 'wiki/Charts.md': '# Charts\n\n![[chart.html]]\n', 'wiki/assets/chart.html': CHART });
  await wiki.getByRole('button', { name: /^Charts/ }).click();
  const calc = page.frameLocator('iframe[title="chart.html"]');
  await calc.getByRole('button', { name: 'Download picture' }).click();
  await expect(wiki.getByRole('status').filter({ hasText: 'It made' })).toContainText('It made chart.png.'); // its name can't carry a path
  expect(await listFiles(page, 'Episode 03/assets')).toEqual(['chart.png']); // nothing is saved until asked
  await wiki.getByRole('button', { name: "Save to the script's files" }).click();
  await expect(wiki.getByRole('status').filter({ hasText: 'already' })).toContainText("chart.png is already in the script's files.");
  await wiki.getByRole('button', { name: 'Replace it' }).click();
  await expect(wiki.getByRole('status').filter({ hasText: 'Saved as' })).toContainText("Saved as chart 2.png in the script's files. Row 1 now shows it. chart.png is kept.");
  await expect.poll(async () => readFile(page, SCRIPT)).toContain('- assets/chart 2.png (edit: crop 0 0 50 50)'); // the line's edit stays
  expect(await readFile(page, SCRIPT)).toContain('without assets/chart 2.png'); // and it stays left out of the timeline
  expect((await png(page, 'Episode 03/assets/chart.png')).size).toBe(70); // the old file is as it was
  expect((await png(page, 'Episode 03/assets/chart 2.png')).png).toBe(true);

  // Again: the newest copy is the one there now, and Keep both swaps nothing.
  await calc.getByRole('button', { name: 'Download picture' }).click();
  await wiki.getByRole('button', { name: "Save to the script's files" }).click();
  await expect(wiki.getByRole('status').filter({ hasText: 'already' })).toContainText('chart 2.png is already');
  await wiki.getByRole('button', { name: 'Keep both' }).click();
  await expect(wiki.getByRole('status').filter({ hasText: 'Saved as' })).toContainText("Saved as chart 3.png in the script's files, on no row.");
  expect((await listFiles(page, 'Episode 03/assets')).sort()).toEqual(['chart 2.png', 'chart 3.png', 'chart.png']);
  expect(await readFile(page, SCRIPT)).not.toContain('chart 3.png');
});

test("a calculator's Download saved to the wiki's files: Replace points the pages at the new picture (WK-1)", async ({ page }) => {
  const wiki = await openWiki(page, { 'wiki/Charts.md': '# Charts\n\n![[chart.png]]\n\n![[chart.html]]\n', 'wiki/Other.md': '# Other\n\n![the chart](assets/chart.png)\n', 'wiki/assets/chart.html': CHART, 'wiki/assets/chart.png': PNG });
  await wiki.getByRole('button', { name: /^Charts/ }).click();
  await page.frameLocator('iframe[title="chart.html"]').getByRole('button', { name: 'Download picture' }).click();
  await wiki.getByRole('button', { name: "Save to the wiki's files" }).click();
  await expect(wiki.getByRole('status').filter({ hasText: 'already' })).toContainText("chart.png is already in the wiki's files.");
  await wiki.getByRole('button', { name: 'Replace it' }).click();
  await expect(wiki.getByRole('status').filter({ hasText: 'Saved as' })).toContainText("Saved as chart 2.png in the wiki's files. 2 pages now show it. chart.png is kept.");
  await expect.poll(async () => readFile(page, 'wiki/Charts.md')).toBe('# Charts\n\n![[chart 2.png]]\n\n![[chart.html]]\n');
  expect(await readFile(page, 'wiki/Other.md')).toBe('# Other\n\n![[chart 2.png]]\n'); // a name with a space only shows this way
  await wiki.getByRole('button', { name: '‹ Wiki' }).click();
  await wiki.getByRole('button', { name: /^Other/ }).click();
  await expect(wiki.getByRole('img', { name: 'chart 2.png' })).toBeVisible(); // drawn, not left as text
  expect((await png(page, 'wiki/assets/chart.png')).size).toBe(70); // kept, for the major versions that show it
  await expect(wiki.getByRole('img', { name: 'chart 2.png' })).toBeVisible(); // the open page shows the new one
});

test('Take a picture photographs any calculator; from the script list it goes to the wiki (WK-1)', async ({ page }) => {
  await setUp(page, '', { [SCRIPT]: cited, 'wiki/Reading time.md': '# Reading time\n\n![[calc.html]]\n', 'wiki/assets/calc.html': CALC });
  await page.getByRole('button', { name: 'Wiki', exact: true }).click();
  const win = page.getByRole('dialog', { name: 'Wiki' });
  await win.getByRole('button', { name: /^Reading time/ }).click();
  await expect(page.frameLocator('iframe[title="calc.html"]').locator('#out')).toHaveText('2.0 min');
  await win.getByRole('button', { name: 'Take a picture' }).click();
  await expect(win.getByRole('status').filter({ hasText: 'It made' })).toContainText('It made calc.png.');
  await expect(win.getByRole('button', { name: "Save to the script's files" })).toHaveCount(0); // no script is open
  await win.getByRole('button', { name: 'Save as a new file' }).click();
  await expect(win.getByRole('status').filter({ hasText: 'Saved as' })).toContainText("Saved as calc.png in the wiki's files.");
  const made = await png(page, 'wiki/assets/calc.png');
  expect(made.png).toBe(true);
  expect(made.size).toBeGreaterThan(500); // a drawn page, not an empty picture
});

test('Build a calculator gives the brief and a starter file whose Download picture works in the box (WK-1)', async ({ page }) => {
  const wiki = await openWiki(page, { 'wiki/Starter.md': '# Starter\n\n![[starter.html]]\n', 'wiki/assets/starter.html': CALC_STARTER });
  await wiki.getByRole('button', { name: /^Starter/ }).click();
  await page.frameLocator('iframe[title="starter.html"]').getByRole('button', { name: 'Download picture' }).click();
  await expect(wiki.getByRole('status').filter({ hasText: 'It made' })).toContainText('It made my-calculator.png.');
  await wiki.getByRole('button', { name: 'Discard' }).click();
  await expect(wiki.getByText('It made')).toHaveCount(0);

  await wiki.getByRole('button', { name: 'Add to this page' }).click();
  await page.getByRole('menuitem', { name: 'Build a calculator…' }).click();
  const help = page.getByRole('dialog', { name: 'Build a calculator' });
  await expect(help.getByText('Build one self-contained .html file')).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), help.getByRole('button', { name: 'Get the starter file' }).click()]);
  expect(file.suggestedFilename()).toBe('calculator-starter.html');
  expect(readFileSync(await file.path(), 'utf8')).toBe(CALC_STARTER);
});

test('a citation card opens the wiki at its page', async ({ page }) => {
  await openWiki(page);
  await page.getByRole('button', { name: 'Close wiki' }).click();
  const box = page.getByLabel('Dialogue, row 1');
  await box.click();
  await box.evaluate((el: HTMLTextAreaElement) => {
    const at = el.value.indexOf('@wiki') + 2;
    el.setSelectionRange(at, at);
    el.dispatchEvent(new KeyboardEvent('keyup'));
  });
  await page.getByRole('group', { name: 'Citation [1]' }).getByRole('button', { name: 'Open in the wiki' }).click();
  const wiki = page.getByRole('complementary', { name: 'Wiki' });
  await expect(wiki.getByRole('heading', { name: 'Style guide', level: 2 })).toBeVisible();
});

test('the script list opens the wiki, and the asset browser has its files first', async ({ page }) => {
  await setUp(page, '', { [SCRIPT]: cited, 'wiki/Style guide.md': STYLE, 'wiki/assets/brand.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>' });
  await page.getByRole('button', { name: 'Wiki', exact: true }).click();
  const win = page.getByRole('dialog', { name: 'Wiki' });
  await win.getByRole('button', { name: /^Style guide/ }).click();
  await expect(win.getByRole('heading', { name: 'Style guide', level: 2 })).toBeVisible();
  await win.getByRole('button', { name: 'Close' }).click();

  await page.getByRole('button', { name: 'Files', exact: true }).click();
  const files = page.getByRole('dialog', { name: 'Files in every script and the wiki' });
  await expect(files.getByRole('region').first()).toHaveAccessibleName('Wiki');
  await expect(files.getByRole('button', { name: /brand\.svg\s*In the wiki/ })).toBeVisible();
});

// Kiva 2026-12-18 ("loading feels buggy, maybe the window changing size"): the window grew with each step of a page
// being read and drawn (487, 307, 376, 846, 1142 px in a tenth of a second) and shrank on going back. Pick A: it is
// as tall as the screen allows, list and page alike, and the page's title is its own from the first frame.
test("the wiki window keeps one size while a page opens and on going back, and the title never shows the file's name", async ({ page }) => {
  await setUp(page, '', { [SCRIPT]: cited, 'wiki/Style guide.md': STYLE, 'wiki/Guides/recording.md': '# Recording: tips\n\n' + 'A line.\n\n'.repeat(60) });
  await page.getByRole('button', { name: 'Wiki', exact: true }).click();
  const win = page.getByRole('dialog', { name: 'Wiki' });
  await expect(win.getByRole('button', { name: /^Style guide/ })).toBeVisible();
  await page.evaluate(() => {
    const seen = ((window as unknown as { seen: string[] }).seen = [] as string[]);
    const each = () => {
      const box = document.querySelector('dialog .window');
      if (box) seen.push(`${Math.round(box.getBoundingClientRect().height)} ${document.querySelector('.wiki h2')?.textContent ?? ''}`);
      requestAnimationFrame(each);
    };
    each();
  });
  for (const name of [/^Guides\/Recording/, /^Style guide/]) {
    await win.getByRole('button', { name }).click();
    await expect(win.getByLabel('The page')).toBeVisible();
    await win.getByRole('button', { name: '‹ Wiki' }).click();
    await expect(win.getByRole('button', { name })).toBeVisible();
  }
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(new Set(seen.map((s) => s.split(' ')[0])).size).toBe(1);
  expect(seen.some((s) => s.endsWith('recording'))).toBe(false);
  // The window fits the screen: the dimmed page around it has nothing to scroll.
  expect(await page.locator('dialog').evaluate((d) => d.scrollHeight <= d.clientHeight)).toBe(true);
});

test('a page is live Markdown: formatted as it is typed, the marks showing only on the caret\'s line (LM-1)', async ({ page }) => {
  const wiki = await openWiki(page);
  await wiki.getByRole('button', { name: /^Style guide/ }).click();
  const box = wiki.getByLabel('The page');
  // The first "# Style guide" only repeats the title above: hidden until the caret goes to it.
  await expect(box.getByText('# Style guide')).toHaveCount(0);
  await expect(box.locator('strong', { hasText: 'glossary' })).toBeVisible();
  await expect(box.getByText('**glossary**')).toHaveCount(0);

  // Typing on a line shows that line's marks and formats as it goes; leaving it hides them.
  await box.getByText('How we write.').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Keep it **short**');
  await expect(box.getByText('How we write. Keep it **short**')).toBeVisible();
  await expect(box.locator('strong', { hasText: 'short' })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(box.getByText('How we write. Keep it short')).toBeVisible();
  await expect.poll(() => readFile(page, 'wiki/Style guide.md')).toContain('How we write. Keep it **short**\n');

  // A tick box ticks with a click and saves; a [[link]] still goes to its page.
  await wiki.getByRole('checkbox', { name: 'Check the glossary: [[Glossary]]' }).click();
  await expect.poll(() => readFile(page, 'wiki/Style guide.md')).toContain('- [x] Check the **glossary**');
  await wiki.getByRole('link', { name: 'Glossary' }).click();
  await expect(wiki.getByRole('heading', { name: 'Glossary', level: 2 })).toBeVisible();
});

test('code shows as written in the live box, and a link over two lines keeps its marks (LM-1)', async ({ page }) => {
  const wiki = await openWiki(page, { 'wiki/Shell.md': '# Shell\n\n```\necho $HOME and $PATH\n![[calc.html]]\n```\n\nSee [the\nguide](https://a.example/) and `$x$`.\n', 'wiki/assets/calc.html': CALC });
  await wiki.getByRole('button', { name: /^Shell/ }).click();
  const box = wiki.getByLabel('The page');
  await expect(box.getByText('echo $HOME and $PATH')).toBeVisible();
  await expect(box.getByText('![[calc.html]]')).toBeVisible();
  await expect(wiki.locator('iframe')).toHaveCount(0);
  await expect(box.locator('.md-math')).toHaveCount(0);
  await expect(box.getByText('See [the')).toBeVisible();
  // Tab into the box starts after the hidden title: typing never goes into it.
  await box.focus();
  await page.keyboard.type('X');
  await expect.poll(() => readFile(page, 'wiki/Shell.md')).toMatch(/^# Shell\n\nX```/);
});

// WK-2 (issue #776, the user's pick B): the page's tools are one Add dropdown by the title, and Versions sits in the
// line under it; no row of buttons above the page.
test('a page adds through the Add dropdown by its title, and Versions is in the line under it (WK-2)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('helpers-off', 'wiki-dots')); // the ⋯ helper off: Versions in the line
  const wiki = await openWiki(page);
  await wiki.getByRole('button', { name: /^Style guide/ }).click();
  const add = wiki.getByRole('button', { name: 'Add to this page' });
  const title = wiki.getByRole('heading', { name: 'Style guide' });
  // Beside the title, on its line.
  const [a, t] = [(await add.boundingBox())!, (await title.boundingBox())!];
  expect(a.x).toBeGreaterThan(t.x);
  expect(a.y).toBeLessThan(t.y + t.height);
  await expect(wiki.locator('.meta').getByRole('button', { name: 'Versions · 0' })).toBeVisible();
  await add.click();
  await expect(page.getByRole('menu', { name: 'Add' }).getByRole('menuitem')).toHaveText(['Choose a file…', 'Reuse a file…', 'Build a calculator…']);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Choose a file…' }).click();
  await (await chooser).setFiles({ name: 'leaf.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>') });
  await expect.poll(() => readFile(page, 'wiki/Style guide.md')).toContain('![[leaf.svg]]');
  expect(await listFiles(page, 'wiki/assets')).toContain('leaf.svg');
  await add.click();
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  await expect(page.getByRole('dialog', { name: 'Reuse a file' })).toBeVisible();
});

// WK-2's pair of helpers (Kiva 2026-12-17, "A and B, pair of helpers"): `wiki-dots` on puts Versions and Save as a major
// version in a ⋯ by the title; `wiki-add` off puts the ways to add in it too, or, with both off, in a row of buttons.
test('the wiki page\'s ⋯ helper holds Versions and Save, and with Add off the ways to add (WK-2)', async ({ page }) => {
  const wiki = await openWiki(page);
  await wiki.getByRole('button', { name: /^Style guide/ }).click();
  const more = wiki.getByRole('button', { name: 'More for this page' });
  await expect(wiki.getByRole('button', { name: 'Add to this page' })).toBeVisible();
  await expect(wiki.locator('.meta').getByRole('button')).toHaveCount(0);
  await more.click();
  await expect(page.getByRole('menu', { name: 'More', exact: true }).getByRole('menuitem')).toHaveText(['Versions · 0', 'Save as a major version', 'Count its list as lessons']);
  await page.getByRole('menuitem', { name: 'Versions · 0' }).click();
  await expect(wiki.getByRole('region', { name: 'Versions' })).toBeVisible();
});

test('with Add off and the ⋯ on, the wiki page\'s ⋯ holds the ways to add first (WK-2)', async ({ page }) => {
  await page.addInitScript(() => (localStorage.setItem('helpers-off', 'wiki-add')));
  const wiki = await openWiki(page);
  await wiki.getByRole('button', { name: /^Style guide/ }).click();
  await expect(wiki.getByRole('button', { name: 'Add to this page' })).toHaveCount(0);
  await expect(wiki.locator('.tools')).toHaveCount(0);
  await wiki.getByRole('button', { name: 'More for this page' }).click();
  await expect(page.getByRole('menu', { name: 'More', exact: true }).getByRole('menuitem')).toHaveText(['Choose a file…', 'Reuse a file…', 'Build a calculator…', 'Versions · 0', 'Save as a major version', 'Count its list as lessons']);
});

test('with both wiki helpers off, the ways to add are a row of buttons above the title (WK-2)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('helpers-off', 'wiki-add wiki-dots'));
  const wiki = await openWiki(page);
  await wiki.getByRole('button', { name: /^Style guide/ }).click();
  await expect(wiki.getByRole('button', { name: 'Add to this page' })).toHaveCount(0);
  await expect(wiki.getByRole('button', { name: 'More for this page' })).toHaveCount(0);
  await expect(wiki.locator('.tools').getByRole('button')).toHaveText(['Choose a file…', 'Reuse a file…', 'Build a calculator…']);
  await wiki.locator('.tools').getByRole('button', { name: 'Reuse a file…' }).click();
  await expect(page.getByRole('dialog', { name: 'Reuse a file' })).toBeVisible();
  await expect(wiki.locator('.meta').getByRole('button', { name: 'Versions · 0' })).toBeVisible();
});

test("a [[Page]] link in a source's notes goes to that page", async ({ page }) => {
  const wiki = await openWiki(page, { 'wiki/sources/how-leaves.md': SOURCE + '\nSee the [[Glossary]] for the words.\n' });
  await wiki.getByRole('button', { name: /How Leaves Make Food/ }).click();
  await wiki.getByRole('link', { name: 'Glossary' }).click();
  await expect(wiki.getByRole('heading', { name: 'Glossary', level: 2 })).toBeVisible();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible(); // still in the script, not sent to the list
});

test("a [[Page]] link in an older version goes to that page", async ({ page }) => {
  const wiki = await openWiki(page, { 'wiki/.versions/Style guide/2026-11-01T10-00-00Z Sam.md': '# Style guide\n\nOlder: see [[Glossary]].\n' });
  await wiki.getByRole('button', { name: /^Style guide/ }).click();
  await wiki.getByRole('button', { name: 'More for this page' }).click();
  await page.getByRole('menuitem', { name: 'Versions · 1' }).click();
  await wiki.getByRole('button', { name: /Sam$/ }).click();
  await wiki.locator('.old').getByRole('link', { name: 'Glossary' }).click();
  await expect(wiki.getByRole('heading', { name: 'Glossary', level: 2 })).toBeVisible();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
});
