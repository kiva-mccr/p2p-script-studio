import { mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { chromium, expect, test as base, type ElementHandle, type Page } from '@playwright/test';
import config from '../../playwright.config';
import { FILES_SITE } from '../../src/lib/filesite';
import { setUp } from '../e2e/folder';

// AS-14 (Kiva's go, 2026-12-11): the asset browser re-timed now that videos show a still and skim (AS-15), on a big
// set: the big example's folder (BX_DIR, unzipped big-example.zip's "Water Cycle") plus COPIES more episodes, each
// with every one of its files (about 30 videos, photos and documents, 138 MB a script). Measured at full speed and
// with the processor slowed 4×: Reuse a file from a row (the first time, then again with the copies kept), the script
// list's Files window, and the Assets tab. Each case's numbers print and go to speed-rest/assets-<case>/<rate>x-1.json,
// its sensor readings to …/<rate>x-readings.json. Skipped without BX_DIR. Never on a PR.
const DIR = process.env.BX_DIR;
const COPIES = Number(process.env.COPIES ?? 11);
const EP = 'Episode 07 - How the Water Cycle Works';
const RATES = [1, 4];
type Win = { sensors: { readings(): { name: string; ms: number; at: number; data: Record<string, unknown> }[] } };

// A browser with a profile on disk: a fresh test context is kept to a small share of storage, too little for the set.
// The e2e set-up's settings (playwright.config.ts) are put in before each load, and the files site answers 404.
const test = base.extend<{ page: Page }>({
  page: async ({}, use) => {
    const dir = mkdtempSync(join(tmpdir(), 'as14-'));
    const { baseURL, storageState } = config.use as { baseURL: string; storageState: { origins: { localStorage: { name: string; value: string }[] }[] } };
    const context = await chromium.launchPersistentContext(dir, { baseURL });
    await context.addInitScript((items) => items.forEach((i) => localStorage.setItem(i.name, i.value)), storageState.origins[0].localStorage);
    await context.route(`${FILES_SITE}**`, (r) => r.fulfill({ status: 404, body: '' }));
    await use(context.pages()[0] ?? (await context.newPage()));
    await context.close();
    rmSync(dir, { recursive: true, force: true });
  },
});

// Every file of the big example, as paths inside it.
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [relative(DIR!, path)];
  });
}

// The big example written into the stand-in folder from a route (too big for an init script), then each copy made in
// the browser's own storage: script.md (its title numbered) and every file in assets/.
async function putBig(page: Page) {
  await page.route('**/__bx/**', (r) => r.fulfill({ path: join(DIR!, decodeURIComponent(new URL(r.request().url()).pathname.slice('/__bx/'.length))) }));
  await page.goto('./');
  await page.evaluate(async ({ paths, ep, copies }) => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Video Scripts', { create: true });
    const dirOf = async (parts: string[]) => {
      let dir = root;
      for (const part of parts) dir = await dir.getDirectoryHandle(part, { create: true });
      return dir;
    };
    const put = async (path: string, body: ReadableStream | string) => {
      const parts = path.split('/');
      const w = await (await (await dirOf(parts.slice(0, -1))).getFileHandle(parts.at(-1)!, { create: true })).createWritable();
      if (typeof body === 'string') { await w.write(body); await w.close(); } else await body.pipeTo(w);
    };
    for (const path of paths) await put(path, (await fetch(`/__bx/${path.split('/').map(encodeURIComponent).join('/')}`)).body!);
    const from = await dirOf([ep]), assets = await from.getDirectoryHandle('assets');
    const text = await (await (await from.getFileHandle('script.md')).getFile()).text();
    for (let n = 1; n <= copies; n++) {
      const name = `Episode ${String(7 + n).padStart(2, '0')} - Copy ${n}`;
      await put(`${name}/script.md`, text.replace(/^title: .*$/m, `title: Copy ${n} of the Water Cycle`));
      for await (const [file, handle] of assets as unknown as AsyncIterable<[string, FileSystemFileHandle]>) {
        await put(`${name}/assets/${file}`, (await handle.getFile()).stream());
      }
    }
  }, { paths: walk(DIR!), ep: EP, copies: COPIES });
  await page.goto('about:blank'); // setUp's goto would otherwise be only a change of hash, with no load
}

const now = (page: Page) => page.evaluate(() => performance.now());
const readingsFrom = (page: Page, from: number) => page.evaluate((from) => (window as unknown as Win).sensors.readings()
  .filter((r) => r.at >= from).map((r) => ({ name: r.name, ms: Math.round(r.ms), at: Math.round(r.at), data: r.data })), from);

