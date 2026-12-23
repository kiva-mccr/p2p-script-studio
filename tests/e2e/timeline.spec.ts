import { expect, test, type Locator, type Page, toFull, pickLayout } from './base';
import { readFileSync } from 'node:fs';
import { colourAt, readFile, readJsonFiles, setUp, webm } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${fill}"/></svg>`;
// Row 2 gets a second picture only for the timeline.
const script = example.replace('- assets/icons-ingredients.svg\n', '- assets/icons-ingredients.svg\n- assets/sun.svg (timeline)\n');
const files = {
  'Episode 03/script.md': script,
  'Episode 03/assets/icons-ingredients.svg': svg('#2b67a8'),
  'Episode 03/assets/sun.svg': svg('#b5651d'),
};

// The drawer (SB-4) starts folded; these tests open it, except the one about folding.
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));

const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const openView = (page: Page) => timeline(page).getByRole('button', { name: /^View/ }).click();
const saved = (page: Page) => expect.poll(() => readFile(page, 'Episode 03/script.md'), { timeout: 15000 });

// A made-up take: recording gives a 1.5 s WAV.
const fakeTake = (page: Page) =>
  page.addInitScript(() => {
    const wav = () => {
      const rate = 8000, n = rate * 1.5, buf = new DataView(new ArrayBuffer(44 + n * 2));
      const text = (at: number, s: string) => [...s].forEach((c, i) => buf.setUint8(at + i, c.charCodeAt(0)));
      text(0, 'RIFF'); buf.setUint32(4, 36 + n * 2, true); text(8, 'WAVEfmt '); buf.setUint32(16, 16, true);
      buf.setUint16(20, 1, true); buf.setUint16(22, 1, true); buf.setUint32(24, rate, true); buf.setUint32(28, rate * 2, true);
      buf.setUint16(32, 2, true); buf.setUint16(34, 16, true); text(36, 'data'); buf.setUint32(40, n * 2, true);
      for (let i = 0.2 * rate; i < 1.3 * rate; i++) buf.setInt16(44 + i * 2, Math.round(8000 * Math.sin(i / 3)), true);
      return new Blob([buf], { type: 'audio/wav' });
    };
    (window as unknown as { studioRecord: () => Promise<{ stop: () => Promise<Blob> }> }).studioRecord = async () => ({ stop: async () => wav() });
  });

test('the timeline lays out the rows; a click lights up the row and opens its pictures', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await expect(t.getByRole('button', { name: /^Intro ·/ })).toBeVisible();
  // A row with no take shows its read time.
  await expect(t.getByText(/no take · read time/).first()).toBeVisible();
  // Hover shows the dialogue.
  const row2 = t.getByRole('button', { name: /^Row 2 · / });
  await expect(row2).toHaveAccessibleName(/sunlight, water, and carbon dioxide/);
  await expect(row2.getByText('Sequence · 2')).toBeVisible();
  await row2.click();
  await expect(page.locator('.row.lit').getByLabel('Dialogue, row 2')).toBeVisible();
  await toFull(page);
  await expect(t.locator('.panel strong')).toHaveText(/^Row 2 · /);
  // AS-31b: a picture picked in the row's line; the bar under it says what it is.
  await t.getByRole('group', { name: 'The row’s pictures' }).getByRole('button', { name: /sun\.svg/ }).click();
  const bar = t.getByRole('group', { name: 'The picture picked' });
  await expect(bar).toContainText('sun.svg · plays 2 of 2 in turn · timeline only');
  await expect(bar.getByRole('button', { name: 'In the timeline' })).toHaveAttribute('aria-pressed', 'true');
});

test('rows with no dialogue get a placeholder length; an empty row is skipped; Play works with no takes (SB-22)', async ({ page }) => {
  const words = Array.from({ length: 20 }, (_, i) => `word${i}`).join(' ');
  const quiet = `# Quiet\n\n## 1 <!-- id: q1 -->\nDialogue:\nOne two three four five.\n\n## 2 <!-- id: q2 -->\nFiles:\n- assets/sun.svg\n\n## 3 <!-- id: q3 -->\n\n## 4 <!-- id: q4 -->\nOn screen:\n${words}\n`;
  await setUp(page, '#/Quiet', { 'Quiet/script.md': quiet, 'Quiet/assets/sun.svg': svg('#b5651d') });
  const t = timeline(page);
  await expect(t.getByRole('button', { name: /^Row 1 · 2 s/ })).toBeVisible();
  await expect(t.getByRole('button', { name: /^Row 2 · 3 s$/ })).toBeVisible(); // a picture: 3 s
  await expect(t.getByRole('button', { name: /^Row 3 · / })).toHaveCount(0); // nothing in it: skipped
  await expect(t.getByRole('button', { name: /^Row 4 · 6 s/ })).toBeVisible(); // 20 On screen words at 200 a minute
  await expect(t.getByText('no words · 3 s')).toBeVisible();
  await expect(page.getByTitle('Read time of the whole script')).toHaveText('0:11 read time'); // the top bar's whole length
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await toFull(page);
  await expect(t.locator('.panel')).toContainText('a picture’s time (no dialogue)');
  await page.keyboard.press('Escape'); // back to the drawer: Play is in the page's bar
  // One cursor (SB-25): the click put the playhead on row 2, paused; Play carries on from there.
  await page.getByRole('button', { name: 'Carry on playing the script' }).click();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
});

// #205: a video showed as a dark chip with its name, which looked unloaded; now its block shows a still of it.
test('a long timeline opens zoomed in to where its rows can be read; a short one opens whole (#243)', async ({ page }) => {
  const long = '# Long\n\n' + Array.from({ length: 150 }, (_, i) => `## ${i + 1} <!-- id: r${i} -->\nDialogue:\nA short line for row ${i + 1}, said in a few seconds.\n\nOn screen:\nCard ${i + 1}.\n`).join('\n');
  await setUp(page, '#/Long', { 'Long/script.md': long, ...files });
  const t = timeline(page);
  const row1 = t.getByRole('button', { name: /^Row 1 · / });
  await expect(row1).toBeVisible();
  expect((await row1.boundingBox())!.width).toBeGreaterThanOrEqual(120);
  await expect(t.getByRole('button', { name: 'Zoom out' })).toBeEnabled();
  // Zoomed by hand, it stays as put.
  await t.getByRole('button', { name: 'Zoom out' }).click();
  expect((await row1.boundingBox())!.width).toBeLessThan(120);
  // The example is short: whole, as before.
  await page.evaluate(() => (location.hash = '#/Episode%2003'));
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await expect(t.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
});

test('open, the strip shows a box around the part in view and the picked row lit (#245)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  const strip = t.locator('.strip.open');
  const box = strip.locator('.view');
  await expect(strip).toBeVisible();
  // Whole: the box goes round the whole strip.
  await expect.poll(async () => Math.round((await box.boundingBox())!.width)).toBe(Math.round((await strip.boundingBox())!.width));
  // Zoomed in, it's a quarter as wide, and it follows the tracks as they scroll.
  await t.getByRole('button', { name: 'Zoom in' }).click();
  await t.getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(async () => Math.round((await box.boundingBox())!.width / 4)).toBe(Math.round((await strip.boundingBox())!.width / 16));
  const at = (await box.boundingBox())!.x;
  await t.locator('.scroll').evaluate((el) => (el.scrollLeft = el.scrollWidth));
  await expect.poll(async () => (await box.boundingBox())!.x).toBeGreaterThan(at + 50);
  // A picked row lights up in the strip; the playhead is there playing or not (SB-25).
  await expect(strip.locator('span.on')).toHaveCount(0);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await expect(strip.locator('span.on')).toHaveCount(1);
  await expect(strip.locator('.head')).toHaveCount(1);
});

// Issue #332 (board 92): a section's name and length stay at the left of the view while it's in view, and leave with its end.
test('scrolled sideways, a section keeps its name pinned left until its end (#332)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  const scroll = t.locator('.scroll');
  const sec = t.getByRole('button', { name: /^Inside the leaf ·/ });
  const name = sec.locator('.name');
  await expect(name).toBeVisible();
  for (let i = 0; i < 3; i++) await t.getByRole('button', { name: 'Zoom in' }).click();
  // Scroll so the section starts left of the view: its name sits at the view's left edge, not off screen.
  const left = async () => (await scroll.boundingBox())!.x;
  const secBox = async () => (await sec.boundingBox())!;
  await scroll.evaluate((el, x) => (el.scrollLeft += x), (await secBox()).x - (await left()) + 120);
  await expect.poll(async () => (await secBox()).x).toBeLessThan((await left()) - 100);
  await expect.poll(async () => Math.round((await name.boundingBox())!.x - (await left()))).toBe(10);
  await expect(name).toHaveText(/Inside the leaf · \d+:\d\d/);
  // Near its end, the name slides out with it and never runs into the next section.
  const b = await secBox();
  await scroll.evaluate((el, x) => (el.scrollLeft += x), b.x + b.width - (await left()) - 40);
  await expect.poll(async () => {
    const n = (await name.boundingBox())!, s = await secBox();
    return n.x + n.width <= s.x + s.width - 9 && n.x < (await left()) + 10;
  }).toBe(true);
});

// KP-40: a block's hover text near the tracks' end once reached past it for a moment; the strip measured that wider
// box, and its ◀ ▶ stayed on after the text had gone. The strip measures the tracks, never what hangs past them.
test('hover text past the tracks\' end never turns on the strip\'s arrows (KP-40)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  await expect(t.getByRole('scrollbar', { name: 'Scroll the timeline' })).toBeVisible();
  const scroll = t.locator('.scroll');
  // Hover text that runs past the tracks' end, as it did for that moment: the box can scroll further than its tracks.
  await scroll.evaluate((el) => {
    const tip = document.createElement('span');
    tip.className = 'kp40';
    tip.style.cssText = 'position:absolute;top:0;left:calc(100% - 20px);width:300px;height:10px';
    (el.firstElementChild as HTMLElement).append(tip);
    el.dispatchEvent(new Event('scroll'));
  });
  await expect(t.getByRole('button', { name: 'Scroll right' })).toBeDisabled();
  await scroll.evaluate((el) => el.querySelector('.kp40')!.remove()); // gone, with nothing to make the strip look again
  await expect(t.getByRole('button', { name: 'Scroll left' })).toBeDisabled();
  await expect(t.getByRole('button', { name: 'Scroll right' })).toBeDisabled();
});

// Issue #336 (board 92): open, the strip is the tracks' scroll bar, under them, with ◀ ▶; it scrolls the script too.
test('open, the strip under the tracks scrolls them and the script, with arrows at its ends (#336)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 560 }); // 560: Write's rows are shorter since RM-1, and row 5 was in view at 640
  await setUp(page, '#/Episode%2003', files);
  // The pointer kept off the tracks: since AS-22's lane made the drawer taller, where setUp left it is over row 3, whose
  // hover text reached past the tracks' end for a moment, and the strip's arrows kept that width (KP-40).
  await page.mouse.move(0, 0);
  const t = timeline(page);
  const strip = t.getByRole('scrollbar', { name: 'Scroll the timeline' });
  const scroll = t.locator('.scroll');
  const left = () => scroll.evaluate((el) => el.scrollLeft);
  await expect(strip).toBeVisible();
  // Under the tracks, where the scroll bar was; the browser's own bar is hidden. Sections above the blocks.
  expect((await strip.boundingBox())!.y).toBeGreaterThanOrEqual((await scroll.boundingBox())!.y + (await scroll.boundingBox())!.height - 1);
  expect(await scroll.evaluate((el) => getComputedStyle(el).scrollbarWidth)).toBe('none');
  await expect(strip.locator('.mark-s')).toHaveCount(3);
  // Whole, there's nowhere to go.
  await expect(t.getByRole('button', { name: 'Scroll left' })).toBeDisabled();
  await expect(t.getByRole('button', { name: 'Scroll right' })).toBeDisabled();
  await t.getByRole('button', { name: 'Zoom in' }).click();
  await t.getByRole('button', { name: 'Zoom in' }).click();
  await expect(t.getByRole('button', { name: 'Scroll right' })).toBeEnabled();
  const row5 = page.getByLabel('Dialogue, row 5');
  const row1 = page.getByLabel('Dialogue, row 1');
  await expect(row5).not.toBeInViewport();
  // A click near the end: the tracks go there, and so does the script.
  const s = (await strip.boundingBox())!;
  await page.mouse.click(s.x + s.width - 4, s.y + s.height / 2);
  await expect.poll(left).toBeGreaterThan(0);
  await expect.poll(() => scroll.evaluate((el) => el.scrollLeft + el.clientWidth >= el.scrollWidth - 1)).toBe(true);
  await expect(row5).toBeInViewport();
  await expect(t.getByRole('button', { name: 'Scroll right' })).toBeDisabled();
  // Dragging the box back to the start brings row 1 back.
  const v = (await strip.locator('.view').boundingBox())!;
  await page.mouse.move(v.x + v.width / 2, v.y + v.height / 2);
  await page.mouse.down();
  await page.mouse.move(s.x - 50, v.y + v.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect.poll(left).toBe(0);
  await expect(row1).toBeInViewport();
  // ▶ moves half the view on; ◀ comes back; End on the strip goes to the end.
  const width = await scroll.evaluate((el) => el.clientWidth);
  await t.getByRole('button', { name: 'Scroll right' }).click();
  await expect.poll(async () => Math.abs((await left()) - width / 2)).toBeLessThan(2);
  await t.getByRole('button', { name: 'Scroll left' }).click();
  await expect.poll(left).toBe(0);
  await strip.focus();
  await page.keyboard.press('End');
  await expect(t.getByRole('button', { name: 'Scroll right' })).toBeDisabled();
  await expect(row5).toBeInViewport();
});

