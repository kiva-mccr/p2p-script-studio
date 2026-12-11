import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '../e2e/base';
import { setUp } from '../e2e/folder';

// AR-4 (approved for the overnight queue, 2026-12-11): the Edit clip window measured on the big example's 4K clip and a
// reversed clip, at full speed and with the processor slowed 4×: opening the window, dragging the cut's end, and
// playing in place. The big example's folder is BX_DIR (unzipped big-example.zip's "Water Cycle"); skipped without it.
// Sensor readings go to speed-rest/clip-<case>/<rate>x-1.json, the play's frame counts to …/<rate>x-frames.json.
const DIR = process.env.BX_DIR;
const EP = 'Episode 07 - How the Water Cycle Works';
const CASES = {
  '4k': { file: 'earth-from-orbit-4k.mp4', edit: 'edit: 0:10 to 0:14.36' },
  reversed: { file: 'raindrop.mp4', edit: 'edit: 0:02 to 0:06.18, muted, reversed' },
};
const RATES = [1, 4];
const freezes = (page: Page) => page.evaluate(() => (window as unknown as Win).sensors.readings().filter((r) => r.name === 'freeze').length);
type Win = { sensors: { readings(): { name: string; ms: number; input: string; data: unknown }[] } };

// The clip is written into the stand-in folder from a route, before the app opens it (too big for an init script).
async function putFile(page: Page, path: string, body: Buffer) {
  await page.route('**/__clip', (r) => r.fulfill({ body, contentType: 'application/octet-stream' }));
  await page.goto('./');
  await page.evaluate(async (path) => {
    let dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('Video Scripts', { create: true });
    const parts = path.split('/');
    for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part, { create: true });
    const w = await (await dir.getFileHandle(parts.at(-1)!, { create: true })).createWritable();
    await (await fetch('/__clip')).body!.pipeTo(w);
  }, path);
  await page.goto('about:blank'); // setUp's goto would otherwise be only a change of hash, with no load
}

for (const rate of RATES) {
  for (const [name, c] of Object.entries(CASES)) {
    test(`edit clip, ${name}, at ${rate}× slower`, async ({ page }) => {
      test.skip(!DIR, 'BX_DIR is not set');
      test.setTimeout(60_000);
      await page.setViewportSize({ width: 1280, height: 800 });
      await putFile(page, `Clip/assets/${c.file}`, readFileSync(`${DIR}/${EP}/assets/${c.file}`));
      await page.addInitScript(() => localStorage.setItem('sensors', 'on'));
      await setUp(page, '#/Clip', { 'Clip/script.md': `# Clip\n\n## 1 <!-- id: a -->\nDialogue:\nLook at this.\n\nFiles:\n- assets/${c.file} (${c.edit})\n` });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate });

      const tile = page.getByRole('group', { name: 'Images and files, row 1' });
      await tile.locator('.shot').hover();
      await page.waitForTimeout(3000); // the script's own opening settles, so what follows is the window's
      const fs = await freezes(page);
      await tile.getByRole('button', { name: `Edit ${c.file}` }).click();
      const win = page.getByRole('dialog', { name: new RegExp(`Edit ${c.file}`) });
      const t0 = Date.now();
      await expect(win.getByText(/ of \d+\.\d s ·/)).toBeVisible({ timeout: 60_000 });
      const readMs = Date.now() - t0;
      await expect.poll(() => win.locator('.film canvas').first().evaluate((cv: HTMLCanvasElement) => {
        const d = cv.getContext('2d')!.getImageData(48, 27, 1, 1).data;
        return d[0] + d[1] + d[2] > 0;
      }), { timeout: 60_000 }).toBe(true);
      const stillsMs = Date.now() - t0;

      const f0 = await freezes(page);
      // The cut's end dragged left and back, 40 steps each way.
      const end = (await win.getByRole('button', { name: /Cut’s end/ }).boundingBox())!;
      await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2);
      await page.mouse.down();
      await page.mouse.move(end.x - 200, end.y + end.height / 2, { steps: 40 });
      await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, { steps: 40 });
      await page.mouse.up();
      const f1 = await freezes(page);

      // Played in place for 4 s: frames the page drew and video frames shown (forwards) or painted (backwards).
      await page.evaluate((sample) => {
        const w = window as unknown as { __f: { raf: number; vf: number; paints: number; gaps: number[] } };
        w.__f = { raf: 0, vf: 0, paints: 0, gaps: [] };
        let last = performance.now();
        const raf = (t: number) => ((w.__f.raf++), w.__f.gaps.push(t - last), (last = t), requestAnimationFrame(raf));
        requestAnimationFrame(raf);
        const v = document.querySelector('[data-edit-clip] video') as HTMLVideoElement;
        const vf = () => ((w.__f.vf++), v.requestVideoFrameCallback(vf));
        v.requestVideoFrameCallback(vf);
        // With CLIP_SAMPLE: pictures that changed on screen (what is shown drawn small each frame). Off by default: its own
        // cost froze the 4K clip's playing slowed 4× (38 freezes, none without it).
        const cv = document.querySelector('[data-edit-clip] .frame canvas') as HTMLCanvasElement;
        const g = Object.assign(document.createElement('canvas'), { width: 16, height: 9 }).getContext('2d', { willReadFrequently: true })!;
        let before = '';
        const look = () => {
          g.drawImage(cv.classList.contains('drawn') ? cv : v, 0, 0, 16, 9);
          const now = g.getImageData(0, 0, 16, 9).data.join();
          if (now !== before) ((w.__f.paints++), (before = now));
          requestAnimationFrame(look);
        };
        if (sample) requestAnimationFrame(look);
      }, !!process.env.CLIP_SAMPLE);
      await win.getByRole('button', { name: 'Play', exact: true }).click();
      await page.waitForTimeout(4000); // time itself: four seconds of playing
      await win.getByRole('button', { name: 'Pause' }).click();
      const f2 = await freezes(page);
      const frames = await page.evaluate(() => {
        const f = (window as unknown as { __f: { raf: number; vf: number; paints: number; gaps: number[] } }).__f;
        const gaps = f.gaps.slice(1).sort((a, b) => a - b);
        const v = document.querySelector('[data-edit-clip] video') as HTMLVideoElement;
        const q = v.getVideoPlaybackQuality();
        return { raf: f.raf, videoFrames: f.vf, pictures: f.paints, dropped: q.droppedVideoFrames, longestFrameMs: Math.round(gaps.at(-1) ?? 0), p95FrameMs: Math.round(gaps[Math.floor(gaps.length * 0.95)] ?? 0) };
      });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(1000); // time itself: the window's closing is read
      const readings = await page.evaluate(() => (window as unknown as Win).sensors.readings().map((r) => ({ name: r.name, ms: r.ms, input: r.input, data: r.data })));
      mkdirSync(`speed-rest/clip-${name}`, { recursive: true });
      writeFileSync(`speed-rest/clip-${name}/${rate}x-1.json`, JSON.stringify(readings));
      writeFileSync(`speed-rest/clip-${name}/${rate}x-frames.json`, JSON.stringify({ readMs, stillsMs, freezesScript: fs, freezesWindow: f0 - fs, freezesDragging: f1 - f0, freezesPlaying: f2 - f1, ...frames }));
      console.log(name, rate, JSON.stringify({ readMs, stillsMs, freezesScript: fs, freezesWindow: f0 - fs, freezesDragging: f1 - f0, freezesPlaying: f2 - f1, ...frames }));
    });
  }
}
