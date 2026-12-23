import { expect, test, type Page } from './base';
import { listFiles, readFile, writeFile } from './folder';
import { readFileSync } from 'node:fs';
import { strToU8, zipSync } from 'fflate';

// HTML plugins (PL-1a, lib/plugins.md): someone else's app, unchanged, in its own folder of plugins/ beside the
// scripts with a plugin.json; added by agreeing once in this browser, run in the locked box as a tab or a window.

// An app written for some other place: it uses localStorage at its first line, waits for the page's load, and
// tries to reach the page it sits in.
const APP = `<!doctype html><html><head><title>Word counter</title></head><body>
<textarea id="t" aria-label="Text"></textarea><output id="n"></output><p id="parent"></p><p id="store"></p><p id="loaded"></p>
<script>
  localStorage.setItem('seen', 'yes');
  localStorage.theme = 'dark';
  document.getElementById('store').textContent = 'kept ' + localStorage.seen + ' ' + localStorage.getItem('theme') + ' ' + localStorage.length + ' ' + Object.keys(localStorage) + ' ' + (localStorage.getItem('none') === null);
  const t = document.getElementById('t');
  t.addEventListener('input', () => (document.getElementById('n').textContent = t.value.trim().split(/\\s+/).filter(Boolean).length + ' words'));
  try { document.getElementById('parent').textContent = parent.document.title; } catch { document.getElementById('parent').textContent = 'parent locked'; }
  addEventListener('load', () => (document.getElementById('loaded').textContent = 'loaded'));
</script></body></html>`;
const about = (over: Record<string, string> = {}) => JSON.stringify({ name: 'Word counter', licence: 'MIT', source: 'https://example.org/word-counter', show: 'tab', app: 'counter.html', ...over });
const COUNTER = { 'plugins/word-counter/counter.html': APP, 'plugins/word-counter/plugin.json': about() };

async function openPlugins(page: Page) {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Plugins', exact: true }).click();
  return page.getByRole('dialog', { name: /Plugins|Add|New plugin/ });
}

