import { expect, test, type Page } from './base';
import { setUp } from './folder';

// SE-3: a script file is untrusted. Anyone with the shared folder can write anything into script.md, plan.md or an
// asset, so these try to sneak a script into the page through every place script text becomes HTML. A script that
// ran would break the policy (base.ts fails the test on any refusal); `planted` also finds what the policy would
// have stopped, so a gap in the escaping fails the test even if the policy one day lets it through.

const IMG = '<img src=x onerror="window.pwned=1">';
const BAD = [
  `<script>window.pwned=1</script>`,
  IMG,
  `<u>${IMG}</u>`,
  `**${IMG}**`,
  `[click](javascript:window.pwned=1)`,
  `[click](https://a.example/"onmouseover="window.pwned=1)`,
  `$\\href{javascript:window.pwned=1}{eq}$`,
  `$\\htmlData{x=1}{eq}$`,
  `$\\includegraphics{https://a.example/x.png}$`,
  `<svg onload="window.pwned=1"></svg>`,
  `<a href="javascript:window.pwned=1">a</a>`,
  `<iframe src="javascript:window.pwned=1"></iframe>`,
].join('\n');

const SCRIPT = `---
title: Sneaky ${IMG}
status: in review
authors: [${IMG}]
credits: [{"id": "p1", "name": "Eve ${IMG}", "role": "<script>window.pwned=1</script>", "as": "Eve"}]
---

# Intro ${IMG}

## 1 <!-- id: aaaa1 -->
Speaker: Eve
Dialogue:
${BAD}

On screen:
${BAD}

Files:
- [click](javascript:window.pwned=1)
- [data](data:text/html,<script>window.pwned=1</script>)
- [vb](vbscript:msgbox)
- javascript:window.pwned=1
- assets/evil.svg
- assets/evil.html
- ${IMG}

## 2 <!-- id: aaaa2 -->
Dialogue:
Plain words.

On screen:
A plain shot.
`;

const PLAN = `- [ ] ${IMG}\n- [click](javascript:window.pwned=1)\n<script>window.pwned=1</script>\n`;
const EVIL_SVG = '<svg xmlns="http://www.w3.org/2000/svg" onload="window.opener && (window.opener.pwned=1)"><script>window.pwned=1</script><rect width="10" height="10"/></svg>';
const EVIL_HTML = '<!doctype html><title>evil</title><script>window.pwned=1</script><img src=x onerror="window.pwned=1"><p>evil page</p>';

// Anything in the page that a script file could have planted: an inline handler, a script or frame that isn't the
// app's own, or a javascript:/data: address.
async function planted(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const found: string[] = [];
    for (const el of document.querySelectorAll('*')) {
      for (const a of el.attributes) {
        if (/^on/i.test(a.name)) found.push(`<${el.localName} ${a.name}>`);
        if (/^(href|src|xlink:href|action|formaction|data)$/i.test(a.name) && /^\s*(javascript|vbscript|data:text\/html)/i.test(a.value)) {
          found.push(`<${el.localName} ${a.name}="${a.value}">`);
        }
      }
      // The app's own locked box (lib/sandbox.md), which draws a web page's picture (AS-38b), is no planted frame.
      const box = el.localName === 'iframe' && el.getAttribute('sandbox') === 'allow-scripts' && /\/sandbox\.html$/.test((el as HTMLIFrameElement).src);
      if (/^(iframe|object|embed|frame|base|form)$/.test(el.localName) && !box) found.push(`<${el.localName}>`);
      if (el.localName === 'script' && !(el as HTMLScriptElement).src.startsWith(location.origin)) found.push('<script>');
    }
    if ((window as unknown as { pwned?: number }).pwned) found.push('window.pwned');
    return found;
  });
}

async function open(page: Page) {
  await setUp(page, '#/Sneaky', {
    'Sneaky/script.md': SCRIPT,
    'Sneaky/plan.md': PLAN,
    'Sneaky/assets/evil.svg': EVIL_SVG,
    'Sneaky/assets/evil.html': EVIL_HTML,
  });
  await expect(page.getByLabel('Dialogue, row 2')).toBeVisible();
}

