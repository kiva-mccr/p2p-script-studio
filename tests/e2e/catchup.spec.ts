import { expect, test } from './base';
import { bmp, webm } from './folder';
import type { Page } from '@playwright/test';

// PB-24: an edited clip in the timeline's preview runs on its own clock. Kiva's 4K clip waited for its file (bytes
// coming slower than it plays) and stood still 2.2 s, then stayed behind its row to the end. Here the clip's file comes
// through a MediaSource that holds back all but its first part for 2.5 s: the element really waits, as it did there.
const SCRIPT = `# Clip

## 1 <!-- id: a -->
Dialogue:
Every drop of water on Earth has been on a journey older than the dinosaurs, and it goes on for a while longer still, from the sea to the sky to the land and back again to the sea.

Files:
- assets/clip.webm (edit: 0:00.5 to 0:07.5)
`;
type Reading = { name: string; ms: number; data: Record<string, unknown> };

// The clip's file, as a slow drive gives it: its first part at once, the rest once `release()` is called.
async function slowFile(page: Page, clip: string) {
  const bytes = Buffer.from(clip.slice(7), 'base64'), size = bytes.length;
  // The recorder's own codec, from the file's track (Matroska's codec id), not a guess.
  const type = `video/webm; codecs="${bytes.includes('V_VP9') ? 'vp9' : 'vp8'}"`;
  await page.addInitScript(([size, type]) => {
    localStorage.setItem('timeline-open', '1');
    const w = window as unknown as { release(): void };
    const gate = new Promise<void>((done) => (w.release = done));
    const make = URL.createObjectURL, clips = new Set<string>();
    // The clip's file, as a slow drive gives it: its first part at once, the rest once released. A MediaSource is
    // opened once only, and the app may put one blob URL in a new element (a collage's layer made again), so each
    // media element given the clip's URL is handed a MediaSource of its own.
    const slow = (o: Blob) => {
      const source = new MediaSource();
      source.addEventListener('sourceopen', async () => {
        const buffer = source.addSourceBuffer(type), bytes = new Uint8Array(await o.arrayBuffer());
        const append = (part: Uint8Array<ArrayBuffer>) => new Promise((done) => { buffer.addEventListener('updateend', done, { once: true }); buffer.appendBuffer(part); });
        source.duration = 8;
        await append(bytes.slice(0, Math.round(bytes.length * 0.3)));
        await gate;
        await append(bytes.slice(Math.round(bytes.length * 0.3)));
        source.endOfStream();
      }, { once: true });
      return make(source);
    };
    const blobs = new Map<string, Blob>();
    URL.createObjectURL = (o: Blob | MediaSource) => {
      const url = make(o);
      if (o instanceof Blob && o.size === size) blobs.set(url, o), clips.add(url);
      return url;
    };
    const src = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src')!;
    Object.defineProperty(HTMLMediaElement.prototype, 'src', { ...src, set(this: HTMLMediaElement, v: string) { src.set!.call(this, clips.has(v) ? slow(blobs.get(v)!) : v); } });
    const setAttribute = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (this: Element, n: string, v: string) {
      setAttribute.call(this, n, this instanceof HTMLMediaElement && n === 'src' && clips.has(v) ? slow(blobs.get(v)!) : v);
    };
  }, [size, type] as const);
}

// Plays the open script, lets the clip run out of file and wait 2.5 s, then gives it the rest: it must be put back
// where its row is (within a second or so), the cut's start plus the time since Play, give or take the app's own half
// second. Before the fix it stayed 2.8 s behind. (A coarse place, read from `currentTime` on purpose: what is tested
// is where the clip is against the clock, not where it started.)
async function stallAndCatchUp(page: Page) {
  await expect(page.locator('.preview .cut[data-drawn]').first()).toBeAttached({ timeout: 15000 });
  await page.evaluate(() => (window as unknown as { sensors: { on(): void } }).sensors.on());
  const began = await page.evaluate(() => performance.now());
  await page.getByRole('button', { name: 'Play the script' }).click();
  const video = page.locator('.preview video');
  await expect(video).toHaveCount(1);
  // It runs out of file and waits, still playing.
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState < 3 && !v.paused), { timeout: 5000 }).toBe(true);
  await page.waitForTimeout(2500); // the stall itself: the rest of the file is held back this long
  await page.evaluate(() => (window as unknown as { release(): void }).release());
  const off = () => video.evaluate((v: HTMLVideoElement, began) => v.currentTime - (0.5 + (performance.now() - began) / 1000), began);
  await expect.poll(async () => Math.abs(await off()), { timeout: 2000 }).toBeLessThan(0.7);
  await page.getByRole('button', { name: 'Pause the script' }).click();
}

test('PB-24: an edited clip that waited for its file is put back where its row is, and the wait is a reading', async ({ page, studio }) => {
  const clip = await webm(page, 8000);
  await slowFile(page, clip);
  await studio.open({ 'Clip/script.md': SCRIPT, 'Clip/assets/clip.webm': clip }, 'Clip');
  await stallAndCatchUp(page);

  const readings = await page.evaluate(() => (window as unknown as { sensors: { readings(): Reading[] } }).sensors.readings());
  const waits = readings.filter((r) => r.name === 'video: waiting' && r.data.seek === false);
  expect(waits.length).toBeGreaterThan(0);
  expect(Math.max(...waits.map((r) => r.ms))).toBeGreaterThan(1500);
  expect(readings.some((r) => r.name === 'video: resync' && r.data.edited === true && r.ms > 1000)).toBe(true);
});

// PB-24a: a collage with no turns was handed no row time (`at`), so a clip in one that waited stayed behind too.
test('PB-24a: an edited clip in a collage without turns that waited for its file is put back where its row is', async ({ page, studio }) => {
  const clip = await webm(page, 8000);
  await slowFile(page, clip);
  const script = SCRIPT.replace('(edit: 0:00.5 to 0:07.5)\n', '(edit: 0:00.5 to 0:07.5)\n- assets/pic.bmp\n\nTimeline: collage\n');
  await studio.open({ 'Clip/script.md': script, 'Clip/assets/clip.webm': clip, 'Clip/assets/pic.bmp': 'base64:' + bmp(64, 36).toString('base64') }, 'Clip');
  await expect(page.locator('.preview .cut')).toHaveCount(2, { timeout: 15000 });
  await stallAndCatchUp(page);
});