test('a plugin from the folder is added by agreeing once, runs locked in the side panel, and can be removed', async ({ page, studio }) => {
  await studio.openExample(COUNTER);
  await expect(page.getByRole('complementary', { name: 'Plugins' })).toHaveCount(0);
  const win = await openPlugins(page);
  await expect(win.getByText('MIT · opens as a tab')).toBeVisible();
  await win.getByRole('button', { name: 'Add Word counter' }).click();
  // Its licence and where it comes from show before anything runs.
  await expect(win.getByRole('heading', { name: 'Add “Word counter”?' })).toBeVisible();
  await expect(win.getByText('Licence: MIT')).toBeVisible();
  await expect(win.getByRole('link', { name: 'https://example.org/word-counter' })).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(page.locator('iframe')).toHaveCount(0);
  await win.getByRole('button', { name: 'Allow' }).click();

  const panel = page.getByRole('complementary', { name: 'Plugins' });
  await expect(panel.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts');
  const app = page.frameLocator('iframe[title="Word counter"]');
  await app.getByLabel('Text').fill('every leaf is a factory');
  await expect(app.locator('#n')).toHaveText('5 words');
  await expect(app.locator('#parent')).toHaveText('parent locked');
  await expect(app.locator('#store')).toHaveText('kept yes dark 2 seen,theme true'); // a stand-in: the box has no storage of its own
  await expect(app.locator('#loaded')).toHaveText('loaded');
  expect(await page.evaluate(() => localStorage.getItem('seen'))).toBeNull(); // nothing of it reached the site's own

  // Agreed once: after a reload it is there without asking, and nothing in plugins/ changed.
  await page.reload();
  await page.getByRole('button', { name: 'Choose folder' }).or(page.getByLabel('Dialogue, row 1')).first().waitFor();
  await expect(page.frameLocator('iframe[title="Word counter"]').locator('#loaded')).toHaveText('loaded');

  await panel.getByRole('button', { name: 'Remove' }).click();
  await expect(page.getByRole('complementary', { name: 'Plugins' })).toHaveCount(0);
  await expect(page.locator('iframe')).toHaveCount(0);
  expect((await listFiles(page, 'plugins/word-counter')).sort()).toEqual(['counter.html', 'plugin.json']); // the folder stays for the others
  await expect((await openPlugins(page)).getByRole('button', { name: 'Add Word counter' })).toBeVisible();
});

test('a plugin whose files changed since it was agreed to is not run until agreed to again', async ({ page, studio }) => {
  await studio.openExample(COUNTER);
  const win = await openPlugins(page);
  await win.getByRole('button', { name: 'Add Word counter' }).click();
  await win.getByRole('button', { name: 'Allow' }).click();
  await expect(page.frameLocator('iframe[title="Word counter"]').locator('#loaded')).toHaveText('loaded');

  await writeFile(page, 'plugins/word-counter/counter.html', APP.replace("= 'loaded'", "= 'changed app'"));
  await page.reload();
  await page.getByRole('button', { name: 'Choose folder' }).or(page.getByLabel('Dialogue, row 1')).first().waitFor();
  const panel = page.getByRole('complementary', { name: 'Plugins' });
  await expect(panel.getByText('changed since you agreed')).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
  await panel.getByRole('button', { name: 'Look at it again' }).click();
  const again = page.getByRole('dialog');
  await again.getByRole('button', { name: 'Add Word counter' }).click();
  await again.getByRole('button', { name: 'Allow' }).click();
  const app = page.frameLocator('iframe[title="Word counter"]');
  await expect(app.locator('#loaded')).toHaveText('changed app');
  // An app that reloads itself ("Start over") is handed the same agreed app again, not left blank.
  await app.getByLabel('Text').fill('typed before the reload');
  await app.getByLabel('Text').evaluate(() => location.reload());
  await expect(app.getByLabel('Text')).toHaveValue('');
  await expect(app.locator('#loaded')).toHaveText('changed app');
});

test('a plugin that says "window" opens in a window over the page', async ({ page, studio }) => {
  await studio.openExample({ 'plugins/photo/index.html': APP, 'plugins/photo/plugin.json': JSON.stringify({ name: 'Photo editor', license: 'Apache-2.0', show: 'window' }) });
  const win = await openPlugins(page);
  await expect(win.getByText('Apache-2.0 · opens as a window')).toBeVisible();
  await win.getByRole('button', { name: 'Add Photo editor' }).click();
  await win.getByRole('button', { name: 'Allow' }).click();
  const box = page.getByRole('dialog', { name: 'Photo editor' });
  await expect(box.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts');
  await expect(page.frameLocator('iframe[title="Photo editor"]').locator('#parent')).toHaveText('parent locked');
  await expect.poll(async () => (await box.locator('iframe').boundingBox())?.height ?? 0).toBeGreaterThan(300);
  await expect(page.getByRole('complementary', { name: 'Plugins' })).toHaveCount(0);
  // Full screen (DR-1): the site's button takes the whole window full screen, title bar and all; the box never may.
  const isFull = () => page.evaluate(() => !!document.fullscreenElement?.matches('[data-plugin-window]'));
  await box.getByRole('button', { name: 'Full screen' }).click();
  await expect.poll(isFull).toBe(true);
  const screen = page.viewportSize()!;
  await expect.poll(async () => (await box.locator('iframe').boundingBox())?.height ?? 0).toBeGreaterThan(screen.height - 140);
  await expect(box.locator('iframe')).not.toHaveAttribute('allow', /fullscreen/);
  await box.getByRole('button', { name: 'Leave full screen' }).click();
  await expect.poll(isFull).toBe(false);
  await box.getByRole('button', { name: 'Full screen' }).click();
  await expect.poll(isFull).toBe(true);
  // Esc in full screen never closes the window (a drawing not saved would go with it): it only leaves full screen.
  await page.keyboard.press('Escape');
  await expect(box).toBeVisible();
  // Closing it leaves full screen too.
  await box.getByRole('button', { name: 'Close' }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await expect(page.locator('iframe')).toHaveCount(0);
  // Open, from the list, brings it back without asking.
  await (await openPlugins(page)).getByRole('button', { name: 'Open Photo editor' }).click();
  await expect(page.getByRole('dialog', { name: 'Photo editor' }).locator('iframe')).toBeVisible();
});

test('an .html file is put in plugins/ with its manifest, then asked about like any other', async ({ page, studio }) => {
  await studio.openExample();
  const win = await openPlugins(page);
  await expect(win.getByText('No plugins in this folder yet.')).toBeVisible();
  await win.getByLabel("A plugin's .zip or .html file").setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
  await expect(win.getByRole('alert')).toHaveText('A plugin is an .html file.');
  await win.getByLabel("A plugin's .zip or .html file").setInputFiles({ name: 'counter v2.html', mimeType: 'text/html', buffer: Buffer.from(APP) });
  await expect(win.getByLabel('Name')).toHaveValue('Word counter'); // the app's own title
  await win.getByRole('button', { name: 'Put it in plugins/' }).click();
  await expect(win.getByRole('alert')).toContainText('say its licence');
  await win.getByLabel(/^Licence/).fill('MIT');
  await win.getByLabel(/^Where it comes from/).fill('https://github.com:someone/x'); // what the reader would refuse, the form refuses first
  await win.getByRole('button', { name: 'Put it in plugins/' }).click();
  await expect(win.getByRole('alert')).toContainText('web address');
  await win.getByLabel(/^Where it comes from/).fill('javascript:alert(1)');
  await win.getByRole('button', { name: 'Put it in plugins/' }).click();
  await expect(win.getByRole('alert')).toContainText('web address');
  await win.getByLabel(/^Where it comes from/).fill('https://example.org/counter');
  await win.getByRole('radio', { name: 'A window over the page' }).check();
  await win.getByRole('button', { name: 'Put it in plugins/' }).click();

  await expect(win.getByRole('heading', { name: 'Add “Word counter”?' })).toBeVisible();
  expect(await readFile(page, 'plugins/Word counter/counter v2.html')).toBe(APP); // the app as it came
  expect(JSON.parse(await readFile(page, 'plugins/Word counter/plugin.json'))).toEqual({ name: 'Word counter', licence: 'MIT', source: 'https://example.org/counter', show: 'window', app: 'counter v2.html' });
  await win.getByRole('button', { name: 'Allow' }).click();
  await expect(page.frameLocator('iframe[title="Word counter"]').locator('#loaded')).toHaveText('loaded');
});

test('a folder that is no plugin says why, and a manifest’s words are only ever text', async ({ page, studio }) => {
  await studio.openExample({
    'plugins/a-broken/plugin.json': '{ "name": "Broken"',
    'plugins/b-empty/readme.txt': 'no manifest',
    'plugins/c-away/plugin.json': about({ name: 'Away', app: '../../Episode 03/script.md' }),
    'plugins/d-gone/plugin.json': about({ name: 'Gone', app: 'missing.html' }),
    'plugins/e-mark/app.html': APP,
    'plugins/e-mark/plugin.json': about({ name: '<img src=x onerror="document.title=\'pwned\'">Bold', licence: '<b>MIT</b>', source: 'javascript:alert(1)', app: 'app.html' }),
    'plugins/f-mark/app.html': APP,
    'plugins/f-mark/plugin.json': about({ name: '<img src=x onerror="document.title=\'pwned\'">Bold', licence: '<b>MIT</b>', app: 'app.html' }),
  });
  const win = await openPlugins(page);
  await expect(win.getByText("plugin.json can't be read (it isn't JSON).")).toBeVisible();
  await expect(win.getByText('This folder has no plugin.json.')).toBeVisible();
  await expect(win.getByText('"app" must be an .html file in the plugin\'s own folder.')).toBeVisible();
  await expect(win.getByText('"source" must be a web address')).toBeVisible(); // e-mark: a script link is refused whole
  await expect(win.getByRole('button', { name: /^Add/ })).toHaveCount(2); // Gone and f-mark
  await win.getByRole('button', { name: 'Add Gone' }).click();
  await expect(win.getByRole('alert')).toHaveText("Can't find missing.html in plugins/d-gone.");
  await win.getByRole('button', { name: /^Add <img/ }).click();
  await expect(win.getByRole('heading')).toContainText('<img src=x');
  await expect(win.getByText('<b>MIT</b>')).toBeVisible();
  await expect(win.locator('img')).toHaveCount(0);
  await win.getByRole('button', { name: 'Allow' }).click();
  await expect(page.getByRole('complementary', { name: 'Plugins' }).getByText('<img src=x')).toBeVisible();
  expect(await page.title()).not.toBe('pwned');
});

// PL-1b: a row's file goes into the app as if dropped (or picked, when the app has a file box), and the app's own
// Download is caught as "Save as a new file" on that row. No adapter: the app knows nothing of the site.
const EXAMPLE = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
// Someone else's tool: takes a dropped text file, upper-cases it, and downloads the result the way `how` says.
const tool = (how: string, input = false) => `<!doctype html><html><head><title>Shouter</title></head><body style="margin:0">
<div id="zone" style="height:100vh">${input ? '<input type="file" id="pick">' : 'Drop a file'}<button id="save">Download</button><p id="got"></p></div>
<script>
  let name = '', text = '';
  const take = async (file) => { name = file.name; text = (await file.text()).toUpperCase(); document.getElementById('got').textContent = name + ': ' + text; };
  ${input ? "document.getElementById('pick').addEventListener('change', (e) => take(e.target.files[0]));" : `
  const zone = document.getElementById('zone');
  zone.addEventListener('dragover', (e) => e.preventDefault());
  zone.addEventListener('drop', (e) => { e.preventDefault(); take(e.dataTransfer.files[0]); });`}
  document.getElementById('save').addEventListener('click', () => {
    const a = document.createElement('a');
    a.download = '../loud ' + name;
    ${how}
  });
</script></body></html>`;
const BLOB_CLICK = "a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.click(); URL.revokeObjectURL(a.href);";
const DATA_EVENT = "a.href = 'data:text/plain;base64,' + btoa(text); a.dispatchEvent(new MouseEvent('click'));"; // as FileSaver.js does
const IN_PAGE = "a.href = 'data:text/plain,' + encodeURIComponent(text); a.textContent = 'here'; document.body.append(a); a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));";
const NOTES = { 'Episode 03/script.md': EXAMPLE.replace('assets/leaf-closeup.jpg', 'assets/notes.txt'), 'Episode 03/assets/notes.txt': 'every leaf' };

async function addAndOpenIn(page: Page, plugin: string) {
  const win = await openPlugins(page);
  await win.getByRole('button', { name: `Add ${plugin}` }).click();
  await expect(win.getByText('a plugin made to do harm could send out a file you hand it')).toBeVisible(); // said before it is agreed to
  await win.getByRole('button', { name: 'Allow' }).click();
  await expect(page.locator('iframe')).toBeVisible();
  if (await page.getByRole('dialog').count()) await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click(); // a window plugin opened over the row
  await page.getByRole('group', { name: 'Images and files, row 1' }).locator('.chip, .shot').first().click({ button: 'right' });
  await page.getByRole('menu', { name: 'Actions' }).getByRole('menuitem', { name: `Open in ${plugin}` }).click();
}

for (const [way, how, input] of [['a blob link clicked', BLOB_CLICK, false], ['a data link sent a click, as FileSaver.js does', DATA_EVENT, true], ['a link in the page', IN_PAGE, false]] as const) {
  test(`a row's file goes into a plugin and its download comes back as a new file on the row: ${way}`, async ({ page, studio }) => {
    await studio.open({ ...NOTES, 'plugins/shouter/index.html': tool(how, input), 'plugins/shouter/plugin.json': JSON.stringify({ name: 'Shouter', licence: 'MIT', show: 'window' }) });
    await addAndOpenIn(page, 'Shouter');
    const box = page.getByRole('dialog', { name: 'Shouter' });
    await expect(box.getByText('Working on notes.txt, from row 1')).toBeVisible();
    const app = page.frameLocator('iframe[title="Shouter"]');
    await expect(app.locator('#got')).toHaveText('notes.txt: EVERY LEAF');
    await expect(box.getByRole('status')).toHaveCount(0);
    await app.locator('#got').evaluate((el) => (el.textContent = ''));
    await box.getByRole('button', { name: 'Hand it over again' }).click();
    await expect(app.locator('#got')).toHaveText('notes.txt: EVERY LEAF');
    const downloads: unknown[] = [];
    page.on('download', (d) => downloads.push(d));
    await app.getByRole('button', { name: 'Download' }).click();
    await expect(box.getByRole('status')).toContainText('It made loud notes.txt.'); // its name can't carry a path
    expect(await listFiles(page, 'Episode 03/assets')).toEqual(['notes.txt']); // nothing is saved until asked
    await box.getByRole('button', { name: 'Save as a new file on row 1' }).click();
    await expect(box.getByRole('status')).toContainText('Saved as a new file, loud notes.txt, on row 1.');
    expect(await readFile(page, 'Episode 03/assets/loud notes.txt')).toBe('EVERY LEAF');
    expect(await readFile(page, 'Episode 03/assets/notes.txt')).toBe('every leaf'); // the file handed in is as it was
    await box.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('group', { name: 'Images and files, row 1' })).toContainText('loud notes.txt');
    await expect.poll(async () => readFile(page, 'Episode 03/script.md')).toContain('- assets/loud notes.txt');
    expect(downloads).toEqual([]); // the browser itself downloaded nothing
  });
}

test('a second download of the same name never writes over the first, and a plugin can’t make the site save by itself', async ({ page, studio }) => {
  await studio.open({ ...NOTES, 'Episode 03/assets/loud notes.txt': 'already here', 'plugins/shouter/index.html': tool(BLOB_CLICK), 'plugins/shouter/plugin.json': JSON.stringify({ name: 'Shouter', licence: 'MIT', show: 'tab' }) });
  await addAndOpenIn(page, 'Shouter');
  const panel = page.getByRole('complementary', { name: 'Plugins' });
  const app = page.frameLocator('iframe[title="Shouter"]');
  await expect(app.locator('#got')).toHaveText('notes.txt: EVERY LEAF');
  await app.getByRole('button', { name: 'Download' }).click();
  await panel.getByRole('button', { name: 'Save as a new file on row 1' }).click();
  await expect(panel.getByRole('status')).toContainText('Saved as a new file, loud notes 2.txt, on row 1.'); // the name it really got
  expect(await readFile(page, 'Episode 03/assets/loud notes.txt')).toBe('already here');
  expect(await readFile(page, 'Episode 03/assets/loud notes 2.txt')).toBe('EVERY LEAF');
  // A plugin can't make the site save by itself, whatever it posts: only the newest offer shows, and waits.
  await app.locator('body').evaluate(() => {
    for (let i = 0; i < 5; i++) parent.postMessage({ download: { name: `spam ${i}.txt`, blob: new Blob(['x']) } }, '*');
    parent.postMessage({ download: { name: 'C:\\\\Users\\\\..\\\\\u202egpj.exe', blob: new Blob(['x']) } }, '*');
    parent.postMessage({ download: { name: 7, blob: 'not a blob' } }, '*');
    parent.postMessage({ save: true, keeper: true, html: '<p>mine</p>' }, '*');
  });
  await expect(panel.getByRole('status')).toContainText('It made gpj.exe.'); // no path, no mark that turns its name round
  await expect(panel.getByRole('status')).toHaveCount(1);
  await expect(panel.getByRole('button', { name: /^Save as a new file/ })).toBeEnabled(); // only after a moment: an offer can't arrive under a click
  expect((await listFiles(page, 'Episode 03/assets')).sort()).toEqual(['loud notes 2.txt', 'loud notes.txt', 'notes.txt']);
  await panel.getByRole('button', { name: 'Discard' }).click();
  await expect(panel.getByRole('status')).toHaveCount(0);
});

test('a file made by a plugin that was handed none is kept in the script’s folder, on no row', async ({ page, studio }) => {
  await studio.open({ ...NOTES, 'plugins/shouter/index.html': tool("a.download = 'made.txt'; a.href = URL.createObjectURL(new Blob(['made here'])); a.click();"), 'plugins/shouter/plugin.json': JSON.stringify({ name: 'Shouter', licence: 'MIT', show: 'window' }) });
  const win = await openPlugins(page);
  await win.getByRole('button', { name: 'Add Shouter' }).click();
  await win.getByRole('button', { name: 'Allow' }).click();
  const box = page.getByRole('dialog', { name: 'Shouter' });
  await page.frameLocator('iframe[title="Shouter"]').getByRole('button', { name: 'Download' }).click();
  await expect(box.getByRole('status')).toContainText('It made made.txt.');
  await box.getByRole('button', { name: 'Save as a new file', exact: true }).click();
  await expect(box.getByRole('status')).toContainText('Saved as a new file, made.txt.');
  await expect(page.getByText("Saved as assets/made.txt in the script's folder.")).toBeVisible();
  expect(await readFile(page, 'Episode 03/assets/made.txt')).toBe('made here');
  expect(await readFile(page, 'Episode 03/script.md')).not.toContain('made.txt');
});

test('a published script takes no file from a plugin, and the same bytes still make a new file', async ({ page, studio }) => {
  const made = "a.download = 'notes.txt'; a.href = URL.createObjectURL(new Blob(['every leaf'])); a.click();"; // byte for byte the file already there
  const plugin = { 'plugins/shouter/index.html': tool(made), 'plugins/shouter/plugin.json': JSON.stringify({ name: 'Shouter', licence: 'MIT', show: 'window' }) };
  await studio.open({ ...NOTES, ...plugin });
  const win = await openPlugins(page);
  await win.getByRole('button', { name: 'Add Shouter' }).click();
  await win.getByRole('button', { name: 'Allow' }).click();
  const box = page.getByRole('dialog', { name: 'Shouter' });
  await page.frameLocator('iframe[title="Shouter"]').getByRole('button', { name: 'Download' }).click();
  await box.getByRole('button', { name: 'Save as a new file', exact: true }).click();
  await expect(box.getByRole('status')).toContainText('Saved as a new file, notes 2.txt.');
  expect(await readFile(page, 'Episode 03/assets/notes 2.txt')).toBe('every leaf');

  await writeFile(page, 'Episode 03/script.md', NOTES['Episode 03/script.md'].replace(/^status:.*$/m, 'status: published'));
  await page.reload();
  await page.getByRole('button', { name: 'Choose folder' }).or(page.getByText('Every leaf you have ever seen').first()).first().waitFor();
  await (await openPlugins(page)).getByRole('button', { name: 'Open Shouter' }).click();
  await page.frameLocator('iframe[title="Shouter"]').getByRole('button', { name: 'Download' }).click();
  // In full screen the page's notice would be hidden: a Save that isn't kept leaves full screen to show why.
  await box.getByRole('button', { name: 'Full screen' }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await box.getByRole('button', { name: 'Save as a new file', exact: true }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await expect(page.getByText('Published, so the script is locked. Unpublish to change it.').first()).toBeVisible();
  await expect(box.getByText('It made notes.txt.')).toBeVisible(); // still only an offer
  await expect(box.getByText('Saved as a new file')).toHaveCount(0);
  expect((await listFiles(page, 'Episode 03/assets')).sort()).toEqual(['notes 2.txt', 'notes.txt']);
});

// PL-1c: an adapter (a small script beside the app, named in plugin.json) and Penpal messages. A plugin that asked,
// and was agreed to, reads the open script's words and suggests changes; each is a suggestion in Comments, in the
// plugin's name, that a person accepts or rejects. Nothing a plugin sends is taken as it comes.
const SCRIPT = { 'Episode 03/script.md': EXAMPLE.replace('running a tiny factory', 'running a **tiny** factory') };
// Someone else's app, as published: it knows nothing of the site. It finds long words in what is typed into it.
const CHECKER = `<!doctype html><html><head><title>Plain words</title></head><body>
<textarea id="text" aria-label="Text"></textarea><button id="check">Check</button><ul id="found"></ul>
<script>
  const swaps = { simple: 'plain', ingredients: 'things' };
  document.getElementById('check').addEventListener('click', () => {
    const found = document.getElementById('found');
    found.textContent = '';
    for (const word of Object.keys(swaps)) if (document.getElementById('text').value.includes(word)) {
      const li = document.createElement('li');
      li.dataset.word = word; li.dataset.swap = swaps[word]; li.textContent = word + ' > ' + swaps[word];
      found.append(li);
    }
  });
</script></body></html>`;
// Ours, beside it: puts the script's words in the app's box, and sends what the app finds as suggestions.
const ADAPTER = `(async () => {
  const said = document.body.appendChild(document.createElement('p'));
  said.id = 'said';
  const { rows } = await studio.words();
  document.getElementById('text').value = rows.map((r) => r.dialogue).join('\\n');
  said.textContent = rows.length + ' rows read: ' + Object.keys(rows[0]).sort();
  document.getElementById('check').addEventListener('click', async () => {
    for (const li of document.querySelectorAll('#found li')) for (const row of rows) if (row.dialogue.includes(li.dataset.word)) {
      await studio.suggest({ row: row.id, field: 'dialogue', quote: li.dataset.word, replace: li.dataset.swap, why: 'A plainer word' });
      said.textContent = 'suggested ' + li.dataset.word;
    }
  });
})();`;
const PLAIN = { name: 'Plain words', licence: 'MIT', source: 'https://example.org/plain', show: 'tab', app: 'checker.html' };
const checker = (about: object) => ({ ...SCRIPT, 'plugins/plain-words/checker.html': CHECKER, 'plugins/plain-words/adapter.js': ADAPTER, 'plugins/plain-words/plugin.json': JSON.stringify({ ...PLAIN, ...about }) });

test('an adapter reads the script’s words into someone else’s app and sends its finds as suggestions to accept', async ({ page, studio }) => {
  await studio.open(checker({ adapter: 'adapter.js', asks: ['words', 'suggest'] }));
  const win = await openPlugins(page);
  await win.getByRole('button', { name: 'Add Plain words' }).click();
  // What it asks for is said before it is agreed to, with what that could cost.
  await expect(win.getByText('Read the words of the script you have open (dialogue and on screen)')).toBeVisible();
  await expect(win.getByText('Suggest changes to them, which you accept or reject in Comments')).toBeVisible();
  await expect(win.getByText('It comes with an adapter (adapter.js)')).toBeVisible();
  await expect(win.getByText('could send out a file you hand it or the words it reads')).toBeVisible();
  await win.getByRole('button', { name: 'Allow' }).click();

  const app = page.frameLocator('iframe[title="Plain words"]');
  // Each row's id, number and words: nothing else of the script.
  await expect(app.locator('#said')).toHaveText(/^\d+ rows read: dialogue,id,n,onScreen$/);
  await expect(app.getByLabel('Text')).toHaveValue(/It needs three simple ingredients/);
  await app.getByRole('button', { name: 'Check' }).click();
  await expect(app.locator('#said')).toHaveText('suggested ingredients');
  const box = page.getByRole('complementary', { name: 'Plugins' });
  await expect(box.getByText('It sent 2 suggestions to Comments, where each is accepted or rejected.')).toBeVisible();
  // Nothing of the script changed: they wait in Comments, in the plugin's name.
  expect(await readFile(page, 'Episode 03/script.md')).toBe(SCRIPT['Episode 03/script.md']);
  const notes = await listFiles(page, 'Episode 03/.studio/comments');
  expect(notes).toHaveLength(2);
  expect(JSON.parse(await readFile(page, `Episode 03/.studio/comments/${notes[0]}`))).toMatchObject({ kind: 'suggestion', who: 'Plain words (plugin)', row: 'p8x2m', field: 'dialogue', text: 'A plainer word' });

  await box.getByRole('button', { name: 'Comments · 2' }).click();
  const suggestion = page.getByRole('complementary', { name: 'Comments' }).getByRole('article', { name: 'Suggestion by Plain words (plugin)' }).filter({ hasText: 'things' });
  await suggestion.getByRole('button', { name: 'Accept' }).click();
  await expect(suggestion).toContainText('Accepted. The script is updated.');
  await expect(page.getByLabel('Dialogue, row 2')).toHaveValue(/three simple things/);
});

// A plugin written for the site: it calls `studio` itself, with whatever the test asks it to send.
const DIRECT = `<!doctype html><html><head><title>Direct</title></head><body><p id="out"></p><button id="again">Again</button>
<script>
  const out = document.getElementById('out');
  const tell = (said) => (out.textContent = said);
  const tried = (call) => call.then((v) => 'ok ' + JSON.stringify(v), (e) => 'no: ' + e.message);
  const ok = { row: 'p8x2m', quote: 'simple', replace: 'plain' };
  const run = async (what) => {
    if (what === 'words') tell(await tried(studio.words()));
    else if (what === 'many') { const all = await Promise.all(Array.from({ length: 32 }, (_, i) => tried(studio.suggest({ ...ok, replace: 'plain ' + i })))); tell(all.filter((a) => a.startsWith('ok')).length + ' ok, then ' + all.at(-1)); }
    else tell(await tried(studio.suggest(JSON.parse(what))));
  };
  const box = document.body.appendChild(document.createElement('input'));
  box.setAttribute('aria-label', 'Send');
  box.addEventListener('change', () => run(box.value));
  document.getElementById('again').addEventListener('click', () => location.reload());
  tell('ready ' + typeof studio);
</script></body></html>`;
const direct = (asks?: string[]) => ({ ...SCRIPT, 'plugins/direct/index.html': DIRECT, 'plugins/direct/plugin.json': JSON.stringify({ name: 'Direct', licence: 'MIT', show: 'tab', ...(asks ? { asks } : {}) }) });
async function addDirect(page: Page) {
  const win = await openPlugins(page);
  await win.getByRole('button', { name: 'Add Direct' }).click();
  await win.getByRole('button', { name: 'Allow' }).click();
  const app = page.frameLocator('iframe[title="Direct"]');
  await expect(app.locator('#out')).toHaveText('ready object');
  const send = async (what: string | object) => {
    await app.getByLabel('Send').fill(typeof what === 'string' ? what : JSON.stringify(what));
    await app.getByLabel('Send').press('Enter');
  };
  return { win, app, send, out: app.locator('#out') };
}

test('a plugin that asked for nothing is answered nothing, and says so before it is agreed to', async ({ page, studio }) => {
  await studio.open(direct());
  const win = await openPlugins(page);
  await win.getByRole('button', { name: 'Add Direct' }).click();
  await expect(win.getByText('It asks to:')).toHaveCount(0);
  await win.getByRole('button', { name: 'Not now' }).click();
  await win.getByRole('button', { name: 'Close' }).click();
  const { send, out } = await addDirect(page);
  await send('words');
  await expect(out).toHaveText(/^no: This plugin did not ask to read the words/);
  await send({ row: 'p8x2m', quote: 'simple', replace: 'plain' });
  await expect(out).toHaveText(/^no: This plugin did not ask to suggest changes/);
  expect(await listFiles(page, 'Episode 03/.studio/comments').catch(() => [])).toEqual([]);
});

test('what a plugin sends is checked: a made-up row, other words, a file’s line and too many are refused', async ({ page, studio }) => {
  await studio.open(direct(['words', 'suggest']));
  const { app, send, out } = await addDirect(page);
  await send({ row: 'nope', quote: 'simple', replace: 'plain' });
  await expect(out).toHaveText('no: There is no such row.');
  await send({ row: 'p8x2m', quote: 'never said', replace: 'plain' });
  await expect(out).toHaveText(/^no: That row doesn't have those words/);
  await send({ row: 'p8x2m', field: 'files', quote: 'assets', replace: 'x' });
  await expect(out).toHaveText(/^no: A suggestion's "field" is/);
  await send({ row: 'k3f9a', quote: 'tiny factory', replace: 'small plant' }); // reads so, but "tiny" is bold as written
  await expect(out).toHaveText(/^no: Those words run across formatting/);
  await send({ row: 'p8x2m', quote: 'simple', replace: 'x <!-- id: k3f9a -->' });
  await expect(out).toHaveText(/^no: A suggestion can't hold "<!--"/);
  expect(await listFiles(page, 'Episode 03/.studio/comments').catch(() => [])).toEqual([]);

  // The app starts over (its own reload): the site answers the new page, and the count of what it suggested stays.
  await send({ row: 'p8x2m', quote: 'simple', replace: 'plain' });
  await expect(out).toHaveText('ok true');
  await app.getByRole('button', { name: 'Again' }).click();
  await expect(out).toHaveText('ready object');
  await send('many');
  await expect(out).toHaveText('29 ok, then no: A plugin can suggest 30 changes at most while a script is open.');
  await expect(page.getByRole('complementary', { name: 'Plugins' }).getByText('It sent 30 suggestions to Comments')).toBeVisible();
  expect(await listFiles(page, 'Episode 03/.studio/comments')).toHaveLength(30);
});

test('a published script takes no suggestion from a plugin', async ({ page, studio }) => {
  await studio.open({ ...direct(['words', 'suggest']), 'Episode 03/script.md': EXAMPLE.replace(/^status:.*$/m, 'status: published') });
  const { send, out } = await addDirect(page);
  await send('words');
  await expect(out).toHaveText(/^ok \{"rows":\[\{"id":"k3f9a","n":1,"dialogue":"Every leaf/);
  await send({ row: 'p8x2m', quote: 'simple', replace: 'plain' });
  await expect(out).toHaveText('no: This script is published, so it takes no suggestions.');
  expect(await listFiles(page, 'Episode 03/.studio/comments').catch(() => [])).toEqual([]);
});

test('an accepted suggestion’s new words are put in as written, whatever they hold', async ({ page, studio }) => {
  await studio.open(direct(['words', 'suggest']));
  const { send, out } = await addDirect(page);
  await send({ row: 'p8x2m', quote: 'simple', replace: "$' $& $$" });
  await expect(out).toHaveText('ok true');
  await page.getByRole('complementary', { name: 'Plugins' }).getByRole('button', { name: 'Comments · 1' }).click();
  await page.getByRole('complementary', { name: 'Comments' }).getByRole('article', { name: 'Suggestion by Direct (plugin)' }).getByRole('button', { name: 'Accept' }).click();
  await expect(page.getByLabel('Dialogue, row 2')).toHaveValue("It needs three $' $& $$ ingredients: sunlight, water, and carbon dioxide.");
});

test('an adapter that is missing or too big is said, and the plugin is not offered to agree to', async ({ page, studio }) => {
  const about = (name: string, adapter: string) => JSON.stringify({ name, licence: 'MIT', show: 'tab', adapter });
  await studio.open({ ...SCRIPT, 'plugins/gone/index.html': DIRECT, 'plugins/gone/plugin.json': about('Gone', 'adapter.js'),
    'plugins/big/index.html': DIRECT, 'plugins/big/plugin.json': about('Big', 'big.js'), 'plugins/big/big.js': '/'.repeat(1024 * 1024 + 1) });
  const win = await openPlugins(page);
  await win.getByRole('button', { name: 'Add Gone' }).click();
  await expect(win.getByText("Can't find adapter.js in plugins/gone.")).toBeVisible();
  await win.getByRole('button', { name: 'Add Big' }).click();
  await expect(win.getByText('big.js is over 1 MB, too big for an adapter.')).toBeVisible();
  await expect(win.getByRole('button', { name: 'Allow' })).toHaveCount(0);
});

// PL-3 (lib/pluginzip.md): a plugin from one zip. Kiva's picks: a zip that names itself and its licence goes straight
// to the "Add?" page (nothing written until Allow), and the licence's own words can be read there.
const MIT = 'MIT License\n\nCopyright (c) 2025 Someone\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software';
const zipOf = (name: string, files: Record<string, string>) => ({
  name, mimeType: 'application/zip', buffer: Buffer.from(zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])))),
});

test('a zip with its app and LICENSE goes straight to Allow, is written only then, every file kept', async ({ page, studio }) => {
  await studio.openExample();
  const win = await openPlugins(page);
  await win.getByLabel("A plugin's .zip or .html file").setInputFiles(zipOf('counter.zip', { 'counter.html': APP, 'LICENSE.txt': MIT, 'data/words.json': '[]', '.DS_Store': 'x' }));
  await expect(win.getByRole('heading', { name: 'Add “Word counter”?' })).toBeVisible();
  await expect(win.getByText('Licence: MIT')).toBeVisible();
  await expect(win.getByText(/From counter\.zip: 3 files go in plugins\/ when you allow it, and it runs counter\.html/)).toBeVisible();
  await win.getByText('Read the licence').click();
  await expect(win.getByText(/Permission is hereby granted/)).toBeVisible();
  expect(await listFiles(page, 'plugins')).toEqual([]); // nothing written before Allow
  await win.getByRole('button', { name: 'Allow' }).click();

  await expect(page.frameLocator('iframe[title="Word counter"]').locator('#loaded')).toHaveText('loaded');
  expect(await listFiles(page, 'plugins/Word counter')).toEqual(['LICENSE.txt', 'counter.html', 'data', 'plugin.json']);
  expect(await readFile(page, 'plugins/Word counter/data/words.json')).toBe('[]');
  expect(JSON.parse(await readFile(page, 'plugins/Word counter/plugin.json'))).toEqual({ name: 'Word counter', licence: 'MIT', source: '', show: 'tab', app: 'counter.html' });
  // Its licence reads the same from the folder.
  await page.getByRole('complementary', { name: 'Plugins' }).getByRole('button', { name: 'Remove' }).click();
  const again = await openPlugins(page);
  await again.getByRole('button', { name: 'Add Word counter' }).click();
  await again.getByText('Read the licence').click();
  await expect(again.getByText(/Permission is hereby granted/)).toBeVisible();
});

test('a GitHub zip with two apps and no licence gets the form, filled in where it could be', async ({ page, studio }) => {
  await studio.openExample();
  const win = await openPlugins(page);
  await win.getByLabel("A plugin's .zip or .html file").setInputFiles(zipOf('counter-main.zip', { 'counter-main/index.html': APP, 'counter-main/demo.html': '<p>demo</p>' }));
  await expect(win.getByRole('heading', { name: 'New plugin' })).toBeVisible();
  await expect(win.getByLabel('Name')).toHaveValue('Word counter');
  await expect(win.getByText('not in the zip: type it from where you got it')).toBeVisible();
  await expect(win.getByLabel('The app to run')).toHaveValue('index.html');
  await win.getByLabel(/^Licence/).fill('Apache-2.0');
  await win.getByRole('button', { name: 'Put it in plugins/' }).click();
  await expect(win.getByRole('heading', { name: 'Add “Word counter”?' })).toBeVisible();
  expect(await listFiles(page, 'plugins/Word counter')).toEqual(['demo.html', 'index.html', 'plugin.json']); // its top folder dropped
  await win.getByRole('button', { name: 'Allow' }).click();
  await expect(page.frameLocator('iframe[title="Word counter"]').locator('#loaded')).toHaveText('loaded');
});

test('a zip’s details can be changed before it is written, and Not now writes nothing', async ({ page, studio }) => {
  await studio.openExample();
  const win = await openPlugins(page);
  const picker = win.getByLabel("A plugin's .zip or .html file");
  await picker.setInputFiles(zipOf('counter.zip', { 'plugin.json': about({ app: 'counter.html' }), 'counter.html': APP, 'LICENSE': MIT }));
  await expect(win.getByRole('heading', { name: 'Add “Word counter”?' })).toBeVisible();
  await win.getByRole('button', { name: 'Not now' }).click();
  expect(await listFiles(page, 'plugins')).toEqual([]);

  await picker.setInputFiles(zipOf('counter.zip', { 'plugin.json': about({ app: 'counter.html' }), 'counter.html': APP, 'LICENSE': MIT }));
  await win.getByRole('button', { name: 'Change the details' }).click();
  await expect(win.getByLabel('Name')).toHaveValue('Word counter');
  await win.getByRole('radio', { name: 'A window over the page' }).check();
  await win.getByRole('button', { name: 'Put it in plugins/' }).click();
  await expect(win.getByRole('heading', { name: 'Add “Word counter”?' })).toBeVisible();
  expect(JSON.parse(await readFile(page, 'plugins/Word counter/plugin.json'))).toMatchObject({ show: 'window' });
});

test('a zip that is no plugin, or would write outside its folder, is refused in plain words', async ({ page, studio }) => {
  await studio.openExample();
  const win = await openPlugins(page);
  const picker = win.getByLabel("A plugin's .zip or .html file");
  await picker.setInputFiles(zipOf('notes.zip', { 'README.md': 'x' }));
  await expect(win.getByRole('alert')).toHaveText('notes.zip has no .html file at its top, so there is no app to run.');
  await picker.setInputFiles(zipOf('bad.zip', { 'index.html': APP, '../evil.js': 'x' }));
  await expect(win.getByRole('alert')).toContainText("would land outside the plugin's folder");
  await picker.setInputFiles({ name: 'broken.zip', mimeType: 'application/zip', buffer: Buffer.from('not a zip') });
  await expect(win.getByRole('alert')).toHaveText("broken.zip can't be opened as a zip.");
  expect(await listFiles(page, 'plugins')).toEqual([]);
});