// What a stretch cost: its freezes (frames over 50 ms), the files opened and their size (opened, not all read:
// a kept copy needs only the file's size and date), previews made.
async function cost(page: Page, from: number) {
  const r = await readingsFrom(page, from);
  const freezes = r.filter((x) => x.name === 'freeze');
  const reads = r.filter((x) => x.name === 'readFile');
  return {
    freezes: freezes.length,
    freezeMs: freezes.reduce((n, x) => n + x.ms, 0),
    longestFreeze: Math.max(0, ...freezes.map((x) => x.ms)),
    filesRead: reads.length,
    mbOpened: Math.round(reads.reduce((n, x) => n + Number(x.data.bytes ?? 0), 0) / 1e5) / 10,
    previews: r.filter((x) => x.name === 'makePreview').length,
  };
}

// The tiles of pictures and videos (looked at through one handle on the window: Playwright finding the window by its
// role again on every look, among Write's thousands of elements, was itself most of the freezes slowed 4×) (those that get a thumbnail), and how many of them show one.
const MEDIA = /\.(jpe?g|png|gif|webp|mp4|webm|mov)$/i;
async function pictures(box: ElementHandle, inView = false) {
  return box.evaluate((el: Element, { inView, media }) => {
    const body = el.querySelector('.body')!.getBoundingClientRect();
    const tiles = [...el.querySelectorAll('.tile')].filter((t) => new RegExp(media, 'i').test(t.querySelector('.name')?.textContent ?? ''))
      .filter((t) => { const b = t.getBoundingClientRect(); return !inView || (b.bottom > body.top && b.top < body.bottom); });
    const without = tiles.filter((t) => !(t.querySelector('img') as HTMLImageElement | null)?.complete);
    return { tiles: tiles.length, shown: tiles.length - without.length, without: [...new Set(without.map((t) => t.querySelector('.name')!.textContent!))] };
  }, { inView, media: MEDIA.source });
}
// Until no new picture has come for `quiet` ms (one that can't be made never comes): when the last one came, from t0.
async function settle(page: Page, box: ElementHandle, inView: boolean, t0: number, quiet: number) {
  let shown = -1, last = Date.now();
  for (;;) {
    const p = await pictures(box, inView);
    if (p.shown !== shown) { shown = p.shown; last = Date.now(); }
    if (p.shown === p.tiles || Date.now() - last > quiet) return { ms: last - t0, ...p };
    await page.waitForTimeout(100); // a look every 100 ms
  }
}

// One opening of the window: until it shows, until every script is listed, until the first picture and every picture
// in view; then scrolled to the bottom a step at a time and every picture made; a skim across a video of another
// script; Find typed a letter at a time. Times in ms from the click.
async function browse(page: Page, click: () => Promise<void>, name: string, rate: number) {
  const timeout = 120_000 * rate;
  const from = await now(page);
  const t0 = Date.now();
  await click();
  const win = page.getByRole('dialog', { name });
  await expect(win).toBeVisible({ timeout });
  const shows = Date.now() - t0;
  const box = (await win.elementHandle())!;
  let firstPicture = -1;
  await expect.poll(async () => {
    if (firstPicture < 0 && (await pictures(box)).shown > 0) firstPicture = Date.now() - t0;
    return box.evaluate((el: Element) => /\d+ files in \d+ scripts/.test(el.textContent ?? ''));
  }, { timeout, intervals: [100] }).toBe(true);
  const listed = Date.now() - t0;
  const inView = await settle(page, box, true, t0, 5000 * rate);
  if (firstPicture < 0) firstPicture = inView.ms;
  const opening = await cost(page, from);

  // Scrolled to the bottom, 300 px a step, as a person looking through.
  const scrollFrom = await now(page);
  // PROFILE=1: a CPU profile of the scrolling, to speed-rest/scroll-<rate>x-<time>.cpuprofile.
  const cdp = process.env.PROFILE ? await page.context().newCDPSession(page) : null;
  if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.start'); }
  const t1 = Date.now();
  const body = (await box.$('.body'))!;
  await body.hover();
  for (let i = 0; i < 400 && !(await body.evaluate((b) => b.scrollTop + b.clientHeight >= b.scrollHeight - 2)); i++) {
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(60); // a person's pace between wheel turns
  }
  const scrolled = Date.now() - t1;
  const everyPicture = await settle(page, box, false, t1, 5000 * rate);
  if (cdp) writeFileSync(`speed-rest/scroll-${rate}x-${Date.now()}.cpuprofile`, JSON.stringify((await cdp.send('Profiler.stop')).profile));
  const scrolling = await cost(page, scrollFrom);
  const scrollFrames = (await readingsFrom(page, scrollFrom)).filter((r) => r.name === 'scroll frame').map((r) => r.ms).sort((a, b) => a - b);

  // A skim across the 4K video of the last copy, then a 20 s HD one: until its first moment is drawn.
  const skimFrom = await now(page);
  const skimFirst: Record<string, number> = {};
  for (const name of ['earth-from-orbit-4k.mp4', 'columbia-glacier.mp4']) {
    const tile = win.locator('.tile').filter({ hasText: name }).last();
    await tile.scrollIntoViewIfNeeded();
    const pic = (await tile.locator('.pic').boundingBox())!;
    const t2 = Date.now();
    for (let x = 0; x <= 10; x++) await page.mouse.move(pic.x + 4 + (x * (pic.width - 8)) / 10, pic.y + pic.height / 2);
    await expect(tile.locator('canvas.skim.on')).toHaveCount(1, { timeout });
    skimFirst[name] = Date.now() - t2;
    for (let x = 10; x >= 0; x--) await page.mouse.move(pic.x + 4 + (x * (pic.width - 8)) / 10, pic.y + pic.height / 2, { steps: 3 });
  }
  const skimming = await cost(page, skimFrom);

  // Find, a letter at a time.
  const findFrom = await now(page);
  await win.getByPlaceholder('file name').pressSequentially('rain', { delay: 80 });
  await expect(win.locator('.tile').first()).toContainText(/rain/i);
  await page.waitForTimeout(300); // the last key's frame is read
  const keys = (await readingsFrom(page, findFrom)).filter((r) => r.name === 'input to frame').map((r) => r.ms);
  const finding = await cost(page, findFrom);
  await page.keyboard.press('Escape');
  await expect(win).toHaveCount(0);
  return {
    files: everyPicture.tiles, shows, listed, firstPicture, inView, opening,
    scrolled, everyPicture, scrolling, scrollFrameMedian: scrollFrames[Math.floor(scrollFrames.length / 2)] ?? 0, scrollFrameMax: scrollFrames.at(-1) ?? 0,
    skimFirst, skimming, findKeyMax: Math.max(0, ...keys), finding,
  };
}