test('a video in the timeline shows a still from it, not a chip', async ({ page }) => {
  const clip = await webm(page);
  await setUp(page, '#/Episode%2003', { ...files, 'Episode 03/script.md': script.replace('leaf-push-in.mp4', 'clip.webm'),
    'Episode 03/assets/clip.webm': clip });
  const row1 = timeline(page).getByRole('button', { name: /^Row 1 · / });
  const still = row1.locator('.still img');
  await expect(still).toBeVisible();
  expect(await still.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(row1.locator('.vid')).toHaveCount(0);
});

// PB-9 (Kiva: reopening the timeline reloaded all its media): a video's still is made once and kept in this browser,
// and folding and opening the drawer reads nothing again.
test("a video's still is kept: folding and opening the drawer, or coming back, doesn't make it again", async ({ page }) => {
  // A still is a bitmap of the video's frame: decoded in a worker (AS-14a) and shrunk from its bitmap, or of the <video>
  // where WebCodecs can't.
  await page.addInitScript(() => {
    const w = window as unknown as { stills: number; createImageBitmap: typeof createImageBitmap };
    w.stills = 0;
    const make = w.createImageBitmap;
    w.createImageBitmap = ((...args: Parameters<typeof createImageBitmap>) => ((args[0] instanceof HTMLVideoElement || args[0] instanceof HTMLCanvasElement || args[0] instanceof ImageBitmap) && w.stills++, make(...args))) as typeof createImageBitmap;
  });
  const clip = await webm(page);
  await setUp(page, '#/Episode%2003', { ...files, 'Episode 03/script.md': script.replace('leaf-push-in.mp4', 'clip.webm'),
    'Episode 03/assets/clip.webm': clip });
  const t = timeline(page);
  const still = t.getByRole('button', { name: /^Row 1 · / }).locator('.still img');
  await expect(still).toBeVisible();
  const stills = () => page.evaluate(() => (window as unknown as { stills: number }).stills);
  expect(await stills()).toBeGreaterThan(0);
  const src = await still.getAttribute('src');
  const bar = t.getByRole('button', { name: /^Timeline/ });
  await bar.click();
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  await bar.click();
  await expect(still).toBeVisible();
  expect(await still.getAttribute('src')).toBe(src); // the same picture: nothing read or made again
  // Kept in the browser's store: after a reload, shown without making it again.
  await expect.poll(() => page.evaluate(() => new Promise<number>((resolve) => {
    const open = indexedDB.open('p2p-script-studio-thumbs');
    open.onsuccess = () => {
      const db = open.result;
      const count = db.transaction(db.objectStoreNames[0]).objectStore(db.objectStoreNames[0]).count();
      count.onsuccess = () => (resolve(count.result), db.close());
    };
  }))).toBeGreaterThan(0);
  await page.reload();
  await expect(still).toBeVisible();
  expect(await still.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect(await stills()).toBe(0);
});

// A photo's block shows its small copy, as Write's previews do (AP-39): camera photos shown as themselves were decoded
// again each time they scrolled back into view, which made scrolling the timeline lag.
test('a big photo on the timeline is shown from a small copy', async ({ page }) => {
  const width = 800, height = 600, rowBytes = width * 3, bmp = Buffer.alloc(54 + rowBytes * height).fill(0x80, 54);
  bmp.write('BM', 0); bmp.writeUInt32LE(bmp.length, 2); bmp.writeUInt32LE(54, 10); bmp.writeUInt32LE(40, 14);
  bmp.writeInt32LE(width, 18); bmp.writeInt32LE(height, 22); bmp.writeUInt16LE(1, 26); bmp.writeUInt16LE(24, 28);
  await setUp(page, '#/Episode%2003', { ...files, 'Episode 03/script.md': script.replace('icons-ingredients.svg', 'photo.bmp'),
    'Episode 03/assets/photo.bmp': 'base64:' + bmp.toString('base64') });
  // Its shot is the first of row 2's two; a grey stand-in until the small copy is made.
  const photo = timeline(page).getByRole('button', { name: /^Row 2 · / }).locator('.shot').first().locator('img');
  await expect(photo).toBeVisible({ timeout: 15000 });
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([320, 240]);
});

// PB-11 (Kiva: pictures in the preview pixelated, then sharpened): the preview's pictures are drawn on one canvas by
// the graphics card. A photo is decoded for the size it is shown, never the whole photo; made big, it is decoded again.
test("the preview draws a big photo from a copy the size it's shown, sharper when the preview is made big", async ({ page }) => {
  const width = 3000, height = 2000, rowBytes = width * 3, bmp = Buffer.alloc(54 + rowBytes * height).fill(0x80, 54);
  bmp.write('BM', 0); bmp.writeUInt32LE(bmp.length, 2); bmp.writeUInt32LE(54, 10); bmp.writeUInt32LE(40, 14);
  bmp.writeInt32LE(width, 18); bmp.writeInt32LE(height, 22); bmp.writeUInt16LE(1, 26); bmp.writeUInt16LE(24, 28);
  await setUp(page, '#/Episode%2003', { ...files, 'Episode 03/script.md': script.replace('icons-ingredients.svg', 'photo.bmp'),
    'Episode 03/assets/photo.bmp': 'base64:' + bmp.toString('base64') });
  await timeline(page).getByRole('button', { name: /^Row 2 · / }).click();
  const shown = timeline(page).locator('.preview .layer[data-ready] .pic[data-drawn]');
  await expect(shown).toHaveCount(1, { timeout: 15000 });
  const drawn = async () => (await shown.getAttribute('data-drawn'))!.split('x').map(Number);
  const [w, h] = await drawn();
  expect(w).toBeLessThanOrEqual(384); // the docked preview is 220 px wide: decoded for that, in steps of 128
  expect(Math.abs(w / h - 1.5)).toBeLessThan(0.02); // its own shape
  // On screen: the photo's grey in the middle, and no <img> of the whole photo anywhere in the preview.
  const [[r, g, b]] = await colourAt(page, timeline(page).locator('.preview .screen'), [[0.5, 0.5]]);
  expect([r, g, b].every((c) => Math.abs(c - 0x80) < 6)).toBe(true);
  await expect(timeline(page).locator('.preview .shots img')).toHaveCount(0);
  await timeline(page).getByRole('button', { name: 'Make the preview big' }).click();
  await expect.poll(async () => (await drawn())[0]).toBeGreaterThan(w);
});

// PB-11: where the browser has no WebGL (a blocked graphics card), the preview shows its pictures as the page's own,
// as it did before the canvas.
test('with no WebGL the preview still shows its pictures, as images in the page', async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return /webgl/.test(kind) ? null : (get as (...a: unknown[]) => unknown).call(this, kind, ...rest);
    } as typeof get;
  });
  await setUp(page, '#/Episode%2003', files);
  await timeline(page).getByRole('button', { name: /^Row 2 · / }).click();
  const picture = timeline(page).locator('.preview .layer[data-ready] img');
  await expect(picture).toBeVisible({ timeout: 15000 });
  expect(await picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(timeline(page).locator('.preview canvas.stage')).toHaveCount(0);
});

// AR-10l: the first shot after the timeline unfolds waited for Pixi to start before its photo was even read. Now the
// photo is decoded at once, while Pixi's file is still coming (held back here until a bitmap has been made).
test("the preview's photo is decoded while Pixi is still coming, then drawn", async ({ page }) => {
  await page.addInitScript(() => {
    // The preview's photo is fetched from its blob URL (the blocks' small copies are made from the file itself).
    const get = window.fetch.bind(window), w = window as unknown as { fetched: number };
    w.fetched = 0;
    window.fetch = ((url: RequestInfo | URL, ...rest: [RequestInit?]) => (String(url).startsWith('blob:') && (w.fetched += 1), get(url, ...rest))) as typeof fetch;
  });
  let release!: () => void;
  const held = new Promise<void>((done) => (release = done));
  await page.route(/shotstage[^/]*\.js$/, async (route) => (await held, route.continue()));
  const bmp = Buffer.alloc(54 + 48 * 16 * 3).fill(0x80, 54);
  bmp.write('BM', 0); bmp.writeUInt32LE(bmp.length, 2); bmp.writeUInt32LE(54, 10); bmp.writeUInt32LE(40, 14);
  bmp.writeInt32LE(48, 18); bmp.writeInt32LE(16, 22); bmp.writeUInt16LE(1, 26); bmp.writeUInt16LE(24, 28);
  await setUp(page, '#/Episode%2003', { ...files, 'Episode 03/script.md': script.replace('icons-ingredients.svg', 'photo.bmp'),
    'Episode 03/assets/photo.bmp': 'base64:' + bmp.toString('base64') });
  await timeline(page).getByRole('button', { name: /^Row 2 · / }).click();
  await expect(timeline(page).locator('.preview .shots .pic').first()).toBeAttached({ timeout: 15000 });
  await expect.poll(() => page.evaluate(() => (window as unknown as { fetched: number }).fetched)).toBeGreaterThan(0);
  await expect(timeline(page).locator('.preview canvas.stage')).toHaveCount(0); // Pixi isn't there yet
  release();
  await expect(timeline(page).locator('.preview .layer[data-ready] .pic[data-drawn]')).toHaveCount(1, { timeout: 15000 });
});

// AR-10l: Pixi's renderer (its WebGL context and shaders) is started in a quiet moment while the drawer is folded, and
// the preview takes that one when it shows: no new context, no wait for one.
test("the preview's renderer is started ahead in a quiet moment and taken when the preview shows", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('timeline-open', '');
    localStorage.setItem('quiet-for', '200');
    const get = HTMLCanvasElement.prototype.getContext, w = window as unknown as { gl: WebGLRenderingContext[]; unfolded: boolean };
    w.gl = [];
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      const made = (get as (...a: unknown[]) => unknown).call(this, kind, ...rest);
      if (/webgl/.test(kind) && made && !w.gl.includes(made as WebGLRenderingContext)) {
        w.gl.push(made as WebGLRenderingContext);
        if (w.unfolded) this.dataset.late = '1';
      }
      return made;
    } as typeof get;
  });
  await setUp(page, '#/Episode%2003', files);
  // Made while folded, nothing on show: Pixi's check for WebGL (a canvas of its own) and the renderer's.
  await expect.poll(() => page.evaluate(() => (window as unknown as { gl: WebGLRenderingContext[] }).gl.length), { timeout: 15000 }).toBe(2);
  await expect(timeline(page).locator('canvas.stage')).toHaveCount(0);
  await page.evaluate(() => ((window as unknown as { unfolded: boolean }).unfolded = true));
  await timeline(page).getByRole('button', { name: 'Unfold', exact: true }).click();
  const stage = timeline(page).locator('.preview canvas.stage');
  await expect(stage).toBeAttached({ timeout: 15000 });
  await expect(stage).not.toHaveAttribute('data-late', '1'); // the one made ahead, not a new one
});

test('a click on a block brings its row into view above the drawer, and its line stays at hand', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  // The drawer sits at the bottom of the screen from the start, while the script is at its top.
  const drawer = await t.boundingBox();
  expect(drawer!.y + drawer!.height).toBeGreaterThan(page.viewportSize()!.height - 2);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
  const last = t.getByRole('button', { name: /^Row \d+ · / }).last();
  const n = (await last.getAttribute('aria-label'))!.match(/^Row (\d+)/)![1];
  await last.click();
  await expect(t.locator('.oneline b')).toHaveText(new RegExp(`^Row ${n} · `)); // TL-2c: the drawer's one line
  const dialogue = page.getByLabel(`Dialogue, row ${n}`);
  await expect(dialogue).toBeInViewport();
  await expect.poll(async () => (await dialogue.boundingBox())!.y + (await dialogue.boundingBox())!.height).toBeLessThanOrEqual((await t.boundingBox())!.y);
  await expect(t.getByRole('button', { name: 'Change it in Full' })).toBeInViewport();
  await expect(t.getByRole('button', { name: '↑ Go to the row' })).toHaveCount(0);
});

test('a row with no picture and no On screen words shows a centred icon, and its hover says No picture (#264)', async ({ page }) => {
  const bare = '# Bare\n\n## 1 <!-- id: a -->\nDialogue:\nA line with nothing to show.\n\n## 2 <!-- id: b -->\nDialogue:\nA line with words to show.\n\nOn screen:\nA title card.\n';
  await setUp(page, '#/Bare', { 'Bare/script.md': bare });
  const t = timeline(page);
  const row1 = t.getByRole('button', { name: /^Row 1 · / });
  await expect(row1).toHaveAccessibleName(/^Row 1 · .* · No picture — /);
  await expect(row1).not.toContainText('No picture');
  const icon = row1.locator('svg.none');
  await expect(icon).toBeVisible();
  const [box, card] = [(await icon.boundingBox())!, (await row1.locator('.card').boundingBox())!];
  expect(Math.abs(box.x + box.width / 2 - (card.x + card.width / 2))).toBeLessThan(2);
  expect(Math.abs(box.y + box.height / 2 - (card.y + card.height / 2))).toBeLessThan(2);
  const row2 = t.getByRole('button', { name: /^Row 2 · / });
  await expect(row2.locator('.card')).toHaveText('A title card.');
  await expect(row2).not.toHaveAccessibleName(/No picture/);
});

test('the last blocks\' hover text stays inside the timeline (UX-8)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  await t.locator('.blk').last().scrollIntoViewIfNeeded();
  const last = t.locator('.blk').last();
  await last.hover();
  const tip = (await t.locator('.tip').boundingBox())!;
  const box = (await t.locator('.scroll').boundingBox())!;
  expect(tip.x + tip.width).toBeLessThanOrEqual(box.x + box.width + 1);
  await t.locator('.blk').first().hover();
  expect((await t.locator('.tip').boundingBox())!.x).toBeGreaterThanOrEqual(box.x - 1);
});

test('pictures: collage, leave one out', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await toFull(page);
  await t.getByRole('button', { name: 'Collage' }).click();
  await expect(t.getByRole('button', { name: /^Row 2 · / }).getByText('Collage')).toBeVisible();
  await saved(page).toContain('Timeline: place shares: assets/icons-ingredients.svg, place shares: assets/sun.svg\n'); // step 6: the place words
  // AS-31b: picked in the line, left out from the bar under it; it stays in the line, faded, to put back.
  await t.getByRole('group', { name: 'The row’s pictures' }).getByRole('button', { name: /icons-ingredients\.svg/ }).click();
  await t.getByRole('group', { name: 'The picture picked' }).getByRole('button', { name: 'In the timeline' }).click();
  await saved(page).toContain('Timeline: without assets/icons-ingredients.svg, place shares: assets/sun.svg\n');
  await expect(t.getByRole('button', { name: 'icons-ingredients.svg, left out of the timeline' })).toHaveAttribute('aria-pressed', 'true');
  await t.getByRole('group', { name: 'The picture picked' }).getByRole('button', { name: 'In the timeline' }).click();
  await saved(page).toContain('Timeline: place shares: assets/icons-ingredients.svg, place shares: assets/sun.svg\n');
});

test('a collage of four is a 2×2 grid; on its spot card, a click on another place swaps their pictures', async ({ page }) => {
  const four = example.replace('- assets/icons-ingredients.svg\n- assets/music-bed.mp3\n', '- assets/icons-ingredients.svg\n- assets/sun.svg\n- assets/a.svg\n- assets/b.svg\n- assets/music-bed.mp3\n\nTimeline: collage\n');
  await setUp(page, '#/Episode%2003', { ...files, 'Episode 03/script.md': four, 'Episode 03/assets/a.svg': svg('#3f8f4a'), 'Episode 03/assets/b.svg': svg('#5b3f99') });
  const t = timeline(page);
  const row2 = t.getByRole('button', { name: /^Row 2 · / });
  await expect(row2.locator('.collage.grid > *')).toHaveCount(4);
  await row2.click();
  const box = t.getByRole('group', { name: 'The collage’s places' });
  const spots = box.locator('[data-spot]');
  await toFull(page);
  await expect(spots).toHaveCount(4);
  await box.scrollIntoViewIfNeeded();
  // Placed as in the frame: two on top, two below, side by side.
  const [a, b, c, d] = await Promise.all([0, 1, 2, 3].map(async (i) => (await spots.nth(i).boundingBox())!));
  expect(Math.abs(a.y - b.y)).toBeLessThan(2);
  expect(c.y).toBeGreaterThan(a.y + a.height / 2);
  expect(d.x).toBeGreaterThan(c.x + c.width / 2);
  // Place 1 is picked: a click on place 4 swaps them.
  await spots.nth(3).click();
  await saved(page).toContain('- assets/b.svg\n- assets/sun.svg\n- assets/a.svg\n- assets/icons-ingredients.svg\n');
  await expect(spots.first()).toHaveAccessibleName(/^Place 1: b\.svg\./);
  // Place 2 picked, then place 4: they swap.
  await t.getByRole('group', { name: 'The row’s pictures' }).getByRole('button', { name: /sun\.svg/ }).click();
  await spots.nth(3).click();
  await saved(page).toContain('- assets/b.svg\n- assets/icons-ingredients.svg\n- assets/a.svg\n- assets/sun.svg\n');
});