test('A hostile script.md shows as text in Write, Review, History, Share, Print, Export and the teleprompter', async ({ page }) => {
  await open(page);
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue(/<script>window.pwned=1<\/script>/);
  await expect(page.getByText('[click](javascript:window.pwned=1)', { exact: true }).first()).toBeVisible(); // words, not a link
  expect(await planted(page), 'Write').toEqual([]);

  // AS-16c: Reuse a file's List view and the Assets tab's Rename box.
  await page.getByLabel('Dialogue, row 1').hover();
  await page.getByRole('button', { name: /^Add to row \d+'s files$/ }).first().click();
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  await page.getByRole('group', { name: 'View' }).getByRole('button', { name: 'List' }).click();
  await expect(page.locator('tbody .file').first()).toBeVisible();
  // The row's + Add stays open behind the window, with the app's own <form> for a link or a note.
  expect((await planted(page)).filter((p) => p !== '<form>'), 'Reuse a file, List').toEqual([]);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^Assets/ }).click();
  await page.getByRole('region', { name: 'Assets' }).getByRole('button', { name: 'evil.svg' }).press('F2');
  await expect(page.getByLabel('New name for evil.svg')).toBeFocused();
  expect(await planted(page), 'Assets, Rename').toEqual([]);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^Write/ }).click();

  await page.getByRole('button', { name: 'Export / Share' }).click();
  await expect(page.getByLabel('How it looks in Teams')).toContainText('Sneaky <img src=x');
  expect(await planted(page), 'Share').toEqual([]);
  await page.keyboard.press('Escape');

  for (const tab of ['Review', 'History']) {
    await page.getByRole('button', { name: new RegExp(`^${tab}`) }).click();
    await expect(page.getByText(IMG).first()).toBeVisible();
    expect(await planted(page), tab).toEqual([]);
  }
  await page.getByRole('button', { name: /^Write/ }).click();

  // Subtitles from the timeline (EX-5) show the dialogue's words.
  await page.evaluate(() => localStorage.setItem('export-subtitles', JSON.stringify({ from: 'timeline' })));
  for (const item of ['Print…', 'Storyboard…', 'Fountain (.fountain)', 'Final Draft (.fdx)', 'Resolve / Premiere (.zip)', 'Subtitles (.srt, .vtt)']) {
    await page.getByRole('button', { name: 'Export / Share' }).click();
    await page.getByRole('button', { name: item }).click();
    await expect(page.getByLabel('Preview')).toContainText('<img src=x');
    expect(await planted(page), item).toEqual([]);
    await page.getByRole('button', { name: 'Back to the script' }).click();
  }

  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Teleprompter' }).click();
  await expect(page.getByRole('dialog', { name: 'Teleprompter' })).toContainText('<script>window.pwned=1</script>');
  expect(await planted(page), 'Teleprompter').toEqual([]);
});

test('A page or SVG in the script folder downloads instead of opening as a page of the app', async ({ page, context }) => {
  await open(page);
  const tabs: Page[] = [];
  context.on('page', (p) => tabs.push(p));
  for (const [button, name] of [[{ name: 'Open evil.svg' }, 'evil.svg'], [{ name: 'Open evil.html' }, 'evil.html']] as const) {
    const download = page.waitForEvent('download');
    await page.getByRole('button', button).click();
    expect((await download).suggestedFilename()).toBe(name);
  }
  expect(tabs).toEqual([]);
  expect(await planted(page)).toEqual([]);
});

test('A picture still opens in a tab, as a picture whatever is inside it', async ({ page, context }) => {
  await setUp(page, '#/Sneaky', {
    'Sneaky/script.md': SCRIPT.replace('- assets/evil.svg', '- assets/fake.png'),
    'Sneaky/assets/fake.png': EVIL_HTML, // a page renamed .png
  });
  await expect(page.getByLabel('Dialogue, row 2')).toBeVisible();
  const tab = context.waitForEvent('page');
  await page.getByRole('button', { name: /^fake\.png/ }).click();
  const opened = await tab;
  await opened.waitForLoadState();
  expect(await opened.evaluate(() => document.contentType)).toBe('image/png');
  expect(await opened.evaluate(() => (window as unknown as { pwned?: number }).pwned)).toBeUndefined();
});

// SB-23: the dialogue and the on-screen text over the timeline's preview are text too.
test('A hostile script.md shows as text over the timeline preview', async ({ page }) => {
  await page.addInitScript(() => { localStorage.setItem('timeline-open', '1'); localStorage.setItem('prompter-speed', '20'); });
  await setUp(page, '#/Sneaky', { 'Sneaky/script.md': SCRIPT.replace('status: in review\n', 'status: in review\npreview text: dialogue, on screen\n') });
  await page.getByRole('button', { name: 'Play from row 1' }).click();
  await expect(page.locator('.preview .cap:not(.os)')).toContainText('<script>window.pwned=1</script>');
  await expect(page.locator('.preview .cap.os')).toContainText('<script>window.pwned=1</script>'); // SB-26: both at once
  await expect.poll(() => page.locator('.preview .cap.os img').first().evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0); // EQ-2: its \\href equations drawn as KaTeX's pictures
  expect(await planted(page), 'Dialogue and on-screen text over the preview').toEqual([]);
  // HI-7: the same words over History's player.
  await page.keyboard.press('Escape'); // pauses
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await page.getByRole('button', { name: 'Play this version' }).click();
  await expect(page.getByRole('complementary', { name: 'Player' }).locator('.cap:not(.os)')).toContainText('<script>window.pwned=1</script>');
  expect(await planted(page), "History's player").toEqual([]);
});

