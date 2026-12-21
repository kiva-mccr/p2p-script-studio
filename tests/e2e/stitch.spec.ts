import { expect, test, type Page, toFull } from './base';
import { readFile, setUp } from './folder';

// SW-1b (stitches step 1, Kiva's go 2026-12-17 18:26Z): a clip on top's end clicked, then a word, a row's edge or
// another clip's end; dropped on one; let go by a drag, a double-click or the panel; Ctrl+Z brings it back.
const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${fill}"/></svg>`;
const text = `# Stitch

## 1 <!-- id: r1 -->
Dialogue:
One two three four five six seven eight nine ten eleven twelve.

Files:
- assets/sun.svg
- assets/face.svg (timeline)

Timeline: inset assets/face.svg from 1 s for 2 s top left small

## 2 <!-- id: r2 -->
Dialogue:
Thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one.

Files:
- assets/sea.svg
`;
const files = { 'Stitch/script.md': text, 'Stitch/assets/sun.svg': svg('#b5651d'), 'Stitch/assets/face.svg': svg('#2a5bd7'), 'Stitch/assets/sea.svg': svg('#1e6b45') };

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));
const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const script = (page: Page) => expect.poll(() => readFile(page, 'Stitch/script.md'), { timeout: 15000 });
async function open(page: Page) {
  const clip = timeline(page).getByRole('button', { name: /^Inset face\.svg/ });
  await clip.click();
  await toFull(page); // TL-2d: a clip picked in the drawer stays there; its lines and panel are in Full
  await expect(timeline(page).locator('[data-open]')).toHaveAttribute('data-open', 'true');
  await expect.poll(async () => Math.round((await clip.boundingBox())!.height)).toBe(24);
  return clip;
}
const end = (page: Page, side: 'start' | 'end') => timeline(page).locator(`[data-clip-end="r1/0 ${side}"]`);
const center = async (page: Page, sel: ReturnType<Page['locator']>) => { const b = (await sel.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };

test('an end clicked, then a word, is stitched there; a double-click lets go, Ctrl+Z brings it back (SW-1b)', async ({ page }) => {
  await setUp(page, '#/Stitch', files);
  const t = timeline(page);
  await open(page);
  await expect(t.getByRole('button', { name: 'Stitch to the word seven', exact: true })).toHaveCount(0); // spots only while stitching
  await end(page, 'end').click();
  await expect(t.getByText(/Click what face\.svg’s end holds on to/)).toBeVisible();
  await t.getByRole('button', { name: 'Stitch to the word seven', exact: true }).click();
  await script(page).toContain('place on top left small: assets/face.svg from 1 s for 2 s to "seven"');
  await expect(t.getByRole('button', { name: 'Stitch to the word seven', exact: true })).toHaveCount(0);
  await expect(end(page, 'end')).toHaveClass(/sewn/);
  // The panel says it, and its timing is the stitch's.
  const ends = t.getByRole('group', { name: 'Its end' });
  await expect(ends.getByRole('button', { name: 'On “seven”' })).toBeVisible();
  await expect(ends.getByRole('button', { name: 'Exactly…' })).toHaveAttribute('aria-pressed', 'false');
  await end(page, 'end').dblclick();
  await script(page).toMatch(/place on top left small: assets\/face\.svg from 1 s\n/);
  await page.keyboard.press('Control+z');
  await script(page).toContain('to "seven"');
});

test('an end dropped on a row’s edge is stitched there; dragged anywhere else it lets go and keeps where it was dropped (SW-1b)', async ({ page }) => {
  await setUp(page, '#/Stitch', files);
  const t = timeline(page);
  await open(page);
  const from = await center(page, end(page, 'end'));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y, { steps: 4 });
  const edge = t.getByRole('button', { name: 'Stitch to: Row 2 starts' });
  await expect(edge).toBeVisible();
  const to = await center(page, edge);
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await page.mouse.up();
  await script(page).toContain('assets/face.svg from 1 s for 2 s to row r2 start');
  // Its end follows row 1: the clip now ends where row 2 starts.
  const row2 = (await t.getByRole('button', { name: /^Row 2 · / }).boundingBox())!;
  await expect.poll(async () => { const b = (await t.getByRole('button', { name: /^Inset face\.svg/ }).boundingBox())!; return Math.round(b.x + b.width - row2.x); }).toBeLessThanOrEqual(2);
  // Dragged back by hand (Alt: no snapping) and dropped on nothing, it lets go of the stitch.
  const again = await center(page, end(page, 'end'));
  await page.keyboard.down('Alt');
  await page.mouse.move(again.x, again.y);
  await page.mouse.down();
  await page.mouse.move(again.x - 60, again.y, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.up('Alt');
  await script(page).toMatch(/place on top left small: assets\/face\.svg from 1 s for [\d.]+ s\n/);
});

test('the panel picks a start, Esc stops picking, Let go frees it (SW-1b)', async ({ page }) => {
  await setUp(page, '#/Stitch', files);
  const t = timeline(page);
  await open(page); // it opens with the clip picked: its panel shows
  const stitches = t.getByRole('group', { name: 'Its start' });
  await stitches.getByRole('button', { name: 'Stitch to…' }).click();
  await expect(t.getByRole('button', { name: 'Stitch to the word three', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(t.getByRole('button', { name: 'Stitch to the word three', exact: true })).toHaveCount(0);
  await stitches.getByRole('button', { name: 'Stitch to…' }).click();
  await t.getByRole('button', { name: 'Stitch to the word three', exact: true }).click();
  await script(page).toContain('assets/face.svg from 1 s for 2 s from "three"');
  await expect(t.getByLabel('Delay in seconds')).toHaveCount(0);
  await stitches.getByRole('button', { name: 'Let go' }).click();
  await script(page).toMatch(/place on top left small: assets\/face\.svg from [\d.]+ s for 2 s\n/);
});

// SW-4 (Kiva's go 2026-12-18 14:46Z): halfway through a row where nothing is said, and a gap typed in the panel.
test('a start stitched halfway through a silent row, then given a gap typed in the panel (SW-4)', async ({ page }) => {
  const silent = text.replace('Dialogue:\nThirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one.\n\n', '');
  await setUp(page, '#/Stitch', { ...files, 'Stitch/script.md': silent });
  const t = timeline(page);
  await open(page);
  const stitches = t.getByRole('group', { name: 'Its start' });
  await stitches.getByRole('button', { name: 'Stitch to…' }).click();
  await expect(t.getByRole('button', { name: 'Stitch to: Halfway through row 1' })).toHaveCount(0); // row 1 has words
  await t.getByRole('button', { name: 'Stitch to: Halfway through row 2' }).click();
  await script(page).toMatch(/assets\/face\.svg from [\d.]+ s for 2 s from halfway through row r2\n/);
  await expect(stitches.getByRole('button', { name: 'On halfway through row 2' })).toBeVisible();
  const gap = stitches.getByLabel('Its start: gap in seconds');
  await gap.fill('0.5');
  await gap.press('Enter');
  await script(page).toContain('from 0.5 s before halfway through row r2');
  await stitches.getByRole('button', { name: /gap before, click to switch/ }).click();
  await script(page).toContain('from 0.5 s after halfway through row r2');
  await gap.fill('0');
  await gap.press('Enter');
  await script(page).toMatch(/from halfway through row r2\n/);
});