// AS-12 (Kiva's picks on the mock-up: link buttons, reordering, cut on a word): pictures linked in the numbered line
// share one place of the collage and play one after another there, beside the others.
test('a collage: linked pictures share a place and take turns there; the line reorders them; they cut on a word', async ({ page, studio }) => {
  const three = example.replace('- assets/icons-ingredients.svg\n- assets/music-bed.mp3\n', '- assets/icons-ingredients.svg\n- assets/sun.svg\n- assets/a.svg\n- assets/music-bed.mp3\n\nTimeline: collage\n');
  await studio.open({ ...files, 'Episode 03/script.md': three, 'Episode 03/assets/a.svg': svg('#3f8f4a') });
  const t = timeline(page);
  const row2 = t.getByRole('button', { name: /^Row 2 · / });
  await row2.click();
  const spots = t.getByRole('group', { name: 'The collage’s places' }).locator('[data-spot]');
  await toFull(page);
  await expect(spots).toHaveCount(3);
  const line = t.getByRole('group', { name: 'The row’s pictures' });
  // Link 2 and 3: two places, the second holding both.
  await line.getByRole('button', { name: 'Play picture 3 after picture 2, in the same place' }).click();
  await saved(page).toContain('Timeline: place shares: assets/icons-ingredients.svg, place shares: assets/sun.svg then assets/a.svg\n');
  await expect(spots).toHaveCount(2);
  await expect(spots.nth(1)).toHaveAccessibleName(/^Place 2: sun\.svg, then a\.svg\./);
  await expect(row2.getByText('Collage · 3')).toBeVisible();
  await expect(row2.locator('.collage > *')).toHaveCount(2);
  // The one place with turns cuts on a word, numbered as in the line.
  const words = t.getByRole('group', { name: 'Cut on a word' });
  await words.getByRole('button', { name: 'water,' }).click();
  await saved(page).toContain('Timeline: place shares: assets/icons-ingredients.svg, place shares: assets/sun.svg then assets/a.svg at "water"\n');
  await expect(words.locator('.num')).toHaveText('3');
  // ← moves picture 3 before picture 2: the Files order changes, and the places keep their sizes.
  await line.getByRole('button', { name: /^Picture 3: a\.svg/ }).focus();
  await page.keyboard.press('ArrowLeft');
  await saved(page).toContain('- assets/icons-ingredients.svg\n- assets/a.svg\n- assets/sun.svg\n- assets/music-bed.mp3\n\nTimeline: place shares: assets/icons-ingredients.svg, place shares: assets/a.svg then assets/sun.svg at "water"\n');
  await expect(line.getByRole('button', { name: /^Picture 2: a\.svg/ })).toBeFocused();
  // Carried onto another, a picture goes where that one is.
  const from = (await line.getByRole('button', { name: /^Picture 3: sun\.svg/ }).boundingBox())!, to = (await line.getByRole('button', { name: /^Picture 2: a\.svg/ }).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 - 8, from.y + from.height / 2, { steps: 3 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();
  await saved(page).toContain('- assets/icons-ingredients.svg\n- assets/sun.svg\n- assets/a.svg\n- assets/music-bed.mp3\n\nTimeline: place shares: assets/icons-ingredients.svg, place shares: assets/sun.svg then assets/a.svg at "water"\n');
  // The preview: the first place keeps its picture (blue) while the second goes from the sun (orange) to a (green).
  const screen = page.locator('.preview.docked .screen'); // Full's preview, beside the tracks
  const sides = async () => (await colourAt(page, screen, [[0.3, 0.5], [0.7, 0.5]])).map(([r, g, b]) => (b > 130 && r < 90 ? 'blue' : r > 150 && b < 70 ? 'orange' : g > 120 && r < 110 && b < 110 ? 'green' : 'other')).join();
  await expect.poll(sides).toBe('blue,orange');
  await t.getByRole('button', { name: 'Play from here' }).click();
  await expect.poll(sides, { timeout: 10000, intervals: [50] }).toBe('blue,green');
  // The chain gives each its own place again.
  await line.getByRole('button', { name: 'Pictures 2 and 3 share a place: give each its own' }).click();
  await saved(page).not.toMatch(/same place| then /);
  await expect(spots).toHaveCount(3);
});

// Kiva, 2026-12-14: the old round + came out an ellipse (the shared class `link` gave it a min-height) and its icon was
// small. The chain's box is measured: square when open, also under the pointer; as tall as the chips it joins when
// closed; its icon 18 px either way.
test('a collage: the chain between two pictures is a square button with a full-size icon, open or closed', async ({ page, studio }) => {
  const three = example.replace('- assets/icons-ingredients.svg\n- assets/music-bed.mp3\n', '- assets/icons-ingredients.svg\n- assets/sun.svg\n- assets/a.svg\n- assets/music-bed.mp3\n\nTimeline: collage\n');
  await studio.open({ ...files, 'Episode 03/script.md': three, 'Episode 03/assets/a.svg': svg('#3f8f4a') });
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  const line = t.getByRole('group', { name: 'The row’s pictures' });
  await toFull(page);
  const size = async (of: import('@playwright/test').Locator) => { const b = (await of.boundingBox())!; return [Math.round(b.width), Math.round(b.height)]; };
  const open = line.getByRole('button', { name: 'Play picture 3 after picture 2, in the same place' });
  expect(await size(open)).toEqual([28, 28]);
  expect(await size(open.locator('svg'))).toEqual([18, 18]);
  await open.hover();
  await expect(page.locator('.tip', { hasText: 'Play picture 3 after picture 2, in the same place' })).toBeVisible();
  expect(await size(open)).toEqual([28, 28]);
  await open.click();
  const closed = line.getByRole('button', { name: 'Pictures 2 and 3 share a place: give each its own' });
  await expect(closed).toHaveAttribute('aria-pressed', 'true');
  expect(await size(closed)).toEqual([28, 28]); // AS-31b: inside its place's box, square too
  expect(await size(closed.locator('svg'))).toEqual([18, 18]);
  // The other chain stays open and square beside the closed one.
  expect(await size(line.getByRole('button', { name: 'Play picture 2 after picture 1, in the same place' }))).toEqual([28, 28]);
});

// KP-14: a picture left out between two. The line shows only the shown ones; its + links them over the left-out one,
// and moving a picture keeps every link.
test('a collage with a picture left out between two: + links its neighbours, and a move unlinks nothing', async ({ page, studio }) => {
  const four = example.replace('- assets/icons-ingredients.svg\n- assets/music-bed.mp3\n', '- assets/icons-ingredients.svg\n- assets/sun.svg\n- assets/a.svg\n- assets/b.svg\n- assets/music-bed.mp3\n\nTimeline: collage, without assets/sun.svg\n');
  await studio.open({ ...files, 'Episode 03/script.md': four, 'Episode 03/assets/a.svg': svg('#3f8f4a'), 'Episode 03/assets/b.svg': svg('#7a3fa8') });
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  const spots = t.getByRole('group', { name: 'The collage’s places' }).locator('[data-spot]');
  await toFull(page);
  await expect(spots).toHaveCount(3);
  const line = t.getByRole('group', { name: 'The row’s pictures' });
  await expect(line.getByRole('button', { name: /^Picture 2: a\.svg/ })).toBeVisible();
  // + between 1 and 2 (the left-out sun sits between them in Files): they share a place.
  await line.getByRole('button', { name: 'Play picture 2 after picture 1, in the same place' }).click();
  await saved(page).toContain('Timeline: without assets/sun.svg, place shares: assets/icons-ingredients.svg then assets/a.svg, place shares: assets/b.svg\n');
  await expect(spots).toHaveCount(2);
  await expect(spots.first()).toHaveAccessibleName(/^Place 1: icons-ingredients\.svg, then a\.svg\./);
  // ← moves picture 3 before picture 2: the places keep their sizes, so b now shares the first place; sun stays put.
  await line.getByRole('button', { name: /^Picture 3: b\.svg/ }).focus();
  await page.keyboard.press('ArrowLeft');
  await saved(page).toContain('- assets/icons-ingredients.svg\n- assets/sun.svg\n- assets/b.svg\n- assets/a.svg\n- assets/music-bed.mp3\n\nTimeline: without assets/sun.svg, place shares: assets/icons-ingredients.svg then assets/b.svg, place shares: assets/a.svg\n');
  await expect(spots).toHaveCount(2);
  await expect(spots.first()).toHaveAccessibleName(/^Place 1: icons-ingredients\.svg, then b\.svg\./);
  // Leaving out the first picture of a shared place leaves the others where they were: a keeps its own place.
  await line.getByRole('button', { name: 'Pictures 1 and 2 share a place: give each its own' }).click();
  await line.getByRole('button', { name: 'Play picture 3 after picture 2, in the same place' }).click();
  await saved(page).toContain('Timeline: without assets/sun.svg, place shares: assets/icons-ingredients.svg, place shares: assets/b.svg then assets/a.svg\n');
  await line.getByRole('button', { name: /b\.svg/ }).click();
  await t.getByRole('group', { name: 'The picture picked' }).getByRole('button', { name: 'In the timeline' }).click();
  await saved(page).toContain('Timeline: without assets/sun.svg, without assets/b.svg, place shares: assets/icons-ingredients.svg, place shares: assets/a.svg\n');
  await expect(spots).toHaveCount(2);
});

// AS-31b (Kiva's go 2026-12-16 22:50Z): one line of the row's pictures, places as boxes. A picture carried into another
// place's box joins it (plays last there); onto "Drop here: own place" it gets its own; Use as lists only the picked one's.
test('the row’s picture line: carried into a place it joins, onto own place it splits out; Use as is the picked one’s', async ({ page, studio }) => {
  const three = example.replace('- assets/icons-ingredients.svg\n- assets/music-bed.mp3\n', '- assets/icons-ingredients.svg\n- assets/sun.svg\n- assets/a.svg\n- assets/music-bed.mp3\n\nTimeline: collage\n');
  await studio.open({ ...files, 'Episode 03/script.md': three, 'Episode 03/assets/a.svg': svg('#3f8f4a') });
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  const line = t.getByRole('group', { name: 'The row’s pictures' });
  await toFull(page);
  await expect(line.getByRole('group', { name: /^Place \d/ })).toHaveText([/^Place 1/, /^Place 2/, /^Place 3/]);
  const carry = async (what: import('@playwright/test').Locator, to: import('@playwright/test').Locator, dx = 0) => {
    await line.scrollIntoViewIfNeeded(); // the panel scrolls inside the drawer
    const a = (await what.boundingBox())!, b = (await to.boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 - 8, a.y + a.height / 2, { steps: 3 });
    await page.mouse.move(b.x + (dx || b.width / 2), b.y + 8, { steps: 8 });
    await page.mouse.up();
  };
  // a.svg into place 1's box (its tag, clear of the chip): place 1 plays the ingredients, then a.
  await carry(line.getByRole('button', { name: /a\.svg/ }), line.getByRole('group', { name: 'Place 1', exact: true }), 12);
  await saved(page).toContain('- assets/icons-ingredients.svg\n- assets/a.svg\n- assets/sun.svg\n');
  await saved(page).toMatch(/assets\/icons-ingredients\.svg then assets\/a\.svg/);
  await expect(line.getByRole('group', { name: 'Place 1 · 2 in turn' })).toBeVisible();
  const bar = t.getByRole('group', { name: 'The picture picked' });
  await expect(bar).toContainText('a.svg · Place 1, plays 2 of 2 in turn');
  // Use as lists only a.svg's ways.
  await bar.getByRole('button', { name: 'Use as a.svg' }).click();
  await expect(page.getByRole('menu', { name: 'Use as' }).getByRole('menuitem')).toHaveText(['Its own place in the collage', 'Joined to place 2', 'A clip on top', 'The whole place 1 on top (2 clips)']);
  await page.keyboard.press('Escape');
  // Onto own place: three places again, a in its own.
  await carry(line.getByRole('button', { name: /a\.svg/ }), line.getByText('Drop here: own place'));
  await saved(page).not.toMatch(/ then /);
  await expect(line.getByRole('group', { name: /^Place \d/ })).toHaveCount(3);
});

// AS-31c (Kiva's go 2026-12-16 22:50Z): Clips on top is one more box at the end of the line, after a divider. A
// picture carried in goes on top for its turn; a place carried by its name goes whole; a clip carried out into a
// place's box joins it. The row stays picked throughout. A wrapped line starts with ↳, measured from the real rows.
test('the row’s picture line: Clips on top box takes a picture or a whole place, and gives a clip back; ↳ on a wrapped line', async ({ page, studio }) => {
  const three = example.replace('- assets/icons-ingredients.svg\n- assets/music-bed.mp3\n', '- assets/icons-ingredients.svg\n- assets/sun.svg\n- assets/a.svg\n- assets/music-bed.mp3\n\nTimeline: collage, same place assets/a.svg\n');
  await studio.open({ ...files, 'Episode 03/script.md': three, 'Episode 03/assets/a.svg': svg('#3f8f4a') });
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  const line = t.getByRole('group', { name: 'The row’s pictures' }), top = line.getByRole('group', { name: 'Clips on top' });
  await toFull(page);
  await expect(top).toContainText('Drop a picture or a place’s name here');
  const carry = async (what: import('@playwright/test').Locator, to: import('@playwright/test').Locator, dx = 0) => {
    await line.scrollIntoViewIfNeeded(); // the panel scrolls inside the drawer
    // The line settles first: a change can wrap it or unwrap it, which adds or takes away the ↳ gutter.
    await expect.poll(async () => { const one = JSON.stringify(await what.boundingBox()); await page.evaluate(() => new Promise(requestAnimationFrame)); return one === JSON.stringify(await what.boundingBox()); }).toBe(true);
    const a = (await what.boundingBox())!, b = (await to.boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 - 8, a.y + a.height / 2, { steps: 3 });
    await page.mouse.move(b.x + (dx || b.width / 2), b.y + 8, { steps: 8 });
    await page.mouse.up();
  };
  // The ingredients picture into Clips on top: on top in place 1's box, for its turn; the row stays picked.
  await carry(line.getByRole('button', { name: /^Picture 1: icons-ingredients\.svg/ }), top);
  await saved(page).toMatch(/place on top at [^\n]*: assets\/icons-ingredients\.svg for [\d.]+ s stops/);
  await expect(top.getByRole('button', { name: /^icons-ingredients\.svg, a clip on top from 0 s/ })).toBeVisible();
  await expect(t.locator('.panel strong')).toHaveText(/^Row 2 · /);
  // Carried out into the place's box: back as one of the row's pictures, joined to the sun and a.
  await carry(top.getByRole('button', { name: /icons-ingredients\.svg, a clip on top/ }), line.getByRole('group', { name: /^In turn|^Place 1/ }), 12);
  await saved(page).not.toContain('on top');
  await expect(top).toContainText('Drop a picture or a place’s name here');
  // A place by its name: the whole place goes on top, each in its turn.
  const place = line.getByRole('group', { name: /^(In turn|Place 1) · 3 in turn$/ });
  await carry(place.getByText(/ · 3 in turn$/), top);
  await expect(top.getByRole('button', { name: /a clip on top/ })).toHaveCount(3);
  await saved(page).toMatch(/assets\/sun\.svg for [\d.]+ s stops/);
  // Back out of the box: each into its own place.
  await carry(top.getByRole('button', { name: /^sun\.svg, a clip on top/ }), line.getByText('Drop here: own place'));
  await expect(top.getByRole('button', { name: /a clip on top/ })).toHaveCount(2);
  await carry(top.getByRole('button', { name: /^a\.svg, a clip on top/ }), line.getByText('Drop here: own place'));
  await expect(line.getByRole('group', { name: /^Place \d/ })).toHaveCount(2);
});

// AS-36 (issue #849, Kiva's pick "Move between others", 2026-12-17): a place carried by its name onto another place
// moves there whole, the places between shifting along; a line marks the side it goes in at.
test('the row’s picture line: a whole place carried by its name moves between the others', async ({ page, studio }) => {
  const three = example.replace('- assets/icons-ingredients.svg\n- assets/music-bed.mp3\n', '- assets/icons-ingredients.svg\n- assets/sun.svg\n- assets/a.svg\n- assets/b.svg\n- assets/music-bed.mp3\n\nTimeline: collage, same place assets/a.svg\n');
  await studio.open({ ...files, 'Episode 03/script.md': three, 'Episode 03/assets/a.svg': svg('#3f8f4a'), 'Episode 03/assets/b.svg': svg('#8f3f4a') });
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  const line = t.getByRole('group', { name: 'The row’s pictures' });
  await toFull(page);
  await expect(line.getByRole('group', { name: /^Place \d/ })).toHaveCount(3);
  await line.scrollIntoViewIfNeeded();
  const what = line.getByText('Place 3', { exact: true }), to = line.getByRole('group', { name: /^Place 1/ });
  const a = (await what.boundingBox())!, b = (await to.boundingBox())!;
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(a.x + a.width / 2 - 8, a.y + a.height / 2, { steps: 3 });
  await page.mouse.move(b.x + 12, b.y + 8, { steps: 8 });
  await expect(to).toHaveClass(/before/); // place 3 goes in before place 1
  await page.mouse.up();
  await saved(page).toMatch(/- assets\/b\.svg\n- assets\/icons-ingredients\.svg\n- assets\/sun\.svg\n- assets\/a\.svg\n/);
  await expect(line.getByRole('group', { name: /^Place \d/ })).toHaveText([/b\.svg/, /icons-ingredients\.svg/, /sun\.svg[\s\S]*a\.svg/]);
});

test('the row’s picture line wraps place by place, with ↳ at the start of each line after the first, measured', async ({ page, studio }) => {
  const names = ['sun', 'a', 'b', 'c', 'd'];
  const six = example.replace('- assets/icons-ingredients.svg\n- assets/music-bed.mp3\n', `- assets/icons-ingredients.svg\n${names.map((n) => `- assets/${n}-a-rather-long-name.svg\n`).join('')}- assets/music-bed.mp3\n\nTimeline: collage, same place assets/sun-a-rather-long-name.svg\n`);
  await studio.open({ ...files, 'Episode 03/script.md': six, ...Object.fromEntries(names.map((n) => [`Episode 03/assets/${n}-a-rather-long-name.svg`, svg('#3f8f4a')])) });
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  const line = t.getByRole('group', { name: 'The row’s pictures' });
  await toFull(page);
  await expect(line.locator('.wrap')).not.toHaveCount(0);
  // A place never splits across lines: each box's chips share one unit's top.
  await expect.poll(async () => {
    const tops = await line.locator('[data-unit]').evaluateAll((units) => units.map((u) => (u as HTMLElement).offsetTop));
    const starts = await line.locator('.wrap').evaluateAll((marks) => marks.map((m) => parseFloat((m as HTMLElement).style.top)));
    return JSON.stringify(starts) === JSON.stringify([...new Set(tops)].sort((x, y) => x - y).slice(1));
  }).toBe(true);
  await expect(line.getByRole('group', { name: 'Place 1 · 2 in turn' }).getByRole('button', { name: /^Picture \d+:/ })).toHaveCount(2);
});

// AS-12: at a cut inside one place, the pictures of the other places come again in the new shot. A video among them
// must carry on from its moment (made ready there ahead of the cut), never start again; an edited one too (its cut
// starts 1 s into the file).
for (const [which, mark, least] of [['a video', '', 1.5], ['an edited video', ' (edit: from 0:01)', 2.5]] as const) {
  test(`a collage: ${which} beside a place whose pictures take turns carries on over their cut`, async ({ page, studio }) => {
    const clip = await webm(page, 5000);
    const one = `# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nLook at this leaf, close up, as the light comes through it from behind, and then at the veins.\n\nFiles:\n- assets/clip.webm${mark}\n- assets/a.svg\n- assets/b.svg\n\nTimeline: collage, same place assets/b.svg\n`;
    await studio.open({ 'Clip/script.md': one, 'Clip/assets/clip.webm': clip, 'Clip/assets/a.svg': svg('#b5651d'), 'Clip/assets/b.svg': svg('#3f8f4a') }, 'Clip');
    const t = timeline(page);
    await t.getByRole('button', { name: /^Row 1 · / }).click();
    // Paused at the start: the shot on show and the one after the cut, ready beneath it, each with the video.
    await expect(page.locator('.preview .layer')).toHaveCount(2);
    await expect(page.locator('.preview video')).toHaveCount(2);
    const shown = page.locator('.preview .layer[data-ready]');
    await t.getByRole('button', { name: 'Make the preview big' }).click();
    const right = async () => (await colourAt(page, page.locator('.preview.big .screen'), [[0.7, 0.5]])).map(([r, g, b]) => (r > 150 && b < 70 ? 'orange' : g > 120 && r < 110 && b < 110 ? 'green' : 'other'))[0];
    await expect.poll(right).toBe('orange');
    await t.getByRole('button', { name: 'Play from here' }).click();
    await expect.poll(right, { timeout: 10000, intervals: [50] }).toBe('green');
    await expect(shown).toHaveCount(1); // the shot before the cut has gone
    const at = await shown.locator('video').evaluate((v: HTMLVideoElement) => v.currentTime);
    await page.keyboard.press('Escape');
    expect(at).toBeGreaterThan(least); // the cut is about 3 s in: started again, it would be near its start
  });
}

// TL-4 (Kiva's pick B, 2026-12-21): a file only for the timeline is a small thumbnail in one line under the row's own
// files; a click opens the timeline in Full on its row, × takes it off.
test('a file only for the timeline is a small thumbnail in one line; a click opens Full on its row', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const cell = page.locator('[data-row="p8x2m"]');
  await expect(cell.getByRole('button', { name: 'Open sun.svg', exact: true })).toHaveCount(0);
  const strip = cell.getByRole('list', { name: /^Only on the timeline/ });
  const sun = strip.getByRole('button', { name: 'Show sun.svg on the timeline' });
  await expect(sun.locator('img')).toBeVisible();
  const box = (await sun.boundingBox())!;
  expect([Math.round(box.width), Math.round(box.height)]).toEqual([30, 22]);
  await sun.click();
  const t = timeline(page);
  await expect(t.getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name: 'Full', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(t.getByRole('button', { name: /^Row 2 · / })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  const remove = strip.getByRole('button', { name: 'Remove sun.svg' });
  await remove.focus(); // × fades in on focus too; the drawer's return leaves the row under the sticky head
  await expect(remove).toHaveCSS('opacity', '1');
  await page.keyboard.press('Enter');
  await expect(strip).toHaveCount(0);
  await saved(page).not.toContain('sun.svg (timeline)');
});

test('holds and placeholders: added from the panel, a bar in the script, changed there, ✕ with Undo', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await toFull(page);
  await t.getByRole('button', { name: '+ Hold' }).click();
  await expect(t.getByRole('button', { name: /^Hold · 2 s/ })).toBeVisible();
  await saved(page).toContain('Timeline: then hold 2 s\n');
  await page.keyboard.press('Escape'); // back to the drawer, the hold still picked: its bar is in the script
  // The bar in the script opens the same editing.
  const bar = page.getByRole('button', { name: 'Hold after row 2, 2 seconds' });
  await expect(bar).toHaveAttribute('aria-expanded', 'true'); // picked on the timeline, so open here too
  await bar.click();
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  await bar.click();
  await page.locator('.bar').getByRole('button', { name: 'Longer' }).click();
  await expect(page.getByRole('button', { name: 'Hold after row 2, 2.5 seconds' })).toBeVisible();
  await saved(page).toContain('Timeline: then hold 2.5 s\n');
  // A placeholder after row 4, with its words.
  await t.getByRole('button', { name: /^Row 4 · / }).click();
  await toFull(page);
  await t.getByRole('button', { name: '+ Placeholder' }).click();
  await page.keyboard.press('Escape'); // the script's bars are behind Full
  await page.locator('.bar').last().getByLabel(/what goes here/).fill('Drone shot over a field');
  await saved(page).toContain('Timeline: then placeholder 3 s "Drone shot over a field"\n');
  // ✕ removes it at once; Undo puts it back.
  await page.getByRole('button', { name: 'Remove this placeholder' }).click();
  await expect(page.getByRole('button', { name: /^Placeholder after row 4/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByRole('button', { name: /^Placeholder after row 4/ })).toBeVisible();
});

test('the drawer starts folded, folds and unfolds, and is remembered', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('timeline-open')); // after beforeEach's: as for someone new
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  const bar = t.getByRole('button', { name: /^Timeline/ });
  // Folded: one slim bar at the bottom, with a strip of the blocks.
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  await expect(t.locator('.strip span').first()).toBeVisible();
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toHaveCount(0);
  // Scrolled to the end, it still sits on the window's bottom edge, with no gap below it (#187).
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(async () => Math.round((await t.boundingBox())!.y + (await t.boundingBox())!.height)).toBe(page.viewportSize()!.height);
  await bar.click();
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  // Open, it takes at most about half the screen.
  expect((await t.boundingBox())!.height).toBeLessThanOrEqual(page.viewportSize()!.height / 2 + 4);
  // Fold is the last control of the bar, right of zoom and View (SB-10, #238, SB-24), and folds and unfolds it too.
  const foldButton = t.getByRole('button', { name: 'Fold', exact: true });
  const zoomIn = (await t.getByRole('button', { name: 'Zoom in' }).boundingBox())!;
  const viewButton = (await t.getByRole('button', { name: /^View/ }).boundingBox())!;
  const fb = (await foldButton.boundingBox())!;
  expect(viewButton.x).toBeGreaterThan(zoomIn.x + zoomIn.width);
  expect(fb.x).toBeGreaterThan(viewButton.x + viewButton.width);
  // All on the bar's one line. Both read at once: the bar still rises while the drawer slides open.
  const lineGap = await t.evaluate((el) => {
    const middle = (sel: string) => { const r = el.querySelector(sel)!.getBoundingClientRect(); return r.top + r.height / 2; };
    return Math.abs(middle('[aria-label="Zoom in"]') - middle('.fold'));
  });
  expect(lineGap).toBeLessThan(4);
  expect(fb.x + fb.width).toBeGreaterThan((await t.boundingBox())!.x + (await t.boundingBox())!.width - 40);
  await foldButton.click();
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  await t.getByRole('button', { name: 'Unfold', exact: true }).click();
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
  // Opening the script again (from the list) keeps it open; folding is kept too.
  await page.getByRole('link', { name: 'Back to Video Scripts' }).click();
  await page.getByRole('link', { name: /How Photosynthesis Works/ }).click();
  await expect(timeline(page).getByRole('button', { name: /^Timeline/ })).toHaveAttribute('aria-expanded', 'true');
  await timeline(page).getByRole('button', { name: /^Timeline/ }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('timeline-open') ?? '')).toBe('');
});

test('with two rows, the drawer still sits on the window\'s bottom edge, folded or open, in Write and Review', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('timeline-open'));
  const short = '# Short\n\n## 1 <!-- id: s1 -->\nDialogue:\nOne two three.\n\n## 2 <!-- id: s2 -->\nDialogue:\nFour five six.\n';
  await setUp(page, '#/Short', { 'Short/script.md': short });
  const t = timeline(page);
  const bottom = async () => { const b = (await t.boundingBox())!; return Math.round(b.y + b.height); };
  const height = page.viewportSize()!.height;
  await expect.poll(bottom).toBe(height);
  // The room is only what the window has spare: the page doesn't scroll.
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= document.documentElement.clientHeight)).toBe(true);
  await t.getByRole('button', { name: /^Timeline/ }).click();
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await expect.poll(bottom).toBe(height);
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(t.getByTitle('Click a block to comment on its row')).toBeVisible();
  await expect.poll(bottom).toBe(height);
  // A long script needs no room: the drawer is stuck to the bottom and rests under the last row at the end.
  await page.getByRole('button', { name: /^Write/ }).click();
  for (let i = 0; i < 12; i++) await page.getByRole('button', { name: '+ Add row' }).click();
  await expect.poll(() => t.evaluate((el) => getComputedStyle(el).marginTop)).toBe('32px');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(bottom).toBe(height);
});