async function openBig(page: Page, rate: number) {
  await putBig(page);
  await page.addInitScript(() => localStorage.setItem('sensors', 'on'));
  await page.setViewportSize({ width: 1280, height: 800 });
  await setUp(page, '');
  await expect(page.getByText(/Copy 1 of the Water Cycle/).first()).toBeVisible({ timeout: 60_000 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
}

async function openScript(page: Page, rate: number) {
  await page.getByText('How the Water Cycle Works').first().click();
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible({ timeout: 60_000 * rate });
  await page.waitForTimeout(5000 * rate); // the script's own opening and its thumbnails settle, so what follows is the window's
}

function save(name: string, rate: number, result: object, readings: unknown) {
  const dir = `speed-rest/assets-${name}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}/${rate}x-1.json`, JSON.stringify(result, null, 1));
  writeFileSync(`${dir}/${rate}x-readings.json`, JSON.stringify(readings));
  console.log(`\n${name} at ${rate}×:\n${JSON.stringify(result, null, 1)}`);
}

for (const rate of RATES) {
  // Reuse a file from row 1 of the big example: the first time (no copies kept), then opened again.
  test(`reuse a file at ${rate}× slower`, async ({ page }) => {
    test.skip(!DIR, 'BX_DIR is not set');
    test.setTimeout(600_000 * rate);
    await openBig(page, rate);
    await openScript(page, rate);
    const click = async () => {
      const reuse = page.getByRole('button', { name: 'Reuse a file…' });
      if (!(await reuse.isVisible())) {
        await page.getByLabel('Dialogue, row 1', { exact: true }).hover();
        await page.getByRole('button', { name: '+ Add', exact: true }).first().click();
      }
      await reuse.click();
    };
    const first = await browse(page, click, 'Reuse a file', rate);
    const again = await browse(page, click, 'Reuse a file', rate);
    save('reuse', rate, { first, again }, await readingsFrom(page, 0));
  });

  // The script list's Files window, then the Assets tab of the big example.
  test(`files window and assets tab at ${rate}× slower`, async ({ page }) => {
    test.skip(!DIR, 'BX_DIR is not set');
    test.setTimeout(600_000 * rate);
    await openBig(page, rate);
    await page.waitForTimeout(3000 * rate); // the list's own reading settles first
    const click = () => page.getByRole('button', { name: 'Files', exact: true }).click();
    const first = await browse(page, click, 'Files in every script and the wiki', rate);
    const again = await browse(page, click, 'Files in every script and the wiki', rate);
    save('files', rate, { first, again }, await readingsFrom(page, 0));

    await openScript(page, rate);
    const from = await now(page);
    const t0 = Date.now();
    await page.getByRole('button', { name: /^Assets/ }).first().click();
    const tab = page.locator('main');
    await expect.poll(() => tab.locator('img').count(), { timeout: 120_000 * rate, intervals: [50] }).toBeGreaterThan(0);
    const firstPicture = Date.now() - t0;
    let last = -1, steady = 0;
    await expect.poll(async () => {
      const n = await tab.locator('img').count();
      steady = n === last ? steady + 1 : 0;
      last = n;
      return steady >= 20; // no new picture for a second
    }, { timeout: 120_000 * rate, intervals: [50] }).toBe(true);
    const everyPicture = Date.now() - t0 - 1000;
    save('assets-tab', rate, { pictures: last, firstPicture, everyPicture, cost: await cost(page, from) }, await readingsFrom(page, from));
  });
}
