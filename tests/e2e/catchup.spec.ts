import { expect, test } from './base';
import { setUp, webm } from './folder';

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

test('PB-24: an edited clip that waited for its file is put back where its row is, and the wait is a reading', async ({ page }) => {
  const clip = await webm(page, 8000);
  const size = Buffer.from(clip.slice(7), 'base64').length;
  await page.addInitScript((size) => {
    localStorage.setItem('timeline-open', '1');
    const w = window as unknown as { release(): void };
    const gate = new Promise<void>((done) => (w.release = done));
    const make = URL.createObjectURL;
    // The clip's file, as a slow drive gives it: its first part at once, the rest once released.
    URL.createObjectURL = (o: Blob | MediaSource) => {
      if (!(o instanceof Blob) || o.size !== size) return make(o);
      const source = new MediaSource();
      source.addEventListener('sourceopen', async () => {
        const type = ['video/webm; codecs="vp8"', 'video/webm; codecs="vp9"'].find((t) => MediaSource.isTypeSupported(t))!;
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
  }, size);
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT, 'Clip/assets/clip.webm': clip });
  await expect(page.locator('.preview .cut[data-drawn]')).toBeAttached({ timeout: 15000 });
  await page.evaluate(() => (window as unknown as { sensors: { on(): void } }).sensors.on());

  await page.getByRole('button', { name: 'Play the script' }).click();
  const began = await page.evaluate(() => performance.now());
  const video = page.locator('.preview video');
  // It runs out of file and waits, still playing.
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.readyState < 3 && !v.paused), { timeout: 5000 }).toBe(true);
  await page.waitForTimeout(2500); // the stall itself: the rest of the file is held back this long
  await page.evaluate(() => (window as unknown as { release(): void }).release());
  // With the rest of its file it is put back where its row is (within a second or so): the cut's start plus the time
  // played. Today's code stayed 2.8 s behind.
  const off = () => video.evaluate((v: HTMLVideoElement, began) => v.currentTime - (0.5 + (performance.now() - began) / 1000), began);
  await expect.poll(async () => Math.abs(await off()), { timeout: 2000 }).toBeLessThan(0.45);
  await page.getByRole('button', { name: 'Pause the script' }).click();

  const readings = await page.evaluate(() => (window as unknown as { sensors: { readings(): Reading[] } }).sensors.readings());
  const waits = readings.filter((r) => r.name === 'video: waiting' && r.data.seek === false);
  expect(waits.length).toBeGreaterThan(0);
  expect(Math.max(...waits.map((r) => r.ms))).toBeGreaterThan(1500);
  expect(readings.some((r) => r.name === 'video: resync' && r.data.edited === true && r.ms > 1000)).toBe(true);
});
