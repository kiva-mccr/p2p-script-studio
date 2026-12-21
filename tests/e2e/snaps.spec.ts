import { expect, test, type Page, toFull } from './base';
import { readFileSync } from 'node:fs';
import { readFile, setUp } from './folder';

// One snapping rule (clip unification step 5, Kiva's pick 2026-12-16): a cut at a time and a row's length, dragged,
// land on the timeline's points (here a clip on top's start) within 8 px, with a dashed blue guide; Alt drags exactly.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${fill}"/></svg>`;
const script = example.replace('- assets/icons-ingredients.svg\n- assets/music-bed.mp3\n',
  '- assets/icons-ingredients.svg\n- assets/sun.svg (timeline)\n- assets/face.svg (timeline)\n- assets/music-bed.mp3\n\nTimeline: inset assets/face.svg from 1 s for 1 s\n');
const files = { 'Episode 03/script.md': script, 'Episode 03/assets/icons-ingredients.svg': svg('#2b67a8'), 'Episode 03/assets/sun.svg': svg('#b5651d'), 'Episode 03/assets/face.svg': svg('#3f8f4a') };
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));
const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const saved = (page: Page) => expect.poll(() => readFile(page, 'Episode 03/script.md'), { timeout: 15000 });

test('a cut at a time snaps to a clip on top’s start, with a dashed guide; with Alt it doesn’t snap', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await toFull(page);
  const seconds = Number((await t.locator('.panel strong').first().innerText()).match(/([\d.]+) s/)![1]);
  const bar = t.getByRole('group', { name: 'Cut at a time' });
  const line = bar.getByRole('button', { name: /^Picture 2 starts at/ });
  await bar.scrollIntoViewIfNeeded();
  const b = (await bar.locator('.bar').boundingBox())!, at = (await line.boundingBox())!;
  const x = (s: number) => b.x + (b.width * s) / seconds;
  // Let go 5 px past the clip on top's start (1 s into the row): it lands on 1 s.
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(x(1) + 5, at.y + at.height / 2, { steps: 6 });
  await expect(bar.locator('[data-snapped]')).toBeVisible();
  await page.mouse.up();
  await saved(page).toContain('Timeline: place fills: assets/icons-ingredients.svg then assets/sun.svg at 1 s, place on top');
  // With Alt held, no snapping.
  const now = (await line.boundingBox())!;
  await page.keyboard.down('Alt');
  await page.mouse.move(now.x + now.width / 2, now.y + now.height / 2);
  await page.mouse.down();
  await page.mouse.move(x(1) + 5, now.y + now.height / 2, { steps: 6 });
  await expect(bar.locator('[data-snapped]')).toHaveCount(0);
  await page.mouse.up();
  await page.keyboard.up('Alt');
  // (Where it lands is written to a tenth of a second, so 5 px either way can read the same: the guide is the test.)
});

test('a row’s length dragged snaps to where a clip on top ends', async ({ page }) => {
  const quiet = `# Quiet\n\n## 1 <!-- id: q1 -->\nDialogue:\nOne two three four five.\n\n## 2 <!-- id: q2 -->\nFiles:\n- assets/sun.svg\n- assets/face.svg (timeline)\n\nTimeline: inset assets/face.svg for 2.2 s\n\n## 3 <!-- id: q3 -->\nFiles:\n- assets/sun.svg\n`;
  await setUp(page, '#/Quiet', { 'Quiet/script.md': quiet, 'Quiet/assets/sun.svg': svg('#b5651d'), 'Quiet/assets/face.svg': svg('#3f8f4a') });
  const t = timeline(page);
  const row = t.getByRole('button', { name: /^Row 2 lasts / });
  await row.click();
  const edge = t.getByRole('button', { name: /^Drag to change the row's length/ });
  const at = (await edge.boundingBox())!, per = (await row.boundingBox())!.width / 3;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width / 2 - 0.8 * per + 5, at.y + at.height / 2, { steps: 5 });
  await expect(t.locator('.edge.snapped')).toBeVisible();
  await page.mouse.up();
  await saved2(page).toContain('Timeline: lasts 2.2 s, place on top: assets/face.svg for 2.2 s');
});
const saved2 = (page: Page) => expect.poll(() => readFile(page, 'Quiet/script.md'), { timeout: 15000 });
