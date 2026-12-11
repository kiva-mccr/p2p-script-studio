import { expect, test } from './base';
import { bmp } from './folder';

// The playback guard (RL-2): the playback fixes (PB-1, PB-14, PB-18, PB-21, PB-25) were each checked once, by hand and
// by their own test. Here a short script with every type of shot plays through with the picture sensors on
// (lib/pictures.md), and what they read is held to ceilings, as speedguard.spec holds the rebuild's numbers. Row 1 is
// a cut clip, so the script coming back to it after the last row is PB-21's black.
const SCRIPT = `# Guard

## 1 <!-- id: a -->
Dialogue:
A leaf, cut.

Files:
- assets/a.webm (edit: 0:00.5 to 0:02)

## 2 <!-- id: b -->
Dialogue:
A photo of it.

Files:
- assets/photo.bmp

## 3 <!-- id: c -->
Dialogue:
A leaf, whole, in the light, as the wind moves it.

Files:
- assets/b.webm

## 4 <!-- id: d -->
Dialogue:
A leaf, backwards.

Files:
- assets/c.webm (edit: reversed)

## 5 <!-- id: e -->
Dialogue:
Two leaves at once.

Files:
- assets/d.webm
- assets/e.webm

Timeline: collage
`;

type Reading = { name: string; at: number; ms: number; data: Record<string, unknown> };
type Win = { sensors: { readings(): Reading[] }; pictures: { on(): void } };

// Ceilings, in ms. On CI before the guard (2026-12-11, five runs on main) the worst were: TODO.
// Each is about twice the worst (RL-2's plan), so a fix coming undone fails, and a busy runner doesn't.
// A clip big enough to take its time to seek and decode (the fixes were found on 4K clips): 1280 × 720, with fresh
// noise in every frame, so each frame is a lot of work and a seek decodes from the clip's start.
async function heavy(page: import('@playwright/test').Page, ms: number): Promise<string> {
  await page.goto('about:blank');
  return page.evaluate(async (ms) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 });
    const ctx = canvas.getContext('2d')!;
    const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: 'video/webm', videoBitsPerSecond: 8_000_000 });
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const noise = ctx.createImageData(1280, 720);
    const timer = setInterval(() => {
      for (let i = 0; i < noise.data.length; i += 4) [noise.data[i], noise.data[i + 1], noise.data[i + 2], noise.data[i + 3]] = [Math.random() * 255, Math.random() * 255, Math.random() * 255, 255];
      ctx.putImageData(noise, 0, 0);
      ctx.fillStyle = `hsl(${Date.now() % 360} 60% 50%)`;
      ctx.fillRect(0, 0, 1280, 360);
    }, 40);
    recorder.start();
    await new Promise((resolve) => setTimeout(resolve, ms));
    recorder.stop();
    await new Promise((resolve) => (recorder.onstop = resolve));
    clearInterval(timer);
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return 'base64:' + btoa(text);
  }, ms);
}

const CEILING = { play: 9999, opening: 9999, reversed: 9999, black: 9999, stand: 9999, cut: 9999 };

for (const n of [1, 2, 3, 4, 5]) test(`TEMP ${n} playing a script of every type of shot: no black, no stand and no late cut past their ceilings`, async ({ page, studio }) => {
  const clips: Record<string, string> = {};
  for (const name of ['a', 'b', 'c', 'd', 'e']) clips[`Guard/assets/${name}.webm`] = await heavy(page, name === 'a' ? 2500 : 1500);
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await studio.open({ 'Guard/script.md': SCRIPT, 'Guard/assets/photo.bmp': 'base64:' + bmp(300, 200).toString('base64'), ...clips }, 'Guard');
  await expect(page.locator('.preview .layer[data-ready]').first()).toBeAttached({ timeout: 15000 });
  await page.evaluate(() => (window as unknown as Win).pictures.on());

  const played = await page.evaluate(() => performance.now());
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect(page.getByRole('button', { name: 'Pause the script' })).toBeVisible();
  // Through the last row, and back to the first shot (PB-21).
  await expect(page.getByRole('button', { name: 'Play the script' })).toBeVisible({ timeout: 40000 });
  await expect(page.locator('.preview .layer[data-ready] .cut')).toHaveCount(1, { timeout: 5000 });
  await page.waitForTimeout(500); // a window: a black after the return would be read now

  const readings = await page.evaluate((from) => (window as unknown as Win).sensors.readings().filter((r) => r.name.startsWith('picture: ') && r.at >= from), played);
  // Play itself: until the cut to row 2's photo, the first shot is coming on and starting to move. Its stand (`play`,
  // the first "picture: stand") is PB-18's: 280 to 320 ms with that fix undone, 75 to 95 ms with it (here, one at a
  // time). Its cuts (`opening`) are PB-15's, being worked on. After the photo, every reading is a cut's.
  const photo = readings.findIndex((r) => r.name === 'picture: cut' && r.data.kind === 'photo');
  expect(photo, 'the cut to the photo was read').toBeGreaterThan(0);
  const [start, run] = [readings.slice(0, photo), readings.slice(photo)];
  const of = (list: Reading[], name: string) => list.filter((r) => r.name === `picture: ${name}`);
  const worst = (list: Reading[]) => Math.max(0, ...list.map((r) => r.ms));
  const seen = { play: worst(of(start, 'stand')), opening: worst(of(start, 'cut')), black: worst(of(readings, 'black')), stand: worst(of(run, 'stand').filter((r) => r.data.kind !== 'reversed')), reversed: worst(of(run, 'stand').filter((r) => r.data.kind === 'reversed')), cut: worst(of(run, 'cut')) };
  test.info().annotations.push({ type: 'playguard', description: JSON.stringify(seen) });
  console.log('playguard', JSON.stringify(seen), JSON.stringify(readings.filter((r) => r.name !== 'picture: pace').map((r) => [r.name.slice(9), r.ms, r.data.kind])));

  // The sensors truly watched: every video coming on show stood, and every cut was timed.
  expect(of(run, 'cut').length, 'cut readings').toBeGreaterThanOrEqual(4);
  expect(of(readings, 'cut').filter((r) => r.data.stale), 'cuts where the picture never changed').toEqual([]);
  expect(of(start, 'stand').length, 'the first shot\'s stand was read').toBe(1);
  expect(seen.play, 'Play: the first shot standing before it moved (ms)').toBeLessThanOrEqual(CEILING.play);
  expect(seen.opening, 'Play: until the first shot was on (ms)').toBeLessThanOrEqual(CEILING.opening);
  expect(seen.black, 'longest black (ms)').toBeLessThanOrEqual(CEILING.black);
  expect(seen.stand, 'longest stand (ms)').toBeLessThanOrEqual(CEILING.stand);
  expect(seen.reversed, 'reversed clip\'s stand (ms)').toBeLessThanOrEqual(CEILING.reversed);
  expect(seen.cut, 'latest cut (ms)').toBeLessThanOrEqual(CEILING.cut);
});