// Kiva's report (2026-12-13, the second time): with Comments open as the script opened, the panel, as tall as the
// window, made the page look full, and the drawer sat right under the rows of a short or empty script.
for (const [name, text] of [['an empty script', '# Empty\n'], ['two rows', '# Short\n\n## 1 <!-- id: s1 -->\nDialogue:\nOne two three.\n\n## 2 <!-- id: s2 -->\nDialogue:\nFour five six.\n']]) {
  test(`${name} with a side panel open from the start: the drawer still sits on the window's bottom edge, in Write and Review`, async ({ page }) => {
    await page.addInitScript(() => { localStorage.removeItem('timeline-open'); localStorage.setItem('planning-open', '1'); localStorage.setItem('side-tab', 'comments'); });
    await page.setViewportSize({ width: 1900, height: 900 });
    await setUp(page, '#/Short', { 'Short/script.md': text });
    const t = timeline(page);
    const bottom = async () => { const b = (await t.boundingBox())!; return Math.round(b.y + b.height); };
    await expect(page.getByRole('complementary', { name: 'Comments' })).toBeVisible();
    await expect.poll(bottom).toBe(900);
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= document.documentElement.clientHeight)).toBe(true);
    await t.getByRole('button', { name: /^Timeline/ }).click();
    await expect.poll(bottom).toBe(900);
    await page.getByRole('button', { name: /^Review/ }).click();
    await expect.poll(bottom).toBe(900);
    await page.getByRole('button', { name: /^Write/ }).click();
    await expect.poll(bottom).toBe(900);
    // The open drawer keeps half the screen in Write (Kiva's "Steady drawer", 2026-12-16): two rows and it may scroll.
    if (name === 'an empty script') expect(await page.evaluate(() => document.documentElement.scrollHeight <= document.documentElement.clientHeight)).toBe(true);
  });
}

test('folded, a push past the bottom unfolds it and scrolling up folds it; opened by hand, it stays (SB-5)', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('timeline-open')); // after beforeEach's: folded
  await setUp(page, '#/Episode%2003', files);
  const bar = timeline(page).getByRole('button', { name: /^Timeline/ });
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false'); // no "Reading the take…" lines to come or go (AP-75)
  await page.mouse.move(640, 300);
  // Reaching the bottom does nothing; a push past it unfolds the drawer.
  await page.mouse.wheel(0, 100000);
  // Pictures in the rows can still be loading and make the page taller after the wheel (seen in CI under load):
  // finish the way down with scrollTo, which is no wheel, so it never counts as a push.
  await expect.poll(() => page.evaluate(() => (scrollTo(0, document.documentElement.scrollHeight), innerHeight + scrollY >= document.documentElement.scrollHeight - 2))).toBe(true);
  await page.waitForTimeout(400); // a new push, not the same one going on
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  await page.mouse.wheel(0, 200);
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
  expect(await page.evaluate(() => localStorage.getItem('timeline-open'))).toBeNull(); // not remembered
  // Scrolling up folds it again.
  await page.waitForTimeout(300); // a new push, not the same one going on
  await page.mouse.wheel(0, -200);
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  // Opened with its bar, it stays open when scrolling up.
  await bar.click();
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
  await page.mouse.move(640, 200);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(300); // a window: it stays open
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
});

// KP-64: opened by a push past the bottom, then Full or Big preview picked: ArrowUp, PageUp or Home folded it while
// Full hides Fold, and only Esc or ` got out.
for (const layout of ['Full', 'Big preview']) test(`opened by scrolling, ${layout} doesn't fold with the up keys (KP-64)`, async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('timeline-open'));
  await setUp(page, '#/Episode%2003', files);
  const bar = timeline(page).getByRole('button', { name: /^Timeline/ });
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false');
  await page.mouse.move(640, 300);
  await expect.poll(() => page.evaluate(() => (scrollTo(0, document.documentElement.scrollHeight), innerHeight + scrollY >= document.documentElement.scrollHeight - 2))).toBe(true);
  await page.waitForTimeout(400); // a new push, not the same one going on
  await page.mouse.wheel(0, 200);
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
  const pick = timeline(page).getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name: 'Full', exact: true });
  await pickLayout(page, layout);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur?.());
  for (const key of ['ArrowUp', 'PageUp', 'Home']) await page.keyboard.press(key);
  await page.waitForTimeout(300); // a window: the keys' fold would have come by now
  await expect(pick).toHaveAttribute('aria-pressed', 'true');
  await expect(timeline(page)).not.toHaveClass(/folded/);
});

test('cut on a word: a click on a word starts the next picture there', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  const words = t.getByRole('group', { name: 'Cut on a word' });
  await toFull(page);
  await words.getByRole('button', { name: 'water,' }).click();
  await expect(words.getByRole('button', { name: 'water,' })).toHaveAttribute('aria-pressed', 'true');
  await saved(page).toContain('Timeline: place fills: assets/icons-ingredients.svg then assets/sun.svg at "water"\n');
  // Two pictures: one cut at most, so a click on another word moves it there (board 78).
  await words.getByRole('button', { name: 'carbon' }).click();
  await saved(page).toContain('Timeline: place fills: assets/icons-ingredients.svg then assets/sun.svg at "carbon"\n');
  await expect(words.getByRole('button', { name: 'water,' })).toHaveAttribute('aria-pressed', 'false');
  // The first word takes no cut: picture 1 already starts there.
  await expect(words.getByRole('button', { name: 'It', exact: true })).toBeDisabled();
  await words.getByRole('button', { name: 'carbon' }).click();
  await saved(page).not.toMatch(/cuts at| at "/);
  // Taken off, the word under the pointer shows no "a cut would go here" line until the pointer leaves it.
  const line = () => words.getByRole('button', { name: 'carbon' }).evaluate((b) => getComputedStyle(b, '::before').content);
  expect(await line()).toBe('none');
  await words.getByRole('button', { name: 'and' }).hover();
  await words.getByRole('button', { name: 'carbon' }).hover();
  expect(await line()).not.toBe('none');
});

