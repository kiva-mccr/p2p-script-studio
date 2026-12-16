import { expect, test, type Locator, type Page } from './base';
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
// AS-26: the clips lie on the Pictures track as thin strips; pointing at one opens the stack upward, a line for each
// place. Open it, then let the strip come to rest on its line (the second hover waits for it to hold still).
const stack = (page: Page) => timeline(page).locator('[data-open]');
async function opened(page: Page, clip: Locator) {
  await clip.hover();
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await clip.hover();
}

test('an inset clip shows on its track and over the preview; the panel moves it to a corner and sizes it (AS-22)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset face\.svg, 1 s in, for 4 s/ });
  await expect(clip).toBeVisible();
  // It is the track's, not one of row 1's pictures: row 1 is one picture, no sequence.
  await expect(t.getByText('Sequence · 2')).toHaveCount(0);
  await opened(page, clip);
  await clip.click();
  await t.getByRole('group', { name: 'Corner' }).getByRole('button', { name: 'Bottom right' }).click();
  await script(page).toContain('Timeline: inset assets/face.svg from 1 s for 4 s small');
  await t.getByRole('group', { name: 'Size' }).getByRole('button', { name: 'L' }).click();
  await script(page).toContain('Timeline: inset assets/face.svg from 1 s for 4 s large');
  // The preview shows it in its box while the playhead is over it, and not before.
  await t.getByRole('button', { name: /^Row 1 · / }).click();
  await expect(page.locator('.screen [data-inset]')).toHaveCount(0);
  await opened(page, clip);
  await clip.click();
  await clip.focus();
  await page.keyboard.press('ArrowLeft');
  await script(page).toContain('inset assets/face.svg from 0.9 s for 4 s large');
});

test('dragging an inset clip past its row moves it, its file line with it; Delete takes it off (AS-22)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset face\.svg/ });
  await opened(page, clip);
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
  await opened(page, clip);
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
  await opened(page, clip);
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
  await opened(page, t.getByRole('button', { name: /^Inset face\.svg/ }));
  await t.getByRole('button', { name: /^Inset face\.svg/ }).click({ position: { x: 6, y: 10 } });
  const place = t.locator('[data-place-box]');
  await place.focus();
  await page.keyboard.press('ArrowRight');
  await script(page).toContain('inset assets/face.svg from 1 s for 4 s at 5% 4% size 24%');
  await page.keyboard.press('Shift+ArrowRight');
  await script(page).toContain('at 5% 4% size 25%');
  await expect(t.locator('[data-place-free]')).toBeVisible();
  // Dragged across the frame it follows the pointer; the preview's box goes with it. (The open stack's lines push the
  // panel down the drawer, which scrolls: bring it into view first.)
  await place.scrollIntoViewIfNeeded();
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

// AS-26 (Kiva's drawing, 2026-12-16): three places, two clips one after another in one of them.
const many = text
  .replace('- assets/face.svg (timeline)', '- assets/face.svg (timeline)\n- assets/moon.svg (timeline)\n- assets/star.svg (timeline)\n- assets/map.svg (timeline)')
  .replace('top left small', 'top left small, inset assets/moon.svg for 1.5 s bottom left small, inset assets/star.svg from 2 s for 1.5 s bottom left small, inset assets/map.svg from 0.5 s for 3 s at 40% 50% size 30%');
const manyFiles = { ...files, 'Inset/script.md': many, 'Inset/assets/moon.svg': svg('#9b3d8f'), 'Inset/assets/star.svg': svg('#ffcc00'), 'Inset/assets/map.svg': svg('#b42318') };
const strip = (page: Page, name: string) => timeline(page).getByRole('button', { name: new RegExp(`^Inset ${name}\\.svg`) });
const box = async (l: Locator) => (await l.boundingBox())!;

test('the inset clips lie on the Pictures track as strips, high places along the top, low along the bottom (AS-26)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page);
  await expect(stack(page)).toHaveAttribute('data-open', 'false');
  const tile = await box(t.getByRole('button', { name: /^Row 1 · / }));
  const face = await box(strip(page, 'face')), moon = await box(strip(page, 'moon')), map = await box(strip(page, 'map'));
  for (const s of [face, moon, map]) {
    expect(s.y).toBeGreaterThanOrEqual(tile.y);
    expect(s.y + s.height).toBeLessThanOrEqual(tile.y + tile.height + 1);
    expect(s.height).toBeLessThan(20);
  }
  expect(face.y + face.height).toBeLessThan(moon.y); // top left above bottom left
  expect(Math.abs(map.y - moon.y)).toBeGreaterThan(5); // two low places stepped apart
  // At rest the name is not shown, and a click on the tile beside a strip still picks its row.
  await expect(strip(page, 'face').getByText('face.svg')).toBeHidden();
  await t.getByRole('button', { name: /^Row 1 · / }).click({ position: { x: 4, y: tile.height / 2 } });
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toHaveAttribute('aria-pressed', 'true');
});

