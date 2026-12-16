import { expect, test, type Locator, type Page } from './base';
import { readFile, setUp } from './folder';

// AS-22: clips in a small box over the picture, timed across rows (Kiva, 2026-12-14). AS-26 (Kiva, 2026-12-16, direction C):
// they are arranged in their row's panel, "On top of the picture"; the tiles show a small map and a thin line for each.
const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${fill}"/></svg>`;
const text = `# Inset

## 1 <!-- id: r1 -->
Dialogue:
One two three four five six seven eight nine ten eleven twelve.

Files:
- assets/sun.svg
- assets/face.svg (timeline)

Timeline: inset assets/face.svg from 1 s for 4 s top left small

## 2 <!-- id: r2 -->
Dialogue:
Thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty-one.

Files:
- assets/sea.svg
`;
const files = { 'Inset/script.md': text, 'Inset/assets/sun.svg': svg('#b5651d'), 'Inset/assets/face.svg': svg('#2a5bd7'), 'Inset/assets/sea.svg': svg('#1e6b45') };

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));

const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const onTop = (page: Page) => timeline(page).getByRole('region', { name: 'On top of the picture' });
const pickRow = (page: Page, n: number) => timeline(page).getByRole('button', { name: new RegExp(`^Row ${n} · `) }).click();
// A second clip over the same seconds, in the opposite corner.
const twoText = text.replace('- assets/face.svg (timeline)', '- assets/face.svg (timeline)\n- assets/moon.svg (timeline)').replace('top left small', 'top left small, inset assets/moon.svg from 2 s for 4 s');
const two = { ...files, 'Inset/script.md': twoText, 'Inset/assets/moon.svg': svg('#9b3d8f') };
// Drags `el` sideways by `dx` pixels, from a few pixels in from its left (scrolled into view first: the mouse can't).
async function slide(page: Page, el: Locator, dx: number, hold?: () => Promise<void>) {
  await el.scrollIntoViewIfNeeded();
  const at = (await el.boundingBox())!;
  await page.mouse.move(at.x + 4, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + 4 + dx, at.y + at.height / 2, { steps: 6 });
  await hold?.();
  await page.mouse.up();
}
const script = (page: Page) => expect.poll(() => readFile(page, 'Inset/script.md'), { timeout: 15000 });

test('a row with clips on top shows a map of their places, and each clip a line along the tiles (AS-26)', async ({ page }) => {
  await setUp(page, '#/Inset', two);
  const t = timeline(page);
  const row1 = t.getByRole('button', { name: /^Row 1 · / }), row2 = t.getByRole('button', { name: /^Row 2 · / });
  await expect(row1.locator('[data-map] [data-pip]')).toHaveCount(2);
  await expect(row2.locator('[data-map]')).toHaveCount(0);
  // face.svg runs from 1 s to 5 s, past row 1's end: its line goes on over row 2's tile.
  const line = (await t.locator('[data-trail="assets/face.svg"]').boundingBox())!, next = (await row2.boundingBox())!;
  expect(line.x + line.width).toBeGreaterThan(next.x + 10);
  // The two overlap in time: their lines are stepped, so each shows.
  const other = (await t.locator('[data-trail="assets/moon.svg"]').boundingBox())!;
  expect(Math.abs(other.y - line.y)).toBeGreaterThanOrEqual(3);
  // A click on the map picks its row.
  await row1.locator('[data-map]').click();
  await expect(row1).toHaveAttribute('aria-pressed', 'true');
  await expect(onTop(page)).toBeVisible();
});