test('cut on a repeated word: the cut stays on the one picked', async ({ page }) => {
  const twice = script.replace('It needs three simple ingredients: sunlight, water, and carbon dioxide.', 'It needs water, light and water, and carbon dioxide.');
  await setUp(page, '#/Episode%2003', { ...files, 'Episode 03/script.md': twice });
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  const words = t.getByRole('group', { name: 'Cut on a word' });
  await toFull(page);
  await words.getByRole('button', { name: 'water,' }).nth(1).click();
  await saved(page).toContain('Timeline: place fills: assets/icons-ingredients.svg then assets/sun.svg at "water and"\n');
  await expect(words.getByRole('button', { name: 'water,' }).nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(words.getByRole('button', { name: 'water,' }).first()).toHaveAttribute('aria-pressed', 'false');
});

// #335: Play from here lights only the playing row and block; the picked one comes back when it stops.
test('playing from a picked block lights only the playing row (#335)', async ({ page }) => {
  await fakeTake(page);
  await page.addInitScript(() => localStorage.setItem('prompter-speed', '60'));
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 1 · / }).click();
  await expect(page.locator('.row.lit')).toHaveCount(1);
  await expect(t.locator('.blk.on')).toHaveCount(1);
  await t.getByRole('button', { name: 'Play from here' }).click();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await expect(page.locator('.row.here')).toHaveCount(1);
  await expect(page.locator('.row.lit')).toHaveCount(0);
  await expect(t.locator('.blk.on')).toHaveCount(0);
  await expect(t.locator('.strip .on')).toHaveCount(0);
  // Paused (Esc, SB-25: no Stop), the pick lights up again; the panel stayed all along.
  await page.keyboard.press('Escape');
  await expect(page.locator('.row.lit')).toHaveCount(1);
  await expect(t.locator('.blk.on')).toHaveCount(1);
  await toFull(page);
  await expect(t.locator('.panel')).toBeVisible();
});

// AR-5c: a take's waveform comes from its JSON, so the timeline draws it without decoding the take: here the sound
// can't even be decoded.
test('a take is drawn from the waveform kept in its JSON, never decoded for it (AR-5c)', async ({ page }) => {
  const wave = Array.from({ length: 80 }, (_, i) => (i < 10 || i > 70 ? 2 : 300 + 200 * Math.sin(i / 4)) | 0);
  await setUp(page, '#/Episode%2003', {
    ...files,
    'Episode 03/voice/row-k3f9a.webm': 'not a sound',
    'Episode 03/voice/row-k3f9a.json': JSON.stringify({ by: 'Alex', at: 1, seconds: 2, text: 'x', from: 0.2, to: 1.8, gain: 1.2, ride: [1, 1, 1, 1], wave }),
  });
  const take = timeline(page).getByRole('img', { name: /^Take, / });
  await expect(take).toBeVisible();
  // Drawn though the sound can't be decoded: one bar every 3 px of its width (KP-36; the crop is in waveform.test.ts).
  const bars = async () => ((await take.locator('path').getAttribute('d')) ?? '').split('M').length - 1;
  await expect.poll(async () => (await bars()) > 0 && (await bars()) === Math.floor((await take.boundingBox())!.width / 3)).toBe(true);
});

// #226 (board 85): with the drawer open, the preview sits in it, right of the tracks.
test('playing: the preview sits in the open drawer beside the tracks, follows, a hold plays in silence', async ({ page }) => {
  await fakeTake(page);
  await page.addInitScript(() => localStorage.setItem('prompter-speed', '400'));
  await setUp(page, '#/Episode%2003', { ...files, 'Episode 03/script.md': script.replace('- assets/music-bed.mp3\n', '- assets/music-bed.mp3\n\nTimeline: then hold 1 s\n') });
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  const t = timeline(page);
  // The take shows as a waveform.
  await expect(t.getByRole('img', { name: /^Take, / })).toBeVisible();
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  await expect(t.getByRole('img', { name: /^Preview: Row 2/ })).toBeVisible();
  const p = (await page.locator('.preview').boundingBox())!, top = (await t.boundingBox())!, tracks = (await t.locator('.scroll').boundingBox())!;
  expect(p.y).toBeGreaterThanOrEqual(top.y);
  expect(p.y + p.height).toBeLessThanOrEqual(top.y + top.height);
  expect(p.x).toBeGreaterThanOrEqual(tracks.x + tracks.width);
  await expect(page.locator('.preview.docked')).toBeVisible();
  await expect(t.getByRole('img', { name: 'Preview: Hold' })).toBeVisible({ timeout: 10000 });
  await expect(page.locator('.bar.lit')).toBeVisible();
  await t.getByRole('button', { name: 'Make the preview big' }).click();
  await expect(page.locator('.preview.big')).toBeVisible();
  await expect(page.locator('.preview.docked')).toHaveCount(0);
  await page.keyboard.press('Escape'); // pauses it (if the last rows haven't already ended it)
  await expect(page.locator('.preview.big')).toBeVisible(); // SB-25: playing or not, the preview stays as it is
});

// #226 (board 85): big, the preview floats over the script; its bar moves it, its corner resizes it, and where it
// was left is kept in this browser. It never runs into the drawer or under the top bar.
test('big, the preview can be moved and resized, and is kept where it was left', async ({ page }) => {
  await fakeTake(page);
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  const t = timeline(page);
  await page.getByRole('button', { name: 'Play from row 1' }).click();
  await t.getByRole('button', { name: 'Make the preview big' }).click();
  await page.getByRole('button', { name: 'Pause the script' }).click();
  const preview = page.locator('.preview.big');
  const first = (await preview.boundingBox())!;
  // Resized by its corner, keeping its shape.
  const corner = (await preview.getByRole('button', { name: 'Resize the preview' }).boundingBox())!;
  await page.mouse.move(corner.x + 12, corner.y + 12);
  await page.mouse.down();
  await page.mouse.move(corner.x - 188, corner.y + 12, { steps: 5 });
  await page.mouse.up();
  const sized = (await preview.boundingBox())!;
  expect(Math.round(first.width - sized.width)).toBe(200);
  expect(sized.x).toBe(first.x);
  // Moved by its bar.
  const bar = (await preview.locator('.pbar').boundingBox())!;
  await page.mouse.move(bar.x + 60, bar.y + bar.height / 2);
  await page.mouse.down();
  await page.mouse.move(bar.x - 140, bar.y + bar.height / 2 + 60, { steps: 5 });
  await page.mouse.up();
  const moved = (await preview.boundingBox())!;
  expect(Math.round(moved.x - sized.x)).toBe(-200);
  expect(Math.round(moved.y - sized.y)).toBe(60);
  // Dragged far down, it stops above the drawer.
  await page.mouse.move(moved.x + 60, moved.y + 20);
  await page.mouse.down();
  await page.mouse.move(moved.x + 60, moved.y + 2000, { steps: 5 });
  await page.mouse.up();
  const low = (await preview.boundingBox())!;
  expect(low.y + low.height).toBeLessThanOrEqual((await t.boundingBox())!.y);
  // Kept: after a reload, played again and made big, it is where it was left.
  const kept = JSON.parse(await page.evaluate(() => localStorage.getItem('timeline-preview-wide') ?? ''));
  expect(kept.w).toBe(Math.round(sized.width));
  await page.keyboard.press('Escape');
  // SB-25: big is remembered too, and shows without playing.
  await page.reload();
  await expect(timeline(page).getByRole('button', { name: 'Make the preview small' })).toBeVisible();
  const again = (await page.locator('.preview.big').boundingBox())!;
  expect([Math.round(again.x), Math.round(again.y), Math.round(again.width)]).toEqual([Math.round(low.x), Math.round(low.y), Math.round(low.width)]);
  // From the keyboard too: the grip's arrows move it.
  await page.getByRole('button', { name: 'Move the preview' }).press('ArrowLeft');
  await expect.poll(async () => Math.round((await page.locator('.preview.big').boundingBox())!.x)).toBe(Math.round(again.x) - 20);
  await page.keyboard.press('Escape');
});

// #251 (board 84): while a row is recorded, its take on the timeline is red and grows, pushing the rows after it right.
test('recording: the take shows red on the timeline and grows, pushing the next rows right', async ({ page }) => {
  await fakeTake(page);
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  const row3 = t.getByRole('button', { name: /^Row 3 · / });
  await expect(row3).toBeVisible();
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  const rec = t.locator('.vo.rec');
  await expect(rec.getByRole('img', { name: /^Recording, / })).toBeVisible();
  expect(await rec.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(180, 35, 24)');
  const left = async () => (await row3.boundingBox())!.x;
  const before = await left(); // row 2 starts at nothing, then lasts as long as it has been recording
  // It doesn't grow while getting ready (the ring before ■): row 3 stays put, sampled while the ring still shows.
  const ready = await page.evaluate(() => new Promise<number[]>((done) => {
    const xs: number[] = [];
    const look = () => {
      if (!document.querySelector('.mic.cue')) return done(xs);
      xs.push(document.querySelector<HTMLElement>('.blk[aria-label^="Row 3 · "]')!.getBoundingClientRect().x);
      requestAnimationFrame(look);
    };
    look();
  }));
  expect(ready.length).toBeGreaterThan(0);
  expect(Math.max(...ready) - Math.min(...ready)).toBeLessThan(1);
  // Then it grows at the scale the timeline had (the tracks widen): row 1 keeps its width, rather than everything
  // shrinking a little on every tick (it grew in steps and the timeline twitched).
  const row1 = t.getByRole('button', { name: /^Row 1 · / });
  const width = (await row1.boundingBox())!.width;
  await expect.poll(left, { timeout: 10000 }).toBeGreaterThan(before + 20);
  expect(Math.abs((await row1.boundingBox())!.width - width)).toBeLessThan(0.5);
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  await expect(t.locator('.vo.rec')).toHaveCount(0);
  await expect(t.getByRole('img', { name: /^Take, / })).toBeVisible();
});

// #260: a cut swapped the picture for a new <img>, which the browser showed only once decoded: a flicker of black.
// Now the old shot stays until the next one is decoded: on every frame from the first picture to the end of the
// row, a decoded (data-ready) picture is on show (PB-11: on the stage's canvas, `data-drawn`). Folded, as the drawer starts, the pictures are made only once
// playing starts.
test('playing: a cut in a sequence keeps a decoded picture on show', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '0'));
  await fakeTake(page);
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  await page.evaluate(() => {
    const w = window as unknown as { seen: string[]; gaps: string[] };
    w.seen = []; w.gaps = [];
    const look = () => {
      const tag = document.querySelector('.preview .tag')?.textContent ?? '';
      if (/^Row 2/.test(tag)) {
        const on = !!document.querySelector('.preview [data-ready] [data-drawn]');
        if (on && !w.seen.includes(tag)) w.seen.push(tag);
        if (!on && w.seen.length) w.gaps.push(tag);
      }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  await expect(timeline(page).getByRole('img', { name: 'Preview: Row 2 · 2 of 2' })).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(300); // a window: the frames after the cut are watched
  await page.keyboard.press('Escape');
  const { seen, gaps } = await page.evaluate(() => { const w = window as unknown as { seen: string[]; gaps: string[] }; return { seen: w.seen, gaps: w.gaps }; });
  expect(seen).toEqual(['Row 2 · 1 of 2', 'Row 2 · 2 of 2']);
  expect(gaps).toEqual([]);
});

// PB-1: the shot after the one on show is made ready under it, so its cut shows on the frame it is due: before the
// cut it is already there (decoded, not data-ready), and the "preview: cut" sensor reads it as made ready ahead, on
// time. The clock is read every frame, not on the player's 100 ms tick.
test('playing: the next shot is made ready under the one on show and cuts in on time', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sensors', 'on'));
  await fakeTake(page);
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  // Paused on row 2's first shot, two layers: the shot on show and the next one, ready beneath it (on the stage's
  // canvas, PB-11). Looked at paused: playing, the shot is gone in under a second.
  await timeline(page).getByRole('button', { name: /^Row 2 · / }).click();
  const preview = timeline(page).locator('.preview');
  await expect(timeline(page).getByRole('img', { name: 'Preview: Row 2 · 1 of 2' })).toBeVisible();
  await expect(preview.locator('.layer')).toHaveCount(2);
  await expect(preview.locator('.layer:not([data-ready]) .pic[data-drawn]')).toHaveCount(1);
  await timeline(page).getByRole('button', { name: 'Play from here' }).click();
  await expect(timeline(page).getByRole('img', { name: 'Preview: Row 2 · 2 of 2' })).toBeVisible({ timeout: 10000 });
  await page.keyboard.press('Escape');
  const cuts = await page.evaluate(() => (window as unknown as { sensors: { readings(): { name: string; ms: number; data?: { ahead?: boolean } }[] } })
    .sensors.readings().filter((r) => r.name === 'preview: cut'));
  const ahead = cuts.filter((r) => r.data?.ahead);
  expect(ahead.length).toBeGreaterThan(0);
  for (const r of ahead) expect(r.ms).toBeLessThan(50);
});

// PB-3 (Kiva's pick): a cut is a one-frame blend. The new shot fades in over 33 ms while the one before stays beneath
// it, then the one before goes.
test('playing: a cut blends the new shot in over one frame, the old one beneath it', async ({ page }) => {
  await fakeTake(page);
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  await page.evaluate(() => {
    const w = window as unknown as { under: boolean; mixes: number[] };
    w.under = false; w.mixes = [];
    const look = () => {
      const shown = [...document.querySelectorAll('.preview .layer[data-ready]')];
      if (shown.length > 1) w.under = true; // the shot before still there, under the new one
      const tag = document.querySelector('.preview .tag')?.textContent ?? '';
      // How far the stage had the new shot blended in, each frame of the cut (PB-11: the canvas draws the blend).
      if (tag.includes('2 of 2')) w.mixes.push(Number((document.querySelector('.preview canvas.stage') as HTMLElement).dataset.mix));
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  await expect(timeline(page).getByRole('img', { name: 'Preview: Row 2 · 2 of 2' })).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(200); // the blend's 33 ms, with room
  await page.keyboard.press('Escape');
  const { under, mixes } = await page.evaluate(() => { const w = window as unknown as { under: boolean; mixes: number[] }; return { under: w.under, mixes: w.mixes }; });
  expect(under).toBe(true);
  // Counted as drawings, not frames: a busy page skips the stage's drawing on some frames, and the same part-way mix
  // then read on two or three frames running (4 reads of it once, at 10 workers, 2026-12-18).
  const part = new Set(mixes.filter((m) => m > 0 && m < 1));
  expect(part.size).toBeGreaterThan(0); // partly in on its first drawing...
  expect(part.size).toBeLessThanOrEqual(3); // ...and whole within the 33 ms
  expect(mixes.at(-1)).toBe(1);
  await expect(timeline(page).locator('.preview .layer[data-ready]')).toHaveCount(1); // then the one before goes
  // And a picture is really on screen: paused on row 2's first, its own colour (icons-ingredients.svg) is there.
  await timeline(page).getByRole('button', { name: /^Row 2 · / }).click();
  await expect(timeline(page).getByRole('img', { name: 'Preview: Row 2 · 1 of 2' })).toBeVisible();
  const off = async () => {
    const [[r, g, b]] = await colourAt(page, timeline(page).locator('.preview .screen'), [[0.5, 0.6]]);
    return Math.abs(r - 0x2b) + Math.abs(g - 0x67) + Math.abs(b - 0xa8);
  };
  await expect.poll(off).toBeLessThan(12);
});

test('upright and big, the preview stays between the top bar and the drawer in a short window', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 });
  await fakeTake(page);
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  const t = timeline(page);
  await openView(page);
  await t.getByRole('button', { name: 'Upright' }).click();
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  await t.getByRole('button', { name: 'Make the preview big' }).click();
  await expect(page.locator('.preview.upright.big')).toBeVisible();
  const p = (await page.locator('.preview').boundingBox())!, head = (await page.locator('header').first().boundingBox())!;
  expect(p.y).toBeGreaterThanOrEqual(head.y + head.height);
  expect(p.y + p.height).toBeLessThanOrEqual((await t.boundingBox())!.y);
  await page.keyboard.press('Escape');
});

test('folded while playing: the strip shows the playhead, the preview sits above the bar, and it can unfold', async ({ page }) => {
  await fakeTake(page);
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  const t = timeline(page);
  const bar = t.getByRole('button', { name: /^Timeline/ });
  await bar.click();
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  await expect(t.locator('.body')).toHaveCount(0); // folded all the way (its slide out over)
  await page.getByRole('button', { name: 'Play from row 1' }).click();
  await expect(t.locator('.foldbar .strip .head')).toBeVisible();
  const preview = t.getByRole('img', { name: /^Preview: / });
  await expect(preview).toBeInViewport();
  const p = await preview.boundingBox(), top = await t.boundingBox();
  expect(p!.y + p!.height).toBeLessThanOrEqual(top!.y);
  // Unfolds while playing: the tracks, with the playhead (no block picked, so no panel).
  await bar.click();
  await expect(t.locator('.tracks .head')).toBeVisible();
  await expect(t.locator('.panel')).toHaveCount(0);
  await page.keyboard.press('Escape');
});

