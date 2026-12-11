import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test, type Page } from '../e2e/base';
import { bmp, setUp } from '../e2e/folder';
import { judge, read, type Seen } from './numbered';

// PB-17b (Kiva, 2026-12-10: measure only, no guard): clips whose every frame carries its own number in its pixels
// are played through each type of content and a cut in the timeline's preview, while the screen itself is recorded
// (Chromium's screencast: what was shown, whatever drew it). The numbers read back give an exact table: frames shown,
// held, skipped, out of order, black, and what a cut showed between its two shots. Run by `npm run speed:pictures`,
// never on a PR. Results: speed-pictures/<case>.json and speed-pictures/summary.md.
const OUT = 'speed-pictures';
const FRAMES = 100, FPS = 25; // each clip: 4 s

// A clip of FRAMES numbered frames: eight columns across (seven bits of the number, then a bit that makes the count of
// white columns even), over a band of the clip's own colour (red: clip A, blue: clip B).
async function numbered(page: Page, blue: boolean): Promise<string> {
  await page.goto('about:blank');
  return page.evaluate(async ([frames, fps, blue]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 320, height: 180 });
    const ctx = canvas.getContext('2d')!;
    const stream = canvas.captureStream(0);
    const track = stream.getVideoTracks()[0] as MediaStreamTrack & { requestFrame(): void };
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm', videoBitsPerSecond: 2_000_000 });
    const parts: Blob[] = [];
    recorder.ondataavailable = (e) => parts.push(e.data);
    const paint = (n: number) => {
      const bits = Array.from({ length: 7 }, (_, i) => (n >> (6 - i)) & 1);
      bits.push(bits.reduce((a, b) => a + b, 0) % 2);
      bits.forEach((bit, i) => {
        ctx.fillStyle = bit ? '#fff' : '#000';
        ctx.fillRect(i * 40, 0, 40, 120);
      });
      ctx.fillStyle = blue ? '#1030e0' : '#e03010';
      ctx.fillRect(0, 120, 320, 60);
      track.requestFrame();
    };
    paint(0);
    recorder.start();
    const began = performance.now();
    for (let n = 0; n < frames; n++) {
      paint(n);
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, began + ((n + 1) * 1000) / fps - performance.now())));
    }
    recorder.stop();
    await new Promise((resolve) => (recorder.onstop = resolve));
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let text = '';
    for (const b of bytes) text += String.fromCharCode(b);
    return 'base64:' + btoa(text);
  }, [FRAMES, FPS, blue] as const);
}

const WORDS = 'Look at this leaf, close up, as the light comes through it from behind, and wait.'; // about 5 s of a row
const row = (n: number, files: string[], collage: boolean) => `## ${n} <!-- id: r${n} -->\nDialogue:\n${WORDS}\n\nFiles:\n${files.map((f) => `- ${f}\n`).join('')}\n${collage ? 'Timeline: collage\n\n' : ''}`;
// Each case: its rows' Files lines, whether a row shows them all at once, and whether its clip runs backwards.
const CASES: Record<string, { rows: string[][]; collage?: boolean; reversed?: boolean }> = {
  'video': { rows: [['assets/a.webm']] },
  'video-2x': { rows: [['assets/a.webm (edit: 2×)']] },
  'video-half': { rows: [['assets/a.webm (edit: 0.5×)']] },
  'reversed': { rows: [['assets/a.webm (edit: reversed)']], reversed: true },
  'reversed-2x': { rows: [['assets/a.webm (edit: 2×, reversed)']], reversed: true },
  'cut-reversed-reversed': { rows: [['assets/a.webm (edit: reversed)'], ['assets/b.webm (edit: reversed)']], reversed: true },
  'collage': { rows: [['assets/a.webm', 'assets/b.webm']], collage: true },
  'two-in-a-row': { rows: [['assets/a.webm', 'assets/b.webm']] },
  'cut-video-video': { rows: [['assets/a.webm'], ['assets/b.webm']] },
  'cut-photo-video': { rows: [['assets/photo.bmp'], ['assets/b.webm']] },
  'cut-video-photo': { rows: [['assets/a.webm'], ['assets/photo.bmp']] },
};

test.describe.configure({ mode: 'serial' });
const lines: string[] = [];
for (const [name, { rows, collage = false, reversed = false }] of Object.entries(CASES)) {
  test(name, async ({ page }) => {
    test.setTimeout(120_000);
    const a = await numbered(page, false), b = await numbered(page, true);
    await page.setViewportSize({ width: 960, height: 720 });
    await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
    await setUp(page, '#/Clip', { 'Clip/script.md': `# Clip\n\n${rows.map((files, i) => row(i + 1, files, collage)).join('')}`,
      'Clip/assets/a.webm': a, 'Clip/assets/b.webm': b, 'Clip/assets/photo.bmp': 'base64:' + bmp(320, 180).toString('base64') });
    await page.getByRole('button', { name: 'Make the preview big' }).click();
    await expect(page.locator('.preview .layer[data-ready]')).toHaveCount(1, { timeout: 15000 });
    await page.waitForTimeout(1500); // the first shot and the one after it are made ready
    // Where each picture of the first shot is on the screen (a collage has two), px.
    const boxes = await page.locator('.preview .layer[data-ready]').locator('.cut, .pic').evaluateAll((els) => els.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    }));

    const cdp = await page.context().newCDPSession(page);
    const frames: { data: string; t: number }[] = [];
    cdp.on('Page.screencastFrame', (f) => {
      frames.push({ data: f.data, t: f.metadata.timestamp! * 1000 });
      void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, everyNthFrame: 1 });
    const pressed = Date.now(); // the screencast's times are the same clock's
    await page.getByRole('button', { name: 'Play the script' }).click();
    await expect(page.getByRole('button', { name: 'Pause the script' })).toHaveCount(0, { timeout: 60000 });
    await cdp.send('Page.stopScreencast');

    const seen: Seen[][] = await read(page, frames.filter((f) => f.t >= pressed), boxes);
    const result = seen.map((list) => judge(list, !reversed));
    mkdirSync(OUT, { recursive: true });
    writeFileSync(`${OUT}/${name}.json`, JSON.stringify({ name, result, seen }));
    result.forEach((r, i) => lines.push(`| ${name}${result.length > 1 ? ` (${i + 1})` : ''} | ${r.screens} | ${r.shown} of ${r.due} | ${r.skipped} | ${r.backwards} | ${r.start} | ${r.jump} | ${r.longest} | ${r.black} | ${r.mixed} | ${r.cut} |`));
  });
}
test.afterAll(() => {
  if (!lines.length) return;
  const head = '| case | screen frames | clip frames shown | skipped | out of order | stood on its first frame (ms) | most frames passed over | longest hold after that (ms) | black | unreadable | at the cut |\n|---|---|---|---|---|---|---|---|---|---|---|\n';
  writeFileSync(`${OUT}/summary.md`, head + lines.join('\n') + '\n');
  console.log('\n' + head + lines.join('\n'));
});
