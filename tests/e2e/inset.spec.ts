import { expect, test, type Page } from './base';
import { readFile, setUp } from './folder';

// AS-22: the inset track (Kiva, 2026-12-14, option A): clips in a small box over the picture, timed across rows.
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
const script = (page: Page) => expect.poll(() => readFile(page, 'Inset/script.md'), { timeout: 15000 });

test('an inset clip shows on its track and over the preview; the panel moves it to a corner and sizes it (AS-22)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset face\.svg, 1 s in, for 4 s/ });
  await expect(clip).toBeVisible();
  // It is the track's, not one of row 1's pictures: row 1 is one picture, no sequence.
  await expect(t.getByText('Sequence · 2')).toHaveCount(0);
  await clip.click();
  await t.getByRole('group', { name: 'Corner' }).getByRole('button', { name: 'Bottom right' }).click();
  await script(page).toContain('Timeline: inset assets/face.svg from 1 s for 4 s small');
  await t.getByRole('group', { name: 'Size' }).getByRole('button', { name: 'L' }).click();
  await script(page).toContain('Timeline: inset assets/face.svg from 1 s for 4 s large');
  // The preview shows it in its box while the playhead is over it, and not before.
  await t.getByRole('button', { name: /^Row 1 · / }).click();
  await expect(page.locator('.screen [data-inset]')).toHaveCount(0);
  await clip.click();
  await clip.focus();
  await page.keyboard.press('ArrowLeft');
  await script(page).toContain('inset assets/face.svg from 0.9 s for 4 s large');
});

test('dragging an inset clip past its row moves it, its file line with it; Delete takes it off (AS-22)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset face\.svg/ });
  const row1 = (await t.getByRole('button', { name: /^Row 1 · / }).boundingBox())!;
  const at = (await clip.boundingBox())!;
  await page.mouse.move(at.x + 10, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + 10 + row1.width, at.y + at.height / 2, { steps: 6 });
  await page.mouse.up();
  await script(page).toMatch(/## 2 [\s\S]*- assets\/face\.svg \(timeline\)[\s\S]*Timeline: inset assets\/face\.svg from [\d.]+ s for 4 s top left small/);
  expect(await readFile(page, 'Inset/script.md')).not.toMatch(/## 1 [\s\S]*face\.svg[\s\S]*## 2/);
  // It stays picked in its new row.
  const moved = t.getByRole('button', { name: /^Inset face\.svg/ });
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

test('an inset dragged far past the end stays on the track, near the end (AS-22)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset face\.svg/ });
  const at = (await clip.boundingBox())!;
  await page.mouse.move(at.x + 10, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + 3000, at.y + at.height / 2, { steps: 6 });
  await page.mouse.up();
  await script(page).toMatch(/## 2 [\s\S]*Timeline: inset assets\/face\.svg from [\d.]+ s/);
  await expect(t.getByRole('button', { name: /^Inset face\.svg/ })).toBeVisible();
});

test('Add on the inset track chooses a new file or reuses one from another script (Kiva, 2026-12-14)', async ({ page }) => {
  await setUp(page, '#/Inset', { ...files, 'Other/script.md': '# Other\n\n## 1 <!-- id: o1 -->\nFiles:\n- assets/moon.svg\n', 'Other/assets/moon.svg': svg('#777777') });
  const t = timeline(page);
  await t.getByRole('button', { name: 'Add to the inset track' }).click();
  await expect(page.getByRole('menu', { name: 'Add' }).getByRole('menuitem')).toHaveText(['Choose a file…', 'Reuse a file…']);
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  const box = page.getByRole('dialog');
  await box.getByRole('button', { name: /moon\.svg/ }).first().click();
  await box.getByRole('button', { name: 'Add to the inset track' }).click();
  await script(page).toMatch(/## 1 [\s\S]*- assets\/moon\.svg \(timeline\)[\s\S]*Timeline: .*inset assets\/moon\.svg[\s\S]*## 2/);
  expect(await readFile(page, 'Inset/assets/moon.svg')).toContain('#777777');
  await expect(t.getByRole('button', { name: /^Inset moon\.svg/ })).toBeVisible();
  // Choose a file… still copies a new one in.
  await t.getByRole('button', { name: 'Add to the inset track' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Choose a file…' }).click();
  await (await chooser).setFiles({ name: 'star.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg('#ffcc00')) });
  await script(page).toContain('inset assets/star.svg');
});

test('an inset snaps to a row start; its panel sets a delay, the wait for a run-on, and opens Edit (Kiva, 2026-12-14)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset face\.svg/ });
  const row2 = (await t.getByRole('button', { name: /^Row 2 · / }).boundingBox())!;
  const at = (await clip.boundingBox())!;
  // Its start let go 5 px short of row 2's start: it lands on it exactly (no `from`).
  await page.mouse.move(at.x + 10, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(row2.x - 5 + 10, at.y + at.height / 2, { steps: 6 });
  await expect(t.locator('[data-snapped]')).toBeVisible();
  await page.mouse.up();
  await script(page).toMatch(/## 2 [\s\S]*Timeline: inset assets\/face\.svg for 4 s top left small/);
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

test('an inset is placed anywhere from the small frame, and two in different places show together (AS-25)', async ({ page }) => {
  // A second clip over the same seconds, in the opposite corner.
  const two = text.replace('- assets/face.svg (timeline)', '- assets/face.svg (timeline)\n- assets/moon.svg (timeline)').replace('top left small', 'top left small, inset assets/moon.svg from 2 s for 4 s');
  await setUp(page, '#/Inset', { ...files, 'Inset/script.md': two, 'Inset/assets/moon.svg': svg('#9b3d8f') });
  const t = timeline(page);
  const ruler = t.locator('.ruler');
  const box = (await ruler.boundingBox())!;
  await page.mouse.click(box.x + (2.5 / (21 * 60 / 160)) * box.width, box.y + box.height / 2);
  await expect(page.locator('.screen [data-inset]')).toHaveCount(2);
  // The small frame's box moved by the arrow keys, then sized: written as a place set by hand.
  await t.getByRole('button', { name: /^Inset face\.svg/ }).click({ position: { x: 6, y: 10 } });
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