// SB-28 (Kiva, 2026-12-10): folded, a drag along the strip moves the playhead and brings its row into view; a plain
// click still opens the drawer; ← → on the bar step a block; playing, it plays on from where it's dropped.
test('folded, a drag along the strip moves the playhead and the script; a click still opens (SB-28)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  const bar = t.getByRole('button', { name: /^Timeline/ });
  await bar.click();
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  await expect(t.locator('.body')).toHaveCount(0);
  const reach = t.locator('.foldbar .reach'), label = t.locator('.foldbar .at');
  const drag = async (from: number, to: number) => {
    const r = (await reach.boundingBox())!, y = r.y + r.height / 2;
    await page.mouse.move(r.x + r.width * from, y);
    await page.mouse.down();
    await page.mouse.move(r.x + r.width * to, y, { steps: 6 });
  };
  // Hovering says where the pointer is; nothing moves yet.
  await reach.hover();
  await expect(label).toHaveText(/^\d+:\d\d · row \d+$/);
  await expect(page.locator('.row.here')).toHaveCount(0);
  // Dragged: the label follows, and the preview shows above the bar. Let go: the playhead waits there, paused, its
  // row in view, and the drawer is still folded.
  await drag(0.1, 0.8);
  await expect(t.getByRole('img', { name: /^Preview: / })).toBeVisible();
  const row = Number((await label.innerText()).match(/row (\d+)/)![1]);
  expect(row).toBeGreaterThan(2);
  await page.mouse.up();
  await expect(page.locator('.row.here').getByLabel(`Dialogue, row ${row}`)).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  await expect(t.locator('.foldbar .strip .head')).toBeVisible();
  // ← on the bar steps back a block.
  await bar.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.row.here').getByLabel(`Dialogue, row ${row}`)).toHaveCount(0);
  await expect(page.locator('.row.here')).toHaveCount(1);
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  // Playing, a drag plays on from where it is dropped.
  await page.keyboard.press(' ');
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await drag(0.5, 0.05);
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible(); // held: paused
  await page.mouse.up();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 1')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  // A plain click on the strip still opens the drawer.
  await reach.click();
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
});

// RL-3a: the drawer folding or opening mid-drag (here the tour; SB-5's push and scroll-up fold it the same way) ends
// the drag where it was, as a let-go would: nothing stays held.
test('the drawer folding or opening during a playhead drag ends the drag there (RL-3a)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', ''));
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  const bar = t.getByRole('button', { name: /^Timeline/ });
  const tour = (open: boolean) => page.evaluate((o) => dispatchEvent(new CustomEvent('tour-drawer', { detail: o })), open);
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  // Open: the ruler pressed at row 4 and held, then the drawer folds.
  await tour(true);
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
  // Pressed once the drawer has slid open and the zoom fitted: hover waits for the ruler to stand still, in view.
  const rulerEl = t.locator('.ruler');
  await rulerEl.hover();
  const ruler = (await rulerEl.boundingBox())!, block = (await t.getByRole('button', { name: /^Row 4 · / }).boundingBox())!;
  await rulerEl.hover({ position: { x: block.x + block.width / 2 - ruler.x, y: ruler.height / 2 } });
  await page.mouse.down();
  await expect(t.locator('.grip.held')).toHaveCount(1);
  await tour(false);
  await expect(t.locator('.body')).toHaveCount(0); // gone, and the ruler with it, before the let-go
  await page.mouse.up();
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 4')).toBeVisible();
  await tour(true);
  await expect(t.locator('.grip')).toHaveCount(1);
  await expect(t.locator('.grip.held')).toHaveCount(0);
  // Folded: a drag along the strip, then the drawer opens under it.
  await tour(false);
  await expect(bar).toHaveAttribute('aria-expanded', 'false');
  const reach = t.locator('.foldbar .reach');
  await reach.hover(); // waits for the strip to stop sliding as the drawer folds; measured mid-slide it missed ~1 in 20
  const r = (await reach.boundingBox())!, y = r.y + r.height / 2;
  await page.mouse.move(r.x + r.width * 0.05, y);
  await page.mouse.down();
  await page.mouse.move(r.x + r.width * 0.6, y, { steps: 6 });
  await expect(t.locator('.foldbar .at')).toBeVisible();
  const label = await t.locator('.foldbar .at').innerText();
  await tour(true);
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
  await page.waitForTimeout(100); // a window: the let-go comes a while after, over the bar
  await page.mouse.up();
  await expect(t.locator('.grip')).toHaveCount(1);
  await expect(t.locator('.grip.held')).toHaveCount(0);
  await page.waitForTimeout(300); // a window: the let-go's click doesn't fold it again
  await expect(bar).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.row.here').getByLabel(`Dialogue, row ${label.match(/row (\d+)/)![1]}`)).toBeVisible();
  // Folded again, the strip's label isn't left where the pointer was.
  await page.mouse.move(0, 0);
  await tour(false);
  await expect(t.locator('.foldbar .reach')).toBeVisible();
  await expect(t.locator('.foldbar .at')).toHaveCount(0);
  await tour(true);
  // Not held: the playhead's arrows move it again.
  const time = t.locator('.pbar span');
  const was = await time.textContent();
  await t.locator('.grip').focus();
  await page.keyboard.press('Home');
  await expect(time).not.toHaveText(was!);
});

// #207 (board 80): playing, the playhead's dot can be dragged: held, it pauses (the preview shows what's under it);
// let go, it plays from there. A press on the ruler grabs it too; at the tracks' edge they scroll; playing, they
// keep the playhead in view. The dot sits above the ruler's times.
test('playing: the playhead drags to another place and plays from there (#207)', async ({ page }) => {
  await fakeTake(page);
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  const t = timeline(page);
  await page.getByRole('button', { name: 'Play from row 1' }).click();
  const dot = t.getByRole('button', { name: /^Playhead at / });
  await expect(dot).toBeVisible();
  expect(await t.locator('.ruler').evaluate((ruler) => {
    const dotBottom = ruler.parentElement!.querySelector('.grip')!.getBoundingClientRect().top + 4 + 14;
    return Math.min(...[...ruler.children].map((s) => s.getBoundingClientRect().top)) - dotBottom;
  })).toBeGreaterThanOrEqual(0);
  const time = t.locator('.pbar span');
  const d = (await dot.boundingBox())!, y = d.y + d.height / 2;
  const row4 = (await t.getByRole('button', { name: /^Row 4 · / }).boundingBox())!;
  await page.mouse.move(d.x + d.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(row4.x + row4.width / 2, y, { steps: 5 });
  await expect(t.getByRole('img', { name: /^Preview: Row 4/ })).toBeVisible();
  const held = await time.textContent();
  await page.waitForTimeout(1200); // a window: the clock stands while held
  expect(await time.textContent()).toBe(held); // paused while held
  await page.mouse.up();
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 4')).toBeVisible();
  await expect(time).not.toHaveText(held!); // playing from there
  // A press on the ruler takes the playhead there.
  const row2 = (await t.getByRole('button', { name: /^Row 2 · / }).boundingBox())!;
  await page.mouse.move(row2.x + row2.width / 2, y);
  await page.mouse.down();
  await expect(t.getByRole('img', { name: /^Preview: Row 2/ })).toBeVisible();
  await page.mouse.up();
  // Zoomed in, the tracks keep the playhead in view; dragged to the right edge, they scroll that way.
  await t.getByRole('button', { name: 'Zoom in' }).click();
  await t.getByRole('button', { name: 'Zoom in' }).click();
  const scroll = t.locator('.scroll');
  const box = (await scroll.boundingBox())!;
  await expect.poll(async () => { const g = (await dot.boundingBox())!; return g.x >= box.x && g.x + g.width / 2 <= box.x + box.width; }).toBe(true);
  const g = (await dot.boundingBox())!;
  const left = await scroll.evaluate((el) => el.scrollLeft);
  await page.mouse.move(g.x + g.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 4, y, { steps: 5 });
  await expect.poll(() => scroll.evaluate((el) => el.scrollLeft)).toBeGreaterThan(left + 100);
  await page.mouse.up();
  await expect.poll(async () => { const h = (await dot.boundingBox())!; return h.x >= box.x && h.x + h.width / 2 <= box.x + box.width; }).toBe(true);
  // From the keyboard, → jumps 5 s on.
  const seconds = async () => { const [m, s] = (await time.textContent())!.split(' / ')[0].split(':').map(Number); return m * 60 + s; };
  const was = await seconds();
  await dot.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(seconds).toBeGreaterThanOrEqual(was + 4);
  await expect.poll(async () => { const h = (await dot.boundingBox())!; return h.x >= box.x && h.x + h.width / 2 <= box.x + box.width; }).toBe(true);
  await page.screenshot({ path: 'test-results/playhead.png' });
  // The browser scrolls for a wheel before the page hears it, and the player's 10 ms tick can come in between: the
  // follow mustn't pull the tracks back before the wheel arrives (CI: 899 for 0, one run in about 50 under load).
  expect(await scroll.evaluate(async (el) => {
    el.scrollLeft = 100;
    await new Promise((r) => setTimeout(r, 30));
    const kept = el.scrollLeft;
    el.dispatchEvent(new WheelEvent('wheel', { deltaX: -100 }));
    return kept;
  })).toBe(100);
  await page.waitForTimeout(1000); // a window: the follow doesn't pull it back
  expect(await scroll.evaluate((el) => el.scrollLeft)).toBe(100);
  // Scrolled by hand, the tracks stay where they were put for a few seconds.
  await page.mouse.move(box.x + 50, box.y + box.height / 2);
  await page.mouse.wheel(-5000, 0);
  await expect.poll(() => scroll.evaluate((el) => el.scrollLeft)).toBe(0);
  await page.waitForTimeout(1000); // a window: the tracks stay where they were put
  expect(await scroll.evaluate((el) => el.scrollLeft)).toBe(0);
  await page.keyboard.press('Escape');
  await expect(dot).toBeVisible(); // paused, the playhead stays (SB-25)
});

// AU-13 (one player): the playhead keeps playing or paused when it's moved, and can be put down before playing; the
// preview has its own ▶ / ❚❚.
test('the playhead keeps playing or paused when moved, and can be set before playing (AU-13)', async ({ page }) => {
  await fakeTake(page);
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  // The take is in (Play the script shows without one since SB-22): until then row 2 keeps its recorded length (FX-3),
  // so blocks measured earlier move under the click.
  await expect(page.getByRole('button', { name: 'Play row 2' })).toBeVisible();
  const t = timeline(page);
  // Stopped: a press on the ruler puts the playhead there, paused.
  // Measured each time: the docked preview narrows the tracks once there's a playhead.
  const at = async (row: number) => {
    const ruler = (await t.locator('.ruler').boundingBox())!, block = (await t.getByRole('button', { name: new RegExp(`^Row ${row} · `) }).boundingBox())!;
    await page.mouse.click(block.x + block.width / 2, ruler.y + ruler.height / 2);
  };
  await at(4);
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 4')).toBeVisible();
  // Paused, dropped elsewhere: still paused.
  await at(2);
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 2')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
  // The preview's ▶ plays, ❚❚ pauses.
  await t.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  // Playing, dropped elsewhere: plays on from there.
  await at(4);
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 4')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await t.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
  await page.keyboard.press('Escape');
});

// The mute button (the user's ask, 2026-12-16: on the preview's bar only, all sound): the takes' players go silent,
// the clock plays on, and it is kept for the next visit.
test('the preview\'s speaker mutes the script and stays muted after a reload', async ({ page }) => {
  await fakeTake(page);
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  const t = timeline(page);
  // The takes' two players (Editor.svelte, the page's only <audio> here), sound on (false) or muted (true).
  const takes = () => page.evaluate(() => [...document.querySelectorAll('audio')].map((a) => a.muted).join());
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  await expect.poll(takes).toBe('false,false');
  await t.getByRole('button', { name: 'Mute', exact: true }).click();
  await expect(t.getByRole('button', { name: 'Sound on' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(takes).toBe('true,true');
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible(); // still playing
  expect(await page.evaluate(() => localStorage.getItem('play-muted'))).toBe('1');
  await page.keyboard.press('Escape');
  await page.reload();
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  await expect(t.getByRole('button', { name: 'Sound on' })).toBeVisible();
  await expect.poll(takes).toBe('true,true');
  await t.getByRole('button', { name: 'Sound on' }).click();
  await expect.poll(takes).toBe('false,false');
  expect(await page.evaluate(() => localStorage.getItem('play-muted'))).toBeFalsy();
});

// #225 (board 80): ✕ closes the preview; it stays closed while playing, in this browser, until Show preview.
test('the preview closes with ✕ and stays closed until Show preview', async ({ page }) => {
  await fakeTake(page);
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  const t = timeline(page);
  await page.getByRole('button', { name: 'Play from row 1' }).click();
  const preview = t.getByRole('img', { name: /^Preview: / });
  await expect(preview).toBeVisible();
  await expect(t.getByRole('button', { name: 'Show preview' })).toHaveCount(0);
  await t.getByRole('button', { name: 'Close the preview' }).click();
  await expect(preview).toHaveCount(0);
  await page.keyboard.press('Escape');
  // Paused, and after a reload (stopped), it stays closed; Show preview is there whenever it is closed (SB-25).
  await expect(t.getByRole('button', { name: 'Show preview' })).toBeVisible();
  await page.reload();
  await expect(t.getByRole('button', { name: 'Show preview' })).toBeVisible();
  await expect(preview).toHaveCount(0);
  // #333: styled like Fold, blue text with a picture icon, no box.
  const look = (sel: string) => t.locator(sel).evaluate((e) => {
    const c = getComputedStyle(e);
    return { color: c.color, background: c.backgroundColor, border: c.borderTopWidth, size: c.fontSize };
  });
  expect(await look('button.show')).toEqual(await look('button.fold'));
  await expect(t.locator('button.show svg')).toBeVisible();
  await t.getByRole('button', { name: 'Show preview' }).click();
  await expect(preview).toBeVisible();
  await expect(t.getByRole('button', { name: 'Show preview' })).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('timeline-preview'))).toBe('');
  await page.keyboard.press('Escape');
});

test('in Review the timeline is read only, and a click on a block comments on its row', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { ...files, 'Episode 03/script.md': script.replace('- assets/music-bed.mp3\n', '- assets/music-bed.mp3\n\nTimeline: then hold 1 s\n') });
  await page.getByRole('button', { name: /^Review/ }).click();
  const t = timeline(page);
  await expect(t.getByTitle('Click a block to comment on its row')).toBeVisible();
  // A hold comments on the row before it; no panel opens.
  await t.getByRole('button', { name: /^Hold · / }).click();
  await expect(t.locator('.panel')).toHaveCount(0);
  const form = page.getByRole('form', { name: 'New comment' });
  await expect(form).toContainText('Comment on row 2, on the timeline');
  await form.getByLabel('Comment', { exact: true }).fill('Hold this a bit longer?');
  await form.getByRole('button', { name: 'Add comment' }).click();
  await expect(page.getByRole('article', { name: 'Comment by Sam' })).toContainText('Sam · row 2, on the timeline');
  expect(await readJsonFiles(page, 'Episode 03/.studio/comments')).toMatchObject([{ kind: 'comment', row: 'p8x2m', on: 'timeline', quote: '' }]);
});