test('a picked row arranges its clips on top: a line for each place, a box in the frame picks its clip (AS-26)', async ({ page }) => {
  await setUp(page, '#/Inset', two);
  await pickRow(page, 1);
  const section = onTop(page);
  await expect(section.locator('[data-place-line]')).toHaveCount(2);
  await expect(section.locator('[data-place-line="1"]')).toContainText('face.svg');
  await expect(section.locator('[data-place-line="2"]')).toContainText('moon.svg');
  // Nothing picked: two outlines, no box to drag. A click on one picks its clip, its bar and its controls.
  await expect(section.locator('[data-place-box]')).toHaveCount(0);
  await section.locator('[data-place-other="2"]').click();
  await expect(section.getByRole('button', { name: /^Inset moon\.svg/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(section.locator('[data-place-box]')).toBeVisible();
  await expect(section.locator('[data-place-other]')).toHaveCount(1);
  await expect(section.getByRole('group', { name: 'Corner' })).toBeVisible();
  // Row 2 has none: only a quiet Add.
  await pickRow(page, 2);
  await expect(section.locator('[data-place-line]')).toHaveCount(0);
  await expect(section.getByRole('button', { name: 'Add a clip on top' })).toBeVisible();
});

test('an inset clip shows over the preview; its panel moves it to a corner and sizes it (AS-22)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  await pickRow(page, 1);
  const clip = onTop(page).getByRole('button', { name: /^Inset face\.svg, 1 s in, for 4 s/ });
  await expect(clip).toBeVisible();
  // It is on top, not one of row 1's pictures: row 1 is one picture, no sequence.
  await expect(t.getByText('Sequence · 2')).toHaveCount(0);
  // The playhead is at the row's start, before the clip: the preview doesn't show it yet.
  await expect(page.locator('.screen [data-inset]')).toHaveCount(0);
  await clip.click();
  await t.getByRole('group', { name: 'Corner' }).getByRole('button', { name: 'Bottom right' }).click();
  await script(page).toContain('Timeline: inset assets/face.svg from 1 s for 4 s small');
  await t.getByRole('group', { name: 'Size' }).getByRole('button', { name: 'L' }).click();
  await script(page).toContain('Timeline: inset assets/face.svg from 1 s for 4 s large');
  await clip.focus();
  await page.keyboard.press('ArrowLeft');
  await script(page).toContain('inset assets/face.svg from 0.9 s for 4 s large');
});

test('dragging a bar on the strip moves the clip; past the dashed mark it goes to the next row, and the panel follows (AS-26)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  await pickRow(page, 1);
  const section = onTop(page);
  const bar = section.getByRole('button', { name: /^Inset face\.svg/ });
  const strip = (await section.locator('.strip').first().boundingBox())!;
  // A little to the right, inside the row: its delay changes.
  await slide(page, bar, strip.width * 0.08);
  await script(page).toMatch(/Timeline: inset assets\/face\.svg from 1\.[3-9] s for 4 s top left small/);
  // Let go past the dashed mark (row 1's end): it moves to row 2, its file line with it.
  const mark = (await section.locator('[data-row-end]').first().boundingBox())!;
  const at = (await bar.boundingBox())!;
  await slide(page, bar, mark.x + 20 - at.x);
  await script(page).toMatch(/## 2 [\s\S]*- assets\/face\.svg \(timeline\)[\s\S]*Timeline: inset assets\/face\.svg from [\d.]+ s for 4 s top left small/);
  expect(await readFile(page, 'Inset/script.md')).not.toMatch(/## 1 [\s\S]*face\.svg[\s\S]*## 2/);
  // Row 2 is the picked row now, and the clip still picked in its panel.
  await expect(t.getByRole('button', { name: /^Row 2 · / })).toHaveAttribute('aria-pressed', 'true');
  const moved = section.getByRole('button', { name: /^Inset face\.svg/ });
  await expect(moved).toHaveAttribute('aria-pressed', 'true');
  await expect(t.getByRole('group', { name: 'Corner' })).toBeVisible();
  await moved.focus();
  await page.keyboard.press('Delete');
  await script(page).not.toContain('face.svg');
});

test('the playing preview shows the inset in its corner (AS-22)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  // The playhead dragged to 2 s, inside the clip's 1 s to 5 s.
  const ruler = t.locator('.ruler');
  const box = (await ruler.boundingBox())!;
  const total = 21 * 60 / 160; // two rows read at the default pace: only roughly, so aim well inside the clip
  await page.mouse.click(box.x + (2.5 / total) * box.width, box.y + box.height / 2);
  const inset = page.locator('.screen [data-inset="assets/face.svg"]');
  await expect(inset).toBeVisible();
  const screen = (await page.locator('.screen:has([data-inset])').boundingBox())!;
  const b = (await inset.boundingBox())!;
  expect(b.x - screen.x).toBeLessThan(screen.width * 0.1);
  expect(b.y - screen.y).toBeLessThan(screen.height * 0.1);
  expect(b.width / screen.width).toBeCloseTo(0.24, 1);
});

test('an inset dragged far past the end stays on the timeline, near the end (AS-22)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  await pickRow(page, 1);
  await slide(page, onTop(page).getByRole('button', { name: /^Inset face\.svg/ }), 3000);
  await script(page).toMatch(/## 2 [\s\S]*Timeline: inset assets\/face\.svg from [\d.]+ s/);
  await expect(onTop(page).getByRole('button', { name: /^Inset face\.svg/ })).toBeVisible();
});

test('Add a clip on top puts one at the row’s start: a new file, or one reused from another script (AS-26)', async ({ page }) => {
  await setUp(page, '#/Inset', { ...files, 'Other/script.md': '# Other\n\n## 1 <!-- id: o1 -->\nFiles:\n- assets/moon.svg\n', 'Other/assets/moon.svg': svg('#777777') });
  const t = timeline(page);
  await pickRow(page, 2);
  const add = onTop(page).getByRole('button', { name: 'Add a clip on top' });
  await add.click();
  await expect(page.getByRole('menu', { name: 'Add a clip on top' }).getByRole('menuitem')).toHaveText(['Choose a file…', 'Reuse a file…']);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Choose a file…' }).click();
  await (await chooser).setFiles({ name: 'star.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg('#ffcc00')) });
  // At row 2's start: no delay written. It is picked, its row's section showing it.
  await script(page).toMatch(/## 2 [\s\S]*- assets\/star\.svg \(timeline\)[\s\S]*Timeline: inset assets\/star\.svg$/m);
  await expect(onTop(page).getByRole('button', { name: /^Inset star\.svg/ })).toHaveAttribute('aria-pressed', 'true');
  // Reuse a file… on row 1.
  await pickRow(page, 1);
  await add.click();
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  const box = page.getByRole('dialog');
  await box.getByRole('button', { name: /moon\.svg/ }).first().click();
  await box.getByRole('button', { name: 'Add to the picture' }).click();
  await script(page).toMatch(/## 1 [\s\S]*- assets\/moon\.svg \(timeline\)[\s\S]*Timeline: .*inset assets\/moon\.svg[\s\S]*## 2/);
  expect(await readFile(page, 'Inset/assets/moon.svg')).toContain('#777777');
  await expect(t.getByRole('button', { name: /^Inset moon\.svg/ })).toBeVisible();
});

test('a bar snaps to its row’s start; its panel sets a delay, the wait for a run-on, and opens Edit (Kiva, 2026-12-14)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  await pickRow(page, 1);
  const section = onTop(page);
  const bar = section.getByRole('button', { name: /^Inset face\.svg/ });
  const strip = (await section.locator('.strip').first().boundingBox())!;
  // Its start let go 5 px after the row's start: it lands on it exactly (no `from`).
  const at = (await bar.boundingBox())!;
  await slide(page, bar, strip.x + 5 - at.x, () => expect(section.locator('[data-snapped]')).toBeVisible());
  await script(page).toContain('Timeline: inset assets/face.svg for 4 s top left small');
  await expect(bar).toHaveAttribute('aria-pressed', 'true');
  // The panel: a delay typed, then the tick box off (`over run-on`).
  const delay = t.getByRole('spinbutton', { name: 'Delay in seconds' });
  await delay.fill('2');
  await delay.press('Enter');
  await script(page).toContain('inset assets/face.svg from 2 s for 4 s top left small');
  await t.getByRole('checkbox', { name: /a clip running on ends/ }).uncheck();
  await script(page).toContain('inset assets/face.svg from 2 s for 4 s top left small over run-on');
  await t.getByRole('button', { name: 'Edit…' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('an inset is placed anywhere from the frame, and two in different places show together (AS-25)', async ({ page }) => {
  await setUp(page, '#/Inset', two);
  const t = timeline(page);
  const ruler = t.locator('.ruler');
  await pickRow(page, 1);
  const box = (await ruler.boundingBox())!;
  await page.mouse.click(box.x + (2.5 / (21 * 60 / 160)) * box.width, box.y + box.height / 2);
  await expect(page.locator('.screen [data-inset]')).toHaveCount(2);
  // The frame's box moved by the arrow keys, then sized: written as a place set by hand.
  await onTop(page).getByRole('button', { name: /^Inset face\.svg/ }).click();
  const place = t.locator('[data-place-box]');
  await place.focus();
  await page.keyboard.press('ArrowRight');
  await script(page).toContain('inset assets/face.svg from 1 s for 4 s at 5% 4% size 24%');
  await page.keyboard.press('Shift+ArrowRight');
  await script(page).toContain('at 5% 4% size 25%');
  await expect(t.locator('[data-place-free]')).toBeVisible();
  // Dragged across the frame it follows the pointer; the preview's box goes with it.
  const b = (await place.boundingBox())!, frame = (await t.getByRole('group', { name: 'Where it plays in the picture' }).boundingBox())!;
  await page.mouse.move(b.x + 5, b.y + 5);
  await page.mouse.down();
  await page.mouse.move(b.x + 5 + frame.width * 0.3, b.y + 5 + frame.height * 0.3, { steps: 4 });
  await page.mouse.up();
  await script(page).toContain('at 35% 34% size 25%');
  const screen = (await page.locator('.screen:has([data-inset])').boundingBox())!;
  const shown = (await page.locator('.screen [data-inset="assets/face.svg"]').boundingBox())!;
  expect((shown.x - screen.x) / screen.width).toBeCloseTo(0.35, 1);
  // A corner button takes it back to a common place.
  await t.getByRole('group', { name: 'Corner' }).getByRole('button', { name: 'Top right' }).click();
  await script(page).toContain('inset assets/face.svg from 1 s for 4 s top right,'); // a place set by hand keeps no size: medium, unwritten
});
