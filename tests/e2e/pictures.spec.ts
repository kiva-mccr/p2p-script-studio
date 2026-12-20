import { expect, test } from './base';
import { bmp, setUp } from './folder';

// The picture sensors (lib/pictures.ts, PB-17): while they are on, the timeline's preview is watched as it plays, and
// a picture that stands still, a black one, a cut and the pace of a video leave readings, by type of content.
const SCRIPT = `# Clip

## 1 <!-- id: a -->
Dialogue:
Look at this leaf, close up, as the light comes through it from behind, and wait a while longer before the next one.

Files:
- assets/clip.webm

## 2 <!-- id: b -->
Dialogue:
And now a photo of the same leaf.

Files:
- assets/photo.bmp
`;
type Reading = { name: string; ms: number; data: Record<string, unknown> };
type Win = { sensors: { readings(): Reading[]; csv(): string }; pictures: { on(): void; isOn: boolean } };
const named = (page: import('@playwright/test').Page, name: string) =>
  page.evaluate((name) => (window as unknown as Win).sensors.readings().filter((r) => r.name === name), name);

// A clip with planted faults: its colour changes for 0.8 s, stands still for 1.2 s, changes for 0.6 s, is black for
// 0.5 s, then changes to its end at 3.9 s. (Nothing is drawn while it stands, so the recording has no frame there.)
async function faulty(page: import('@playwright/test').Page, faults = true): Promise<string> {
  await page.goto('about:blank');
  return page.evaluate(async (faults) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 36 });
    const ctx = canvas.getContext('2d')!;
    const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: 'video/webm' });
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const began = performance.now();
    const paint = () => {
      const t = performance.now() - began;
      if (faults && t >= 800 && t < 2000) return;
      ctx.fillStyle = faults && t >= 2600 && t < 3100 ? '#000' : `hsl(${Math.round(t / 4) % 360} 70% 50%)`;
      ctx.fillRect(0, 0, 64, 36);
    };
    paint();
    const timer = setInterval(paint, 40);
    recorder.start();
    await new Promise((resolve) => setTimeout(resolve, 3900));
    recorder.stop();
    await new Promise((resolve) => (recorder.onstop = resolve));
    clearInterval(timer);
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let text = '';
    for (const b of bytes) text += String.fromCharCode(b);
    return 'base64:' + btoa(text);
  }, faults);
}

test('a frozen picture, a black one, a cut and the pace of a video leave readings, by type of content, and no words', async ({ page }) => {
  const clip = await faulty(page);
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT, 'Clip/assets/clip.webm': clip, 'Clip/assets/photo.bmp': 'base64:' + bmp(300, 200).toString('base64') });
  await expect(page.locator('.preview .cut[data-drawn]')).toBeAttached({ timeout: 15000 });

  await page.evaluate(() => (window as unknown as Win).pictures.on());
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect.poll(async () => (await named(page, 'picture: black')).length, { timeout: 15000 }).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Pause the script' }).click();

  const frozen = await named(page, 'picture: frozen');
  expect(frozen.length).toBeGreaterThan(0);
  expect(Math.max(...frozen.map((r) => r.ms))).toBeGreaterThan(700);
  expect(frozen[0].data).toMatchObject({ kind: 'video', speed: 1 });
  const black = await named(page, 'picture: black');
  expect(black[0].ms).toBeGreaterThan(150);
  expect(black[0].ms).toBeLessThan(1500);
  expect(black[0].data).toMatchObject({ kind: 'video' });
  const pace = await named(page, 'picture: pace');
  expect(pace.length).toBeGreaterThan(0);
  expect(Math.max(...pace.map((r) => r.data.frames as number))).toBeGreaterThan(5);
  expect(pace.every((r) => typeof r.data.cost === 'number' && typeof r.data.lag === 'number' && typeof r.data.faint === 'number' && typeof r.data.unread === 'number')).toBe(true);

  // A cut to the photo: timed until the pixels changed.
  await page.getByRole('button', { name: /^Row 2 · / }).click();
  await expect.poll(async () => (await named(page, 'picture: cut')).filter((r) => r.data.kind === 'photo')).toMatchObject([{ data: { stale: false } }]);
  const csv = await page.evaluate(() => (window as unknown as Win).sensors.csv());
  expect(csv.split('\n')[0]).toContain('kind');
  expect(csv).not.toMatch(/leaf|photo\.bmp|clip\.webm/i);
});

test('off, the picture is not watched; Settings turns it on with the speed sensors, and off with them', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT.replace('- assets/clip.webm', '- assets/photo.bmp'), 'Clip/assets/photo.bmp': 'base64:' + bmp(300, 200).toString('base64') });
  await page.evaluate(() => (window as unknown as { sensors: { on(): void } }).sensors.on());
  await page.getByRole('button', { name: /^Row 2 · / }).click();
  await expect(page.locator('.preview .layer[data-ready] .pic[data-drawn]')).toHaveCount(1, { timeout: 15000 });
  expect((await named(page, 'preview: cut')).length).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as unknown as Win).sensors.readings().filter((r) => r.name.startsWith('picture: ')).length)).toBe(0);
  await page.evaluate(() => (window as unknown as { sensors: { off(): void } }).sensors.off());

  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const speed = page.getByRole('checkbox', { name: /Record how long things take/ });
  const picture = page.getByRole('checkbox', { name: /Watch the picture while it plays/ });
  await expect(picture).not.toBeChecked();
  await picture.check();
  await expect(speed).toBeChecked();
  expect(await page.evaluate(() => (window as unknown as Win).pictures.isOn)).toBe(true);
  await speed.uncheck();
  await expect(picture).not.toBeChecked();
  expect(await page.evaluate(() => (window as unknown as Win).pictures.isOn)).toBe(false);
});