test('A hostile wiki page shows as text in its live box, its marks and equations drawn safely (LM-1)', async ({ page }) => {
  await setUp(page, '#/Sneaky', { 'Sneaky/script.md': SCRIPT, 'wiki/Trap.md': `# Trap\n\n${BAD.replaceAll('\n', '\n\n')}\n\n- [ ] ${IMG}\n` }); // paragraphs: an HTML line starts a block
  await expect(page.getByLabel('Dialogue, row 2')).toBeVisible();
  await page.getByRole('button', { name: 'Open the wiki' }).click();
  const wiki = page.getByRole('complementary', { name: 'Wiki' });
  await wiki.getByRole('button', { name: /^Trap/ }).click();
  const box = wiki.getByLabel('The page');
  await expect(box).toContainText('<script>window.pwned=1</script>');
  await box.locator('a.md-link').first().click();
  await expect(box.locator('.md-math').first()).toBeVisible();
  expect(await planted(page)).toEqual([]);
});

test('A hostile wiki table shows as text in its grid, drawn and while a cell is typed in (LM-4)', async ({ page }) => {
  const table = `| Bad | Also |\n|---|---|\n${BAD.split('\n').map((b) => `| ${b} | ${IMG} |`).join('\n')}\n`;
  await setUp(page, '#/Sneaky', { 'Sneaky/script.md': SCRIPT, 'wiki/Grid.md': `# Grid\n\n${table}` });
  await expect(page.getByLabel('Dialogue, row 2')).toBeVisible();
  await page.getByRole('button', { name: 'Open the wiki' }).click();
  const wiki = page.getByRole('complementary', { name: 'Wiki' });
  await wiki.getByRole('button', { name: /^Grid/ }).click();
  const grid = wiki.getByLabel('The page').locator('table');
  await expect(grid).toContainText('<script>window.pwned=1</script>');
  await expect(grid.locator('img, svg:not(.tbl-handle-grip), iframe, script, a')).toHaveCount(0);
  await grid.getByText(IMG).first().click();
  await expect(grid.locator('.tbl-cell-editor .cm-content')).toBeFocused();
  expect(await planted(page)).toEqual([]);
});

test('A hostile word stays text in the spell check\'s underlines and its card (SP-1)', async ({ page }) => {
  await setUp(page, '#/Sneaky', { 'Sneaky/script.md': SCRIPT });
  const box = page.getByLabel('Dialogue, row 2');
  await box.click();
  await box.fill(`Zxqvb<img src=x onerror="window.pwned=1">qwzz and ${IMG}`);
  const miss = page.locator('.squiggles .miss').first();
  await expect(miss).toBeVisible({ timeout: 20_000 });
  const at = (await miss.boundingBox())!;
  const field = (await box.boundingBox())!;
  await box.click({ position: { x: at.x - field.x + 4, y: at.y - field.y + at.height / 2 } });
  await expect(page.getByRole('menu')).toBeVisible();
  expect(await page.locator('.squiggles img, [role="menu"] img').count()).toBe(0);
  expect(await planted(page)).toEqual([]);
});

test('A hostile version note shows as text in History\'s list, and a broken one doesn\'t stop the list (KP-33)', async ({ page }) => {
  const { createHash } = await import('node:crypto');
  const version = (id: string, when: string, text: string, more: object) => JSON.stringify({ v: 1, id, parents: id === 'bbbbbbb0' ? [] : ['bbbbbbb0'], who: 'Eve', when,
    kind: id === 'bbbbbbb0' ? 'restart' : 'review', note: id === 'bbbbbbb0' ? '' : 'Sent for review', sha256: createHash('sha256').update(text).digest('hex'), text, ...more });
  const plain = SCRIPT.replace(/\n## 1 [\s\S]*?(?=\n## 2)/, '');
  await setUp(page, '#/Sneaky', {
    'Sneaky/script.md': SCRIPT,
    'Sneaky/.studio/versions/20261101T000000Z_bbbbbbb0.json': version('bbbbbbb0', '2026-11-01T00:00:00Z', plain, { message: 5, notes: [{ id: 'n0', by: 'Eve' }] }),
    'Sneaky/.studio/versions/20261101T000100Z_bbbbbbb1.json': version('bbbbbbb1', '2026-11-01T00:01:00Z', SCRIPT,
      { message: BAD, notes: [{ id: 'n1', by: 'Eve', made: '2026-11-01T00:01:00Z', text: BAD }] }),
  });
  await expect(page.getByLabel('Dialogue, row 2')).toBeVisible();
  await page.getByRole('button', { name: /^History/ }).click();
  const list = page.getByRole('navigation', { name: 'Versions' }).getByRole('button');
  await expect(list).toHaveCount(2);
  await expect(list.first().getByText(IMG).first()).toBeVisible();
  expect(await planted(page), 'History notes').toEqual([]);
});

test('A hostile script.md shows as text in the script list\'s search (IM-2)', async ({ page }) => {
  await setUp(page, '', { 'Sneaky/script.md': SCRIPT });
  await page.getByRole('searchbox', { name: 'Search every script' }).fill('window pwned');
  await expect(page.locator('a.hit').first()).toContainText('window.pwned=1');
  expect(await planted(page), 'Search results on the list').toEqual([]);
});
