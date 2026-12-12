import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { listFiles, readFile, setUp } from './folder';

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

  await wiki.getByRole('button', { name: 'Save as a major version' }).click();
  await expect(wiki.getByText(/Kept as a major version/)).toBeVisible();
  await expect.poll(async () => (await listFiles(page, 'wiki/.versions/how-to-record')).filter((n) => n.endsWith(' Sam.md')).length).toBe(1);

  await wiki.getByLabel('The page').fill('# How to record\n\nAnywhere will do.\n');
  await expect.poll(() => readFile(page, 'wiki/how-to-record.md')).toContain('Anywhere will do.');
  await wiki.getByRole('button', { name: 'Versions · 1' }).click();
  await wiki.getByRole('button', { name: /Sam$/ }).click();
  await expect(wiki.getByText('Find a quiet room.')).toBeVisible();
  await wiki.getByRole('button', { name: 'Bring this version back' }).click();
  await expect.poll(() => readFile(page, 'wiki/how-to-record.md')).toContain('Find a quiet room.');
  await expect(wiki.getByRole('button', { name: 'Versions · 2' })).toBeVisible(); // the page before was kept too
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
