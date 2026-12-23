import { expect, test, type Locator, type Page, toFull } from './base';
import { readFile, setUp, webm } from './folder';

// Clip unification step 4 (Kiva's pick 2026-12-16): a clip on top's timing, Speed | Length | Fit its turn. Fit its
// turn lasts until the next clip in its place starts, else its row's end.
const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${fill}"/></svg>`;
const text = `# Inset

## 1 <!-- id: r1 -->
Dialogue:
One two three four five six seven eight nine ten eleven twelve.

Files:
- assets/sun.svg
- assets/face.svg (timeline)
- assets/moon.svg (timeline)

Timeline: inset assets/face.svg from 1 s for 1 s top left small, inset assets/moon.svg from 3 s for 1 s top left small

## 2 <!-- id: r2 -->
Dialogue:
Thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one.

Files:
- assets/sea.svg
`;
const files = { 'Inset/script.md': text, 'Inset/assets/sun.svg': svg('#b5651d'), 'Inset/assets/face.svg': svg('#2a5bd7'), 'Inset/assets/moon.svg': svg('#777777'), 'Inset/assets/sea.svg': svg('#1e6b45') };

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));
const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const script = (page: Page) => expect.poll(() => readFile(page, 'Inset/script.md'), { timeout: 15000 });
const stack = (page: Page) => timeline(page).locator('[data-open]');
async function opened(page: Page, clip: Locator) {
  await clip.click();
  await toFull(page); // TL-2d: a clip picked in the drawer stays there; its lines and panel are in Full
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await clip.hover();
  await clip.click();
  await expect(clip).toHaveAttribute('aria-pressed', 'false');
}

// TL-4: a clip on top's thumbnail in Write's strip opens Full with that clip picked.
test('a clip on top clicked in the row’s timeline strip opens Full with it picked', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const strip = page.getByRole('list', { name: 'Only on the timeline, row 1' });
  await expect(strip.getByRole('listitem')).toHaveCount(2);
  await strip.getByRole('button', { name: 'Show moon.svg on the timeline' }).click();
  const t = timeline(page);
  await expect(t.getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name: 'Full', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(t.getByRole('button', { name: /^Inset moon\.svg, 3 s in/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(t.getByRole('button', { name: /^Inset face\.svg, 1 s in/ })).toHaveAttribute('aria-pressed', 'false');
});

test('a clip on top fits its turn: to the next clip in its place, else its row’s end; Length types one', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  const face = t.getByRole('button', { name: /^Inset face\.svg, 1 s in, for 1 s/ });
  await opened(page, face);
  await face.click();
  const timing = t.getByRole('group', { name: 'Its end' });
  // A picture has no speed; its typed length is Exactly… (SW-2).
  await expect(timing.getByRole('button', { name: 'Exactly…' })).toHaveAttribute('aria-pressed', 'true');
  await expect(t.getByRole('group', { name: 'Speed' })).toHaveCount(0);
  await timing.getByRole('button', { name: 'Fit its turn' }).click();
  await script(page).toContain('- assets/face.svg (edit: fit turn) (timeline)');
  await script(page).toContain('Timeline: place on top left small: assets/face.svg from 1 s then assets/moon.svg');
  // Until moon starts, 2 s later.
  await expect(t.getByRole('button', { name: /^Inset face\.svg, 1 s in, for 2 s/ })).toBeVisible();
  await expect(t.getByText(/where the next clip in its place starts/)).toBeVisible();
  await expect(t.locator('[data-ready="fit"]')).toHaveCount(1); // SW-2: drawn as a stitch to the next clip
  // Length: exactly what is typed; the fit goes.
  await timing.getByRole('button', { name: 'Exactly…' }).click();
  await t.getByLabel('Length in seconds').fill('1.5');
  await t.getByLabel('Length in seconds').press('Enter');
  await script(page).toContain('Timeline: place on top left small: assets/face.svg from 1 s for 1.5 s');
  await script(page).not.toContain('fit turn');
});

// SW-2 (Kiva's go 2026-12-18 15:05Z): a video on top's start and end lines. Row 1's clip runs on under row 2, so the
// clip on top waits for it until "With its row"; its end's ready-mades write today's words.
const runs = `# Inset

## 1 <!-- id: r1 -->
Dialogue:
One two three.

Files:
- assets/long.webm

Timeline: clip runs

## 2 <!-- id: r2 -->
Dialogue:
Thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one.

Files:
- assets/sea.svg
- assets/sun.webm (timeline)

Timeline: inset assets/sun.webm from 0.5 s top left small
`;
test('a video on top: a plain one needs no click; With its row, a speed and each ready-made end write today’s words (SW-2)', async ({ page }) => {
  const long = await webm(page, 4000), sun = await webm(page, 1500);
  await setUp(page, '#/Inset', { 'Inset/script.md': runs, 'Inset/assets/long.webm': long, 'Inset/assets/sun.webm': sun, 'Inset/assets/sea.svg': svg('#1e6b45') });
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset sun\.webm/ });
  await opened(page, clip);
  await clip.click();
  const start = t.getByRole('group', { name: 'Its start' }), end = t.getByRole('group', { name: 'Its end' });
  // As written: after the clip running on, its own length.
  await expect(start.getByRole('button', { name: 'After the clip running on' })).toHaveAttribute('aria-pressed', 'true');
  await expect(end.getByRole('button', { name: 'Its own length' })).toHaveAttribute('aria-pressed', 'true');
  await start.getByRole('button', { name: 'With its row' }).click();
  await script(page).toContain('Timeline: place on top left small: assets/sun.webm from 0.5 s over run-on\n');
  await t.getByRole('group', { name: 'Speed' }).getByRole('button', { name: '2×' }).click();
  await script(page).toContain('- assets/sun.webm (edit: 2×) (timeline)');
  await end.getByRole('button', { name: 'Stop at the row’s end' }).click();
  await script(page).toContain('Timeline: place on top left small: assets/sun.webm from 0.5 s over run-on stops\n');
  await script(page).toContain('- assets/sun.webm (edit: 2×) (timeline)');
  await end.getByRole('button', { name: 'Fit its turn' }).click();
  await script(page).toContain('- assets/sun.webm (edit: fit turn) (timeline)');
  await end.getByRole('button', { name: 'Exactly…' }).click();
  await script(page).toMatch(/place on top left small: assets\/sun\.webm from 0\.5 s for [\d.]+ s over run-on\n/);
  await script(page).toContain('- assets/sun.webm (edit: fit row) (timeline)');
  await end.getByRole('button', { name: 'Its own length' }).click();
  await script(page).toContain('Timeline: place on top left small: assets/sun.webm from 0.5 s over run-on\n');
  await script(page).toContain('- assets/sun.webm (timeline)');
});
