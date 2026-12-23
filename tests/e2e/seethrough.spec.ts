import { expect, test } from './base';
import { colourAt, setUp } from './folder';
import { readFileSync } from 'node:fs';

// DR-3b: a see-through video (a WebM that carries how solid each point is, as Sketch's Save clip makes) as a clip on
// top lies over the picture: no black box, no white edge, in the timeline's preview and in the video.
// tests/e2e/fixtures/see-through.webm: 1 s, 160 × 90, a red box in the middle of nothing (made with ffmpeg, VP9).
const GREEN: [number, number, number] = [30, 107, 69];
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="rgb(${GREEN})"/></svg>`;
const text = (clip: string) => `# Over

## 1 <!-- id: r1 -->
Dialogue:
One two three four five six seven eight nine ten eleven twelve.

Files:
- assets/sea.svg
- assets/${clip} (timeline)

Timeline: place on top at 0% 0% size 100%: assets/${clip} from 0 s for 4 s
`;
const files = { 'Over/script.md': text('ring.webm'), 'Over/assets/sea.svg': svg, 'Over/assets/ring.webm': 'base64:' + readFileSync('tests/e2e/fixtures/see-through.webm').toString('base64') };
const near = (got: number[], want: number[], by = 40) => got.every((v, i) => Math.abs(v - want[i]) <= by);

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));

test('a see-through clip on top shows the picture through it in the preview: no box, no edge (DR-3b)', async ({ page }) => {
  await setUp(page, '#/Over', files);
  const screen = page.getByRole('region', { name: 'Timeline' }).locator('.screen');
  const box = screen.locator('[data-inset="assets/ring.webm"]');
  await expect(box).toHaveClass(/clear/);
  await expect(box).toHaveCSS('border-top-width', '0px');
  // The picture under it at a corner, the clip's red box near the middle (beside where the video's ▶ lies).
  await expect.poll(async () => {
    const [corner, middle] = await colourAt(page, screen, [[0.15, 0.8], [0.4, 0.4]]);
    return near(corner, GREEN) && middle[0] > 150 && middle[1] < 110;
  }).toBe(true);
});

test('an ordinary video on top keeps its black box and white edge (DR-3b)', async ({ page }) => {
  await setUp(page, '#/Over', { ...files, 'Over/script.md': text('plain.webm'), 'Over/assets/plain.webm': 'base64:' + readFileSync('tests/e2e/fixtures/finished.webm').toString('base64') });
  const box = page.getByRole('region', { name: 'Timeline' }).locator('.screen [data-inset="assets/plain.webm"]');
  await expect(box).toBeVisible();
  await expect(box).toHaveCSS('border-top-width', '2px');
  await expect(box).not.toHaveClass(/clear/);
});

test('the video shows the picture through a see-through clip on top (DR-3b)', async ({ page }) => {
  await setUp(page, '#/Over', files);
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Video (.mp4)' }).click();
  const preview = page.getByRole('region', { name: 'Preview' });
  const canvas = preview.locator('canvas');
  await expect(canvas).toBeVisible();
  const look = () => expect.poll(async () => {
    const [corner, middle] = await colourAt(page, canvas, [[0.15, 0.8], [0.4, 0.4]]);
    return near(corner, GREEN) && middle[0] > 150 && middle[1] < 110;
  }, { timeout: 15000 });
  await look().toBe(true);
  // Played, it is drawn by the file's own frame code (EX-36), a frame at a time.
  await preview.getByRole('button', { name: 'Play' }).click();
  await look().toBe(true);
});