// PB-17c: in a collage each video is followed on its own, so a reading says which one stalled.
test('in a collage, the picture that stands still is named by its place, beside ones that play', async ({ page }) => {
  const good = await faulty(page, false), bad = await faulty(page);
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  const files = ['one', 'two', 'three', 'four'];
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT.split('## 2')[0].replace('- assets/clip.webm\n', files.map((f) => `- assets/${f}.webm\n`).join('') + '\nTimeline: collage\n'),
    ...Object.fromEntries(files.map((f) => [`Clip/assets/${f}.webm`, f === 'three' ? bad : good])) });
  await expect(page.locator('.preview .cut[data-drawn]')).toHaveCount(4, { timeout: 15000 });
  await page.evaluate(() => (window as unknown as Win).pictures.on());
  await page.getByRole('button', { name: 'Play the script' }).click();
  // The third (bottom left of the four) stands still for 1.2 s; the others never for that long.
  await expect.poll(async () => (await named(page, 'picture: frozen')).filter((r) => r.ms > 700).map((r) => r.data.part), { timeout: 15000 }).toEqual([3]);
  await page.getByRole('button', { name: 'Pause the script' }).click();
  const pace = await named(page, 'picture: pace');
  expect(new Set(pace.map((r) => r.data.part))).toEqual(new Set([undefined, 1, 2, 3, 4]));
  expect((await named(page, 'picture: frozen')).every((r) => r.data.kind === 'collage')).toBe(true);
});

test('PB-18: a clip set playing is asked for its next frame as it starts, and its stand is a reading', async ({ page }) => {
  // The preview's videos are unseen (the stage draws them), and Chromium hands an unseen video's frames over only every
  // 250 ms unless a frame was asked for after it started: each clip stood 250 ms on its first frame after Play and cuts.
  const clip = await faulty(page, false);
  await page.addInitScript(() => {
    const w = window as unknown as { asked: number[]; started: number[] };
    [w.asked, w.started] = [[], []];
    const ask = HTMLVideoElement.prototype.requestVideoFrameCallback;
    HTMLVideoElement.prototype.requestVideoFrameCallback = function (cb) {
      if (!this.paused) w.asked.push(performance.now());
      return ask.call(this, cb);
    };
    document.addEventListener('play', () => w.started.push(performance.now()), true);
    localStorage.setItem('timeline-open', '1');
  });
  await setUp(page, '#/Clip', { 'Clip/script.md': SCRIPT, 'Clip/assets/clip.webm': clip, 'Clip/assets/photo.bmp': 'base64:' + bmp(300, 200).toString('base64') });
  await expect(page.locator('.preview .cut[data-drawn]')).toBeAttached({ timeout: 15000 });
  await page.evaluate(() => (window as unknown as Win).pictures.on());
  await page.getByRole('button', { name: 'Play the script' }).click();
  await expect.poll(async () => (await named(page, 'picture: stand')).length, { timeout: 10000 }).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Pause the script' }).click();
  const { asked, started } = await page.evaluate(() => { const w = window as unknown as { asked: number[]; started: number[] }; return { asked: w.asked, started: w.started }; });
  expect(started.length).toBeGreaterThan(0);
  // Asked in the play event itself, before any frame of the playing clip came.
  expect(asked.some((t) => t >= started[0] && t - started[0] < 20)).toBe(true);
  expect((await named(page, 'picture: stand'))[0].data).toMatchObject({ kind: 'video', after: 'play' });
});

// KP-90: the same picture listed twice in one row's Files threw Svelte's each_key_duplicate and Write went blank;
// now it shows once on the timeline, in every layout, in Review and on the storyboard.
test('a picture listed twice in one row shows once, and nothing breaks', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  const twice = SCRIPT.replace('- assets/clip.webm', '- assets/photo.bmp\n- assets/photo.bmp');
  await setUp(page, '#/Clip', { 'Clip/script.md': twice, 'Clip/assets/photo.bmp': 'base64:' + bmp(300, 200).toString('base64') });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  for (const layout of ['Full', 'Big preview', 'Storyboard', 'Drawer']) {
    await page.getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name: layout, exact: true }).click();
    if (layout === 'Storyboard') await expect(page.getByTestId('storyboard').getByRole('figure')).toHaveCount(2);
  }
  await page.getByRole('button', { name: 'Review', exact: true }).click();
  await expect(page.getByText('And now a photo of the same leaf.')).toBeVisible();
  expect(errors).toEqual([]);
});

// KP-91: a tight crop of a big picture is cut from the file itself on the storyboard, not from its 640 px preview,
// so it stays sharp (a fifth of 2,000 px is 400 px; from the preview it was 128 px blown up).
test('a tight crop on the storyboard is cut from the whole picture', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  const cropped = SCRIPT.replace('- assets/clip.webm', '- assets/scan.bmp (edit: crop 40% 40% 20% 20%)');
  await setUp(page, '#/Clip', { 'Clip/script.md': cropped, 'Clip/assets/scan.bmp': 'base64:' + bmp(2000, 1500).toString('base64') });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name: 'Storyboard', exact: true }).click();
  const img = page.getByTestId('storyboard').locator('img[alt="scan.bmp"]');
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(400);
});