test('a clip longer than its row stops at its end, or runs on under the next row, or the row waits (SB-20, SB-21, SB-29)', async ({ page }) => {
  const clip = await webm(page, 3000);
  const two = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nLook.\n\nFiles:\n- assets/clip.webm\n\n## 2 <!-- id: b -->\nDialogue:\nA leaf, close up, with the light coming through it from behind.\n\nFiles:\n- assets/leaf.svg\n';
  await setUp(page, '#/Clip', { 'Clip/script.md': two, 'Clip/assets/clip.webm': clip, 'Clip/assets/leaf.svg': svg('#2f7d32') });
  const t = timeline(page);
  const file = () => expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 });
  // SB-29 (Kiva, 2026-12-14): by default it stops at the row's end, a cut (SW-2: drawn as a stitch's thread), no tail.
  const bar = t.getByRole('button', { name: /^Row 1’s clip: / });
  await expect(bar).toHaveAccessibleName(/^Row 1’s clip: cut, [\d.]+ s past the row$/);
  await expect(bar).toContainText(/cut · [\d.]+ s/);
  await expect(t.locator('.blocks .cut')).toHaveCount(1);
  await expect(t.locator('.blocks [data-ready="stops"]')).toHaveCount(1);
  await expect(t.locator('.tail')).toHaveCount(0);
  await t.getByRole('button', { name: /^Row 1 · / }).click();
  const choice = t.getByRole('group', { name: 'The clip is longer than the row' });
  await toFull(page);
  await expect(choice).toContainText(/clip\.webm is [\d.]+ s longer than this row/);
  await expect(choice.getByRole('button', { name: 'Stop at the row’s end' })).toHaveAttribute('aria-pressed', 'true');
  // A click on the bar offers the three choices there. Run on: written, and drawn on row 1's own tile, its bar
  // running past the tile over a faded tail joined to the tile (SB-29: no seam, one outline round both), and row 2's
  // number moves to where its own picture starts.
  await bar.click();
  const menu = page.getByRole('menu', { name: 'Row 1’s clip' });
  await expect(menu.getByRole('menuitemradio', { name: 'Stop at the row’s end' })).toHaveAttribute('aria-checked', 'true');
  await menu.getByRole('menuitemradio', { name: 'Run on under the next row' }).click();
  await expect(menu).toHaveCount(0);
  await file().toContain('Timeline: clip runs');
  await expect(bar).toHaveAccessibleName(/^Row 1’s clip: under next, [\d.]+ s past the row$/);
  await expect(t.locator('.tail')).toHaveCount(1);
  await expect(t.locator('.blocks .cut')).toHaveCount(0);
  const tile1 = t.getByRole('button', { name: /^Row 1 · / });
  const tile2 = t.getByRole('button', { name: /^Row 2 · / });
  const [row1, row2, box, tail, whole, n2] = await Promise.all([tile1, tile2, bar, t.locator('.tail'), t.locator('.whole'), tile2.locator('.n')].map((l) => l.boundingBox()));
  expect(box!.x).toBeLessThan(row1!.x + 10); // the bar starts on row 1's tile…
  expect(box!.x + box!.width).toBeGreaterThan(row2!.x + 5); // …and ends over row 2's start
  expect(tail!.x).toBeLessThan(row1!.x + row1!.width - 3); // the tail reaches back over the seam onto row 1's tile
  expect(tail!.height).toBeGreaterThan(row1!.height - 4); // full height, like the tile
  expect(whole!.x).toBeLessThan(row1!.x + 3); // one outline from the clip's start…
  expect(Math.abs(whole!.x + whole!.width - (tail!.x + tail!.width))).toBeLessThan(3); // …to the tail's end
  expect(n2!.x).toBeGreaterThan(tail!.x + tail!.width - 1); // row 2's number where its own picture starts
  // The row waits: its tile carries on, in silence; no tail.
  await bar.click();
  await menu.getByRole('menuitemradio', { name: 'The row waits for it' }).click();
  await file().toContain('Timeline: clip waits');
  await expect(bar).toHaveAccessibleName(/^Row 1’s clip: waits, /);
  await expect(t.getByRole('button', { name: /^Row 1 waits · its clip plays on/ })).toBeVisible();
  await expect(t.locator('.tail')).toHaveCount(0);
  await expect(t.locator('.blocks [data-ready="waits"]')).toHaveCount(1); // SW-2: a thread where the row now ends
  await expect(choice.getByRole('button', { name: 'The row waits for it' })).toHaveAttribute('aria-pressed', 'true');
  // SW-2: the row's clip's end line, the ready-mades in the mock-up's order.
  await expect(choice.getByRole('button')).toHaveText(['Stop at the row’s end', 'Run on under the next row', 'The row waits for it']);
  // Clicking the waiting part picks row 1, whose choice it is.
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await expect(t.locator('.panel strong')).toHaveText(/^Row 2 · /);
  await t.getByRole('button', { name: /^Row 1 waits/ }).click();
  await expect(t.locator('.panel strong')).toHaveText(/^Row 1 · /);
  // Escape closes the menu without a change; back to the default from the panel: no line at all, a cut.
  await bar.click();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await choice.getByRole('button', { name: 'Stop at the row’s end' }).click();
  await file().not.toContain('Timeline:');
  await expect(t.getByRole('button', { name: /^Row 1 waits/ })).toHaveCount(0);
  await expect(bar).toContainText(/cut · [\d.]+ s/);
  await expect(t.locator('.blocks .cut')).toHaveCount(1);
});

// Kiva (2026-12-10): a clip that ends before its row's line is marked where it ends: a line, a box, the held part.
test('a clip that ends before its line is marked where it ends; a click on the held part picks the row, on the box offers Repeat', async ({ page }) => {
  const clip = await webm(page, 1000);
  const two = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nA leaf, close up, with the light coming through it from behind, read slowly.\n\nFiles:\n- assets/clip.webm\n\n## 2 <!-- id: b -->\nDialogue:\nA leaf.\n\nFiles:\n- assets/leaf.svg\n';
  await setUp(page, '#/Clip', { 'Clip/script.md': two, 'Clip/assets/clip.webm': clip, 'Clip/assets/leaf.svg': svg('#2f7d32') });
  const t = timeline(page);
  const mark = t.getByRole('button', { name: /^Row 1’s clip ends [\d.]+ s before its line$/ }); // AS-21: a menu, Hold or Repeat
  await expect(mark).toContainText(/ends · [\d.]+ s early/);
  await expect(t.getByRole('button', { name: /^Row 1’s clip: / })).toHaveCount(0); // not a long clip: no bar
  const [row1, line, held] = [await t.getByRole('button', { name: /^Row 1 · / }).boundingBox(), await t.locator('.line').boundingBox(), await t.locator('.held').boundingBox()];
  expect(line!.x).toBeGreaterThan(row1!.x + 5); // on row 1's tile, short of its end…
  expect(line!.x).toBeLessThan(row1!.x + row1!.width - 5);
  expect(held!.x + held!.width).toBeCloseTo(row1!.x + row1!.width, -1); // …and held to the end of its turn
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  const hatch = t.locator('.held');
  await hatch.scrollIntoViewIfNeeded(); // picking row 2 may scroll the tracks
  const box = (await hatch.boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + 6); // the held part is only a picture: the tile under it hears it
  await toFull(page);
  await expect(t.locator('.panel strong')).toHaveText(/^Row 1 · /);
  await mark.click();
  await expect(page.getByRole('menuitemradio', { name: 'Hold the last frame' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('menuitemradio', { name: 'Repeat' })).toHaveAttribute('aria-checked', 'false');
});

// PB-14 (Kiva's reading, 2026-12-10): at a cut the clip going out was handed the new shot's time and sought for
// nothing, just as the new one started; and a clip that had run out while its row went on was sought on every frame.
test('playing: a clip that has run out is never sought again, at its cut or before it', async ({ page }) => {
  const [a, b] = [await webm(page, 1000), await webm(page, 1000, true)];
  const two = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nA leaf, close up, with the light coming through it from behind, read slowly.\n\nFiles:\n- assets/a.webm\n\n## 2 <!-- id: b -->\nDialogue:\nThe same leaf again, from the other side, read slowly and with care.\n\nFiles:\n- assets/b.webm\n';
  await page.addInitScript(() => {
    const w = window as unknown as { sought: string[]; ended: string[] };
    [w.sought, w.ended] = [[], []];
    const time = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'currentTime')!;
    Object.defineProperty(HTMLMediaElement.prototype, 'currentTime', { get() { return time.get!.call(this); }, set(v) { w.sought.push(this.src); time.set!.call(this, v); } });
    document.addEventListener('ended', (e) => w.ended.push((e.target as HTMLMediaElement).src), true);
  });
  await setUp(page, '#/Clip', { 'Clip/script.md': two, 'Clip/assets/a.webm': a, 'Clip/assets/b.webm': b });
  await page.getByRole('button', { name: 'Play from row 1' }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { ended: string[] }).ended.length), { timeout: 15000 }).toBeGreaterThan(0);
  const first = await page.evaluate(() => {
    const w = window as unknown as { sought: string[]; ended: string[] };
    w.sought = [];
    return w.ended[0];
  });
  // Past the cut: row 2's clip has run out too, and its row goes on.
  await expect.poll(() => page.evaluate(() => (window as unknown as { ended: string[] }).ended.length), { timeout: 15000 }).toBeGreaterThan(1);
  await page.waitForTimeout(300); // a window: the row goes on past the cut
  await page.keyboard.press('Escape');
  const sought = await page.evaluate(() => (window as unknown as { sought: string[] }).sought);
  expect(sought).not.toContain(first);
  expect(sought.length).toBeLessThan(3);
});

// PB-21 (Kiva's readings, 2026-12-10 and 11): an edited clip's layer came on show while its video was still seeking to
// the cut's start, with no frame to draw: black once the shot under it went, as the big example came back to its
// first shot (a clip cut from 0:10) after its last row. It shows once it has that frame, on opening and at the end.
test("an edited clip's shot shows only once it has the cut's first frame, also when the script comes back to it", async ({ page }) => {
  const clip = await webm(page, 2000);
  const two = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nA leaf.\n\nFiles:\n- assets/a.webm (edit: 0:01 to 0:01.5)\n\n## 2 <!-- id: b -->\nDialogue:\nThe sun.\n\nFiles:\n- assets/sun.svg\n';
  await page.addInitScript(() => {
    const w = window as unknown as { shown: string[] };
    w.shown = [];
    new MutationObserver((list) => {
      for (const m of list) {
        const v = (m.target as HTMLElement).dataset.ready ? (m.target as HTMLElement).querySelector('video') : null;
        if (v) w.shown.push(v.seeking || v.readyState < 2 ? 'no frame' : 'frame');
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-ready'] });
  });
  await setUp(page, '#/Clip', { 'Clip/script.md': two, 'Clip/assets/a.webm': clip, 'Clip/assets/sun.svg': svg('#ffcc00') });
  await expect.poll(() => page.evaluate(() => (window as unknown as { shown: string[] }).shown), { timeout: 15000 }).toEqual(['frame']);
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  // The script ends and the preview comes back to the clip.
  await expect(page.getByRole('button', { name: 'Play the script' })).toBeVisible({ timeout: 20000 });
  await expect.poll(() => page.evaluate(() => (window as unknown as { shown: string[] }).shown)).toEqual(['frame', 'frame']);
});

// PB-13 (Kiva's speed reading, 2026-12-10): a video in a collage was asked to play on every frame, 120 times a second,
// because the browser couldn't decode it and so it never stopped being paused. It is asked once.
test("playing: a video the browser can't decode isn't asked to play on every frame", async ({ page }) => {
  const one = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nA leaf, close up, with the light coming through it from behind, read slowly.\n\nFiles:\n- assets/broken.mp4\n- assets/leaf.svg\n';
  await setUp(page, '#/Clip', { 'Clip/script.md': one, 'Clip/assets/broken.mp4': 'not a video', 'Clip/assets/leaf.svg': svg('#2f7d32') });
  await page.evaluate(() => (window as unknown as { sensors: { on(): void } }).sensors.on());
  await page.getByRole('button', { name: 'Play from row 1' }).click();
  await expect(timeline(page).locator('.preview [data-ready]')).toHaveCount(1);
  await page.waitForTimeout(1500); // 90 frames: before, a play() each
  const starts = await page.evaluate(() => (window as unknown as { sensors: { readings(): { name: string }[] } }).sensors.readings().filter((r) => r.name === 'video: start').length);
  expect(starts).toBeLessThan(5);
});

// Kiva (2026-12-10, PB-11): a row wholly covered by the clip running on from the row before flashed its own picture
// at its end (the clock stops at the row's length for a frame or two before the next row starts), then the clip came
// back. Its own picture must never show, nor be made ready as the next shot.
test('a row wholly covered by the clip running on never flashes its own picture', async ({ page }) => {
  const clip = await webm(page, 3000);
  const three = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nLook.\n\nFiles:\n- assets/clip.webm\n\nTimeline: clip runs\n\n## 2 <!-- id: b -->\nDialogue:\nA leaf.\n\nFiles:\n- assets/leaf.svg\n\n## 3 <!-- id: c -->\nDialogue:\nThe end of it all, read slowly and with care.\n';
  await setUp(page, '#/Clip', { 'Clip/script.md': three, 'Clip/assets/clip.webm': clip, 'Clip/assets/leaf.svg': svg('#2f7d32') });
  const t = timeline(page);
  await expect(t.getByRole('button', { name: /^Row 1’s clip: under next/ })).toBeVisible();
  await page.evaluate(() => {
    const seen: string[] = ((window as unknown as { seen: string[] }).seen = []);
    const look = () => {
      const tag = document.querySelector('.preview .tag')?.textContent ?? '';
      if (seen.at(-1) !== tag) seen.push(tag);
      if (document.querySelector('.preview .layer .pic')) seen.push('leaf');
      requestAnimationFrame(look);
    };
    look();
  });
  await page.getByRole('button', { name: 'Play from row 1' }).click();
  await expect(t.locator('.preview .tag')).toHaveText('Row 3', { timeout: 15000 });
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(seen).not.toContain('leaf');
  expect(seen).not.toContain('Row 2');
  expect(seen).toContain('Row 1 · clip runs on');
});

// Kiva (2026-12-10): "the play bar isn't moving smoothly": it moved on the player's 100 ms tick, ten steps a second.
// Playing, it now moves every frame.
test('the playhead moves every frame while playing', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  const places = await page.evaluate(() => new Promise<number>((resolve) => {
    const seen = new Set<string>();
    const began = performance.now();
    const look = () => {
      seen.add([...document.querySelectorAll<HTMLElement>('.head')].map((h) => h.style.left).join());
      if (performance.now() - began < 1000) requestAnimationFrame(look);
      else resolve(seen.size);
    };
    requestAnimationFrame(look);
  }));
  expect(places).toBeGreaterThan(25); // the tick gave 11
});

// SB-23 (mock-up agreed by the user, 2026-12-07): Text over the preview, kept in the script for everyone, set from
// Write or Review. SB-26 (mock-up agreed by the user, pick A, 2026-12-08): Dialogue and On screen are two switches, so
// both can show, the on-screen text at the top and the dialogue at the foot.
test('the dialogue and the on-screen text show over the preview, alone or together, set in Write or Review and kept in the script', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('prompter-speed', '20'));
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  const text = t.getByRole('group', { name: 'Text on the preview' });
  await openView(page);
  await expect(text.getByRole('button', { name: 'Dialogue' })).toHaveAttribute('aria-pressed', 'false');
  await expect(text.getByRole('button', { name: 'On screen' })).toHaveAttribute('aria-pressed', 'false');
  await text.getByRole('button', { name: 'Dialogue' }).click();
  await saved(page).toContain('\npreview text: dialogue\n');
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  const cap = page.locator('.preview .cap:not(.os)');
  const title = page.locator('.preview .cap.os');
  // No heard times (no take): the whole line, every word white.
  await expect(cap).toHaveText('It needs three simple ingredients: sunlight, water, and carbon dioxide.');
  await expect(cap.locator('.lit')).toHaveCount(0);
  await expect(title).toHaveCount(0);
  await expect(t.getByRole('button', { name: /^View/ })).toHaveText('View · Dialogue'); // Play's click folded the panel
  await openView(page);
  await text.getByRole('button', { name: 'On screen' }).click();
  // Both: the on-screen words at the top, the dialogue still at the foot.
  await expect(title).toHaveText('Sun, water drop and CO₂ icons slide in one at a time.');
  await expect(title).toHaveAttribute('data-hide', ''); // the script's words: covered in Feedback
  await expect(cap).toHaveText('It needs three simple ingredients: sunlight, water, and carbon dioxide.');
  const [top, foot] = [await title.boundingBox(), await cap.boundingBox()];
  expect(top!.y + top!.height).toBeLessThan(foot!.y);
  // PB-28 (#848): both step aside while the pointer is over the picture, and come back when it leaves; their size
  // follows the preview's width (2.6 % of it, 10 to 28 px).
  const opacity = (l: Locator) => l.evaluate((el) => getComputedStyle(el).opacity);
  await page.locator('.preview .screen').hover();
  await expect.poll(() => opacity(title)).toBe('0');
  await expect.poll(() => opacity(cap)).toBe('0');
  await page.mouse.move(0, 0);
  await expect.poll(() => opacity(title)).toBe('1');
  await expect.poll(() => opacity(cap)).toBe('1');
  const sizes = await cap.evaluate((el) => ({ font: parseFloat(getComputedStyle(el).fontSize), width: el.closest('.screen')!.getBoundingClientRect().width }));
  expect(sizes.font).toBeCloseTo(Math.min(28, Math.max(10, sizes.width * 0.026)), 0);
  await saved(page).toContain('\npreview text: dialogue, on screen\n');
  await text.getByRole('button', { name: 'Dialogue' }).click();
  await expect(cap).toHaveCount(0);
  await expect(title).toBeVisible();
  await saved(page).toContain('\npreview text: on screen\n');
  await page.keyboard.press('Escape');

  // Review has the same switches, and saves them too.
  await page.getByRole('button', { name: /^Review/ }).click();
  // Review's own cells first: a click on View while Write's timeline still shows opened Write's panel, gone with it.
  await expect(page.locator('p.cell[aria-label="Dialogue, row 1"]')).toBeVisible();
  const inReview = timeline(page).getByRole('group', { name: 'Text on the preview' });
  await openView(page);
  await expect(timeline(page).getByRole('group', { name: 'Video shape' })).toHaveCount(0); // no choices in Review
  await expect(inReview.getByRole('button', { name: 'On screen' })).toHaveAttribute('aria-pressed', 'true');
  await inReview.getByRole('button', { name: 'Dialogue' }).click();
  await saved(page).toContain('\npreview text: dialogue, on screen\n');
  await expect(timeline(page).getByRole('button', { name: /^View/ })).toHaveText('View · Dialogue + On screen');
  await inReview.getByRole('button', { name: 'Dialogue' }).click();
  await inReview.getByRole('button', { name: 'On screen' }).click();
  await saved(page).not.toContain('preview text:');
  await expect(page.locator('.preview')).toBeVisible(); // there playing or not (SB-25)
  await expect(page.locator('.preview .cap')).toHaveCount(0);
});