test('pointing at a strip opens the stack upward: a line for each place, the tiles holding still (AS-26)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page);
  const row = t.getByRole('button', { name: /^Row 1 · / });
  const tile = await box(row);
  const rest = await box(strip(page, 'face'));
  await opened(page, strip(page, 'face'));
  const [face, moon, star, map] = await Promise.all(['face', 'moon', 'star', 'map'].map((n) => box(strip(page, n))));
  const after = await box(row);
  expect(Math.abs(after.y - tile.y)).toBeLessThan(1);
  for (const s of [face, moon, star, map]) {
    expect(s.y + s.height).toBeLessThanOrEqual(after.y);
    await expect(strip(page, 'face').getByText('face.svg')).toBeVisible();
  }
  expect(moon.y).toBe(star.y); // one place, one line
  // Different places on lines that do not overlap: the first place used (moon's, from the row's start) is the bottom line.
  const lines = [face, moon, map].sort((a, b) => a.y - b.y);
  for (let i = 1; i < lines.length; i++) expect(lines[i].y).toBeGreaterThanOrEqual(lines[i - 1].y + lines[i - 1].height);
  expect(moon.y).toBeGreaterThan(face.y);
  expect(map.y).toBeGreaterThan(face.y); // map, from 0.5 s, the next line; face, from 1 s, the top
  await expect(t.getByRole('group', { name: 'Clips on top' }).getByText('Top left · small')).toBeVisible();
  await expect(t.getByRole('group', { name: 'Clips on top' }).getByText('Placed by hand')).toBeVisible();
  // From the strip's rest place up to its line, it stays open.
  await page.mouse.move(rest.x + 4, rest.y + rest.height / 2);
  await page.mouse.move(face.x + 4, face.y + face.height / 2, { steps: 8 });
  await page.waitForTimeout(400); // time itself is tested: longer than the quarter second it waits before closing
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  // Leaving closes it; a picked clip keeps it open.
  const ruler = await box(t.locator('.ruler'));
  await page.mouse.move(ruler.x + 4, ruler.y - 40);
  await expect(stack(page)).toHaveAttribute('data-open', 'false');
  await opened(page, strip(page, 'moon'));
  await strip(page, 'moon').click();
  await expect(strip(page, 'moon')).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.move(ruler.x + 4, ruler.y - 40);
  await page.waitForTimeout(400); // time itself is tested: past the quarter second, still open while picked
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await expect(t.getByRole('button', { name: 'Add a clip on top' })).toBeVisible();
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true });
  test('a tap on a closed strip opens the stack and picks the clip (AS-26)', async ({ page }) => {
    await setUp(page, '#/Inset', manyFiles);
    await expect(stack(page)).toHaveAttribute('data-open', 'false');
    await strip(page, 'map').tap();
    await expect(strip(page, 'map')).toHaveAttribute('aria-pressed', 'true');
    await expect(stack(page)).toHaveAttribute('data-open', 'true');
    await expect(timeline(page).getByText('Placed by hand').first()).toBeVisible();
  });
});

test('a strip given the keyboard focus opens the stack; in Review the strips open but change nothing (AS-26)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page);
  await strip(page, 'face').focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('button', { name: /^Review/ })).toHaveAttribute('aria-current', /.+/);
  await expect(t.getByRole('button', { name: 'Add to the inset track' })).toHaveCount(0);
  const face = strip(page, 'face');
  await expect(face).toHaveAttribute('aria-label', 'Inset face.svg, 1 s in, for 4 s');
  await opened(page, face);
  await expect(t.getByRole('button', { name: 'Add a clip on top' })).toHaveCount(0);
  const at = await box(face);
  await page.mouse.move(at.x + 10, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + 200, at.y + at.height / 2, { steps: 4 });
  await page.mouse.up();
  expect(await readFile(page, 'Inset/script.md')).toContain('inset assets/face.svg from 1 s for 4 s top left small');
});

test('Add in the open stack keeps it open until the chosen file is in (AS-26 review)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page);
  await opened(page, strip(page, 'face'));
  await t.getByRole('button', { name: 'Add a clip on top' }).click();
  // The menu is drawn outside the stack: going to it leaves the stack, which must not close it under the pointer.
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Choose a file…' }).hover();
  await page.waitForTimeout(400); // time itself is tested: past the quarter second the stack waits before closing
  await page.getByRole('menuitem', { name: 'Choose a file…' }).click();
  await page.waitForTimeout(400); // time itself is tested: the stack may close while the picker is up, its input must stay
  await (await chooser).setFiles({ name: 'sky.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg('#87ceeb')) });
  await script(page).toContain('inset assets/sky.svg');
});

test('a focused strip taken off with Delete lets the stack close (AS-26 review)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  // map is its row's last clip on top, so its strip leaves the page (the others keep theirs).
  await strip(page, 'map').focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await page.keyboard.press('Delete');
  await expect(strip(page, 'map')).toHaveCount(0);
  await expect(stack(page)).toHaveAttribute('data-open', 'false');
});

test('a clip on top lasting past its row runs on, or stops at the row’s end, with the row clip’s words (unification step 1)', async ({ page }) => {
  await setUp(page, '#/Inset', { ...files, 'Inset/script.md': text.replace('from 1 s for 4 s', 'from 1 s for 12 s') });
  const t = timeline(page);
  const clip = strip(page, 'face');
  await opened(page, clip);
  await clip.click();
  const choice = t.getByRole('group', { name: 'When it is longer than its row' });
  await expect(choice.getByRole('button')).toHaveText(['Run on under the next row', 'Stop at the row’s end']);
  await expect(choice.getByRole('button', { name: 'Run on under the next row' })).toHaveAttribute('aria-pressed', 'true');
  const long = (await clip.boundingBox())!.width;
  await choice.getByRole('button', { name: 'Stop at the row’s end' }).click();
  await script(page).toContain('inset assets/face.svg from 1 s for 12 s top left small stops');
  await expect.poll(async () => (await clip.boundingBox())!.width).toBeLessThan(long - 20);
  await choice.getByRole('button', { name: 'Run on under the next row' }).click();
  await script(page).toContain('inset assets/face.svg from 1 s for 12 s top left small\n');
  // A trim sets its length by hand: it no longer stops at the row's end (fresh-eyes review).
  await choice.getByRole('button', { name: 'Stop at the row’s end' }).click();
  await script(page).toContain('top left small stops');
  await clip.focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await script(page).toMatch(/inset assets\/face\.svg from 1 s for [\d.]+ s top left small\n/);
});