// EQ-2 (Kiva, 2026-12-11): the on-screen text's equations are drawn over the preview as the video draws them (KaTeX's
// pictures, with \ce), not as plain characters; one KaTeX can't read shows its plain form. In the small preview's one
// line, an equation past the … is hidden whole (KaTeX's own HTML showed its subscripts past it, on the live site).
test("the on-screen text's equations are drawn over the preview; a broken one shows plain", async ({ page }) => {
  const withMaths = script.replace('Sun, water drop and CO₂ icons slide in one at a time.', 'Water $\\ce{H2O}$ and $\\frac{1}{2}$ of $x^{2$ arrive.')
    .replace('status:', 'preview text: on screen\nstatus:');
  await setUp(page, '#/Episode%2003', { ...files, 'Episode 03/script.md': withMaths });
  await page.getByRole('button', { name: 'Play from row 2' }).click();
  const title = page.locator('.preview .cap.os');
  await expect(title.locator('img')).toHaveCount(2);
  await expect(title.locator('img').nth(1)).toHaveAttribute('alt', '1/2'); // drawn as a fraction; its plain form for the alt
  await expect.poll(() => title.locator('img').nth(1).evaluate((i: HTMLImageElement) => i.naturalHeight)).toBeGreaterThan(0);
  await expect(title).toContainText('of x^2 arrive.'); // the broken one: plain, no code's dollars
  await expect(title).not.toContainText('$');
});

// SB-25 (mock-up agreed by the user, 2026-12-08): playing or not, the drawer looks the same; a click on a block moves
// the playhead (one cursor); Space plays and pauses from the timeline's own buttons; Home goes back to the start; the
// preview keeps open or closed and small or big; the drawer spans the whole width.
test('the timeline stays put between playing and not, with one cursor, and spans the whole width (SB-25)', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await fakeTake(page);
  await setUp(page, '#/Episode%2003', files);
  await page.getByRole('button', { name: 'Record row 2', exact: true }).click();
  await page.getByRole('button', { name: 'Stop recording row 2' }).click();
  await expect(page.getByRole('button', { name: 'Play row 2' })).toBeVisible();
  const t = timeline(page);
  // Stopped: the playhead at 0:00 and the preview, showing the first block.
  const dot = t.getByRole('button', { name: /^Playhead at / });
  await expect(dot).toHaveAccessibleName(/^Playhead at 0:00/);
  await expect(t.getByRole('img', { name: /^Preview: Row 1/ })).toBeVisible();
  const tracks = (await t.locator('.scroll').boundingBox())!.width;
  // A click on a block picks it and puts the playhead at its start, paused; its panel opens.
  const row4 = t.getByRole('button', { name: /^Row 4 · / });
  await row4.click();
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 4')).toBeVisible();
  await expect(t.getByRole('img', { name: /^Preview: Row 4/ })).toBeVisible();
  await expect(t.locator('.oneline b')).toHaveText(/^Row 4 · /);
  // Space on the block (it keeps the focus) plays instead of clicking it again; its line and the tracks stay put.
  await row4.focus();
  await page.keyboard.press(' ');
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await expect(row4).toHaveAttribute('aria-pressed', 'true'); // not clicked again
  await expect(t.locator('.oneline b')).toHaveText(/^Row 4 · /);
  expect((await t.locator('.scroll').boundingBox())!.width).toBe(tracks);
  // Playing, a click on another block jumps there and plays on.
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 2')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  await page.keyboard.press(' ');
  await expect(page.getByRole('button', { name: 'Carry on playing the script' })).toBeVisible();
  // No Stop: Home on the playhead goes back to the start.
  await expect(page.getByRole('button', { name: 'Stop playing' })).toHaveCount(0);
  await dot.press('Home');
  await expect(dot).toHaveAccessibleName(/^Playhead at 0:00/);
  await expect(page.locator('.row.here').getByLabel('Dialogue, row 1')).toBeVisible();
  // The help line is a hover on the total.
  await expect(t.getByTitle('From the takes, read time where there is none')).toBeVisible();
  await expect(t.getByText('from the takes, read time where there is none')).toHaveCount(0);
  // The whole width: from the window's left edge to the side tabs.
  const edge = async () => { const b = (await t.boundingBox())!; return [Math.round(b.x), Math.round(b.x + b.width)]; };
  const tabs = async () => Math.round((await page.locator('.page > aside').boundingBox())!.x);
  await expect.poll(edge).toEqual([0, await tabs()]);
  // Closed and big are kept: after a reload, stopped, as they were left.
  await t.getByRole('button', { name: 'Make the preview big' }).click();
  await page.reload();
  await expect(page.locator('.preview.big')).toBeVisible();
  await page.getByRole('button', { name: 'Close the preview' }).click();
  await page.reload();
  await expect(t.getByRole('button', { name: 'Show preview' })).toBeVisible();
  await expect(page.locator('.preview')).toHaveCount(0);
  await t.getByRole('button', { name: 'Show preview' }).click();
  await expect(page.locator('.preview.big')).toBeVisible();
  // In Review from the left edge to the comments, which keep their column.
  await page.getByRole('button', { name: 'Make the preview small' }).click();
  await page.getByRole('button', { name: /^Review/ }).click();
  const comments = (await page.getByRole('complementary', { name: 'Comments' }).boundingBox())!;
  await expect.poll(async () => (await edge())[0]).toBe(0);
  expect((await edge())[1]).toBeLessThanOrEqual(Math.round(comments.x));
});

// Kiva, 2026-12-08, after SB-25: the preview's video played on its own when a block was clicked (autoplay), and had
// run out by the time Play was pressed. It now follows the player: paused with it, playing with it, at its moment.
test("the preview's video plays and pauses with the script, not on its own", async ({ page }) => {
  const clip = await webm(page, 3000);
  const one = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nLook at this leaf, close up, as the light comes through it from behind.\n\nFiles:\n- assets/clip.webm\n';
  await setUp(page, '#/Clip', { 'Clip/script.md': one, 'Clip/assets/clip.webm': clip });
  const video = page.locator('.preview video');
  await expect(video).toHaveCount(1);
  const state = () => video.evaluate((v: HTMLVideoElement) => ({ paused: v.paused, at: v.currentTime }));
  await page.waitForTimeout(1200); // a window: it doesn't play on its own
  expect(await state()).toEqual({ paused: true, at: 0 }); // stopped: it waits at its start
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect.poll(async () => (await state()).paused).toBe(false);
  await expect.poll(async () => (await state()).at).toBeGreaterThan(0.3);
  // PB-11: its frames reach the canvas as it plays (the clip changes colour all the time): two looks differ.
  const colour = async () => (await colourAt(page, page.locator('.preview .screen'), [[0.5, 0.6]]))[0].join();
  const first = await colour();
  await expect.poll(colour).not.toBe(first);
  await page.keyboard.press('Escape');
  await expect.poll(async () => (await state()).paused).toBe(true);
  // Paused, the playhead moved back to the start puts the video there too.
  await timeline(page).getByRole('button', { name: /^Playhead at / }).press('Home');
  await expect.poll(async () => (await state()).at).toBeLessThan(0.1);
});

// PB-4: no picture-in-picture button on the preview's video (Edge shows one on hover), and resized by its corner the
// big preview's video fills its box in the same frame (sized from a measurement, it trailed by a frame).
test("the preview's video offers no picture-in-picture and keeps up with a resize", async ({ page }) => {
  const clip = await webm(page, 3000);
  const one = '# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nLook at this leaf, close up, as the light comes through it from behind.\n\nFiles:\n- assets/clip.webm\n';
  await setUp(page, '#/Clip', { 'Clip/script.md': one, 'Clip/assets/clip.webm': clip });
  const video = page.locator('.preview video');
  await expect(video).toHaveCount(1);
  expect(await video.evaluate((v: HTMLVideoElement) => v.disablePictureInPicture)).toBe(true);
  await timeline(page).getByRole('button', { name: 'Make the preview big' }).click();
  const corner = page.getByRole('button', { name: 'Resize the preview' });
  const c = (await corner.boundingBox())!;
  await page.mouse.move(c.x + 12, c.y + 12);
  await page.mouse.down();
  // Pixi's canvas comes a moment after the preview's box (its renderer starts by itself): on a busy runner it was not
  // there yet, and the look below read a width off nothing (CI, 2026-12-11).
  await expect(page.locator('.preview canvas.stage')).toHaveCount(1);
  // In the frame the box changes, the canvas is drawn again at the screen's new size (PB-11), before it is painted.
  const sized = page.evaluate(() => new Promise<boolean>((done) => {
    const screen = document.querySelector('.preview .screen')!, canvas = document.querySelector<HTMLCanvasElement>('.preview canvas.stage')!;
    const was = canvas.width;
    new ResizeObserver((_, o) => {
      if (canvas.width === was) return; // its first call, before anything changed
      o.disconnect();
      done(canvas.width === Math.round(screen.clientWidth * devicePixelRatio) && canvas.height === Math.round(screen.clientHeight * devicePixelRatio));
    }).observe(screen);
  }));
  await page.mouse.move(c.x - 100, c.y - 60, { steps: 4 });
  await page.mouse.up();
  expect(await sized).toBe(true);
});

// AR-7d (the user's pick 6C): a plain wheel over the tracks zooms round the pointer, one step at a time and at most
// about three a second; Shift+wheel scrolls them; a wheel that was scrolling the page carries on until it pauses.
test('a plain wheel zooms the timeline, braked; Shift+wheel scrolls it; a page scroll carries on through it', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  const scroll = t.locator('.scroll');
  const zoomOut = t.getByRole('button', { name: 'Zoom out' });
  await expect(zoomOut).toBeDisabled(); // whole
  const width = () => scroll.evaluate((el) => el.scrollWidth);
  // HP-5: the `wheel-zoom` helper says so beside − +, on one line, to their left.
  const words = t.locator('.wheel-words');
  await expect(words).toHaveText('Wheel zooms · Shift+wheel scrolls');
  expect(await words.evaluate((el) => el.scrollWidth <= el.clientWidth), 'the words are cut short').toBe(true);
  const wordsBox = (await words.boundingBox())!, outBox = (await zoomOut.boundingBox())!;
  expect(wordsBox.x + wordsBox.width).toBeLessThanOrEqual(outBox.x);
  expect(Math.abs(wordsBox.y + wordsBox.height / 2 - (outBox.y + outBox.height / 2))).toBeLessThan(4);
  const whole = await width();
  const box = (await scroll.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.75, box.y + box.height / 2);
  const pageAt = await page.evaluate(() => scrollY);

  // A burst of wheel turns is one step, not ten; the page did not scroll. Sent in the page at once, so the burst is
  // well within the brake's window however busy the machine is.
  await scroll.evaluate((el, x) => {
    for (let i = 0; i < 10; i++) el.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, clientX: x, bubbles: true, cancelable: true }));
  }, box.x + box.width * 0.75);
  await expect.poll(width).toBe(whole * 2);
  expect(await page.evaluate(() => scrollY)).toBe(pageAt);
  await expect(zoomOut).toBeEnabled();
  // Round the pointer: three quarters across is still three quarters of the whole.
  const under = () => scroll.evaluate((el, x) => (el.scrollLeft + x) / el.scrollWidth, box.width * 0.75);
  await expect.poll(under).toBeCloseTo(0.75, 1);
  // After a pause, the next turn is the next step; down zooms out again.
  await page.waitForTimeout(400); // the brake's window (STEP, 330 ms) is what is tested
  await page.mouse.wheel(0, -100);
  await expect.poll(width).toBe(whole * 4);
  await page.waitForTimeout(400); // the brake's window again
  await page.mouse.wheel(0, 100);
  await expect.poll(width).toBe(whole * 2);

  // Shift+wheel scrolls the tracks sideways, no zoom.
  await scroll.evaluate((el) => (el.scrollLeft = 0));
  await page.keyboard.down('Shift');
  await page.mouse.wheel(0, 200);
  await page.keyboard.up('Shift');
  await expect.poll(() => scroll.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(await width()).toBe(whole * 2);

  // A wheel that was scrolling the script carries on over the timeline: no zoom.
  await page.waitForTimeout(500); // past the pass-through window (PASS, 400 ms): what is tested
  await page.mouse.move(box.x + box.width / 2, box.y - 200);
  await page.mouse.wheel(0, 100);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -100);
  await page.mouse.wheel(0, -100);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))); // a zoom is drawn within a frame
  expect(await width()).toBe(whole * 2);
});

// HP-5: with the `wheel-zoom` helper off the words are gone and the wheel zooms as before.
test('the wheel words are a helper: off, nothing says so and the wheel still zooms', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('helpers-off', 'wheel-zoom'));
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  const scroll = t.locator('.scroll');
  await expect(t.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
  await expect(t.locator('.wheel-words')).toHaveCount(0);
  const whole = await scroll.evaluate((el) => el.scrollWidth);
  await scroll.evaluate((el) => el.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true })));
  await expect.poll(() => scroll.evaluate((el) => el.scrollWidth)).toBeGreaterThan(whole * 1.8);
});

test('cut at a time: a line in the sequence bar dragged or moved by key replaces the word cut (AS-28)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await toFull(page);
  await t.getByRole('group', { name: 'Cut on a word' }).getByRole('button', { name: 'water,' }).click();
  await saved(page).toContain('Timeline: place fills: assets/icons-ingredients.svg then assets/sun.svg at "water"\n');
  const bar = t.getByRole('group', { name: 'Cut at a time' });
  const line = bar.getByRole('button', { name: /^Picture 2 starts at/ });
  // A key moves it a tenth of a second: the word cut becomes a cut at a time.
  await line.focus();
  await page.keyboard.press('ArrowRight');
  await saved(page).toMatch(/Timeline: place fills: .* at [\d.]+ s\n/);
  await expect(bar.getByRole('button', { name: /cut at a time/ })).toBeVisible();
  const before = (await readFile(page, 'Episode 03/script.md')).match(/Timeline: place fills: .* at ([\d.]+) s/)![1];
  // Dragged, it follows the pointer and lands where let go.
  const b = (await bar.locator('.bar').boundingBox())!, at = (await line.boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.25, at.y + at.height / 2, { steps: 5 });
  await page.mouse.up();
  await saved(page).not.toContain(`at ${before} s\n`);
  const cut = Number((await readFile(page, 'Episode 03/script.md')).match(/Timeline: place fills: .* at ([\d.]+) s/)![1]);
  expect(cut).toBeLessThan(Number(before));
  // Delete takes the cut at a time off: the pictures share the time again.
  await bar.getByRole('button', { name: /cut at a time/ }).focus();
  await page.keyboard.press('Delete');
  await saved(page).not.toMatch(/cuts at|place fills/);
});
