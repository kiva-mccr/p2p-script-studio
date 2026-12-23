import { expect, test, type Locator, type Page, toFull, pickLayout } from './base';
import { readFile, setUp, webm } from './folder';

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
// A whole clip stays before the script's end when dragged (Kiva 2026-12-17 18:14Z): row 2 is shorter than 4 s, so the
// tests that move a clip into it use a 2 s one.
const short = { ...files, 'Inset/script.md': text.replace('from 1 s for 4 s', 'from 1 s for 2 s') };

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));

const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const script = (page: Page) => expect.poll(() => readFile(page, 'Inset/script.md'), { timeout: 15000 });
// AS-26: the clips lie on the Pictures track as thin strips; a click on one in the drawer (AS-29: never pointing alone)
// picks it, and Full (TL-2c, by the drawer's "Change it in Full", TL-2d) has the stack open, a line for each place. Go there, let the strip come to rest
// on its line, and click it again so nothing is picked, as the tests start from.
const stack = (page: Page) => timeline(page).locator('[data-open]');
const layout = (page: Page, name: string) => timeline(page).getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name, exact: true });
async function opened(page: Page, clip: Locator) {
  await clip.click();
  await toFull(page);
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  // Rising to its line takes 0.18 s: once it is there (a full line's height), pointed at where it is. A hover while it
  // rose could scroll the drawer's body to reach it.
  await expect.poll(async () => Math.round((await clip.boundingBox())!.height)).toBe(24);
  const at = (await clip.boundingBox())!;
  await page.mouse.move(at.x + 20, at.y + at.height / 2);
  await clip.click();
  await expect(clip).toHaveAttribute('aria-pressed', 'false');
}

test('an inset clip shows on its track and over the preview; the panel moves it to a spot and sizes it (AS-22, step 7)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset face\.svg, 1 s in, for 4 s/ });
  await expect(clip).toBeVisible();
  // It is the track's, not one of row 1's pictures: row 1 is one picture, no sequence.
  await expect(t.getByText('Sequence · 2')).toHaveCount(0);
  await opened(page, clip);
  await clip.click();
  // A spot in the old words' place keeps the old words; a size keeps the spot (step 7: S M L Full, a quarter to whole).
  await t.getByRole('group', { name: 'Spot' }).getByRole('button', { name: 'Bottom right' }).click();
  await script(page).toContain('Timeline: place on bottom right small: assets/face.svg from 1 s for 4 s');
  await t.getByRole('group', { name: 'Size' }).getByRole('button', { name: 'L', exact: true }).click();
  await script(page).toContain('Timeline: place on top at 46% 46% size 50%: assets/face.svg from 1 s for 4 s');
  // The preview shows it in its box while the playhead is over it, and not before.
  await t.getByRole('button', { name: /^Row 1 · / }).click();
  await expect(page.locator('.screen [data-inset]')).toHaveCount(0);
  await opened(page, clip);
  await clip.click();
  await clip.focus();
  await page.keyboard.press('ArrowLeft');
  await script(page).toContain('place on top at 46% 46% size 50%: assets/face.svg from 0.9 s for 4 s');
});

test('dragging an inset clip past its row moves it, its file line with it; Delete takes it off (AS-22)', async ({ page }) => {
  await setUp(page, '#/Inset', short);
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset face\.svg/ });
  await opened(page, clip);
  const row1 = (await t.getByRole('button', { name: /^Row 1 · / }).boundingBox())!;
  const at = (await clip.boundingBox())!;
  await page.mouse.move(at.x + 10, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + 10 + row1.width, at.y + at.height / 2, { steps: 6 });
  await page.mouse.up();
  await script(page).toMatch(/## 2 [\s\S]*- assets\/face\.svg \(timeline\)[\s\S]*Timeline: place on top left small: assets\/face\.svg from [\d.]+ s for 2 s/);
  expect(await readFile(page, 'Inset/script.md')).not.toMatch(/## 1 [\s\S]*face\.svg[\s\S]*## 2/);
  // It stays picked in its new row.
  const moved = t.getByRole('button', { name: /^Inset face\.svg/ });
  await expect(moved).toHaveAttribute('aria-pressed', 'true');
  await expect(t.getByRole('group', { name: 'Spot' })).toBeVisible();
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
  await setUp(page, '#/Inset', short);
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset face\.svg/ });
  await opened(page, clip);
  const at = (await clip.boundingBox())!;
  await page.mouse.move(at.x + 10, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + 3000, at.y + at.height / 2, { steps: 6 });
  await page.mouse.up();
  await script(page).toMatch(/## 2 [\s\S]*Timeline: place on top left small: assets\/face\.svg from [\d.]+ s/);
  await expect(t.getByRole('button', { name: /^Inset face\.svg/ })).toBeVisible();
});

test('Add in the open stack chooses a new file or reuses one from another script (Kiva, 2026-12-14)', async ({ page }) => {
  await setUp(page, '#/Inset', { ...files, 'Other/script.md': '# Other\n\n## 1 <!-- id: o1 -->\nFiles:\n- assets/moon.svg\n', 'Other/assets/moon.svg': svg('#777777') });
  const t = timeline(page);
  // #845 (Kiva, 2026-12-17: "Just remove it"): no slim Inset line under the voice-over any more.
  await expect(t.getByRole('group', { name: 'Inset track' })).toHaveCount(0);
  await opened(page, strip(page, 'face'));
  await t.getByRole('button', { name: 'Add a clip on top' }).click();
  await expect(page.getByRole('menu', { name: 'Add' }).getByRole('menuitem')).toHaveText(['Choose a file…', 'Reuse a file…']);
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  const box = page.getByRole('dialog');
  await box.getByRole('button', { name: /moon\.svg/ }).first().click();
  await box.getByRole('button', { name: 'Add to the clips on top' }).click();
  await script(page).toMatch(/## 1 [\s\S]*- assets\/moon\.svg \(timeline\)[\s\S]*Timeline: .*place on top: assets\/moon\.svg[\s\S]*## 2/);
  expect(await readFile(page, 'Inset/assets/moon.svg')).toContain('#777777');
  await expect(t.getByRole('button', { name: /^Inset moon\.svg/ })).toBeVisible();
});

test("a row's picture line Add chooses a file or reuses one from another script (#846)", async ({ page }) => {
  await setUp(page, '#/Inset', { ...files, 'Other/script.md': '# Other\n\n## 1 <!-- id: o1 -->\nFiles:\n- assets/moon.svg\n', 'Other/assets/moon.svg': svg('#777777') });
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await toFull(page);
  await t.getByRole('button', { name: 'Add a picture to row 2' }).click();
  await expect(page.getByRole('menu', { name: 'Add' }).getByRole('menuitem')).toHaveText(['Choose a file…', 'Reuse a file…']);
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  const box = page.getByRole('dialog', { name: 'Reuse a file' });
  await box.getByRole('button', { name: /moon\.svg/ }).first().click();
  await box.getByRole('button', { name: 'Add to row 2' }).click();
  await script(page).toMatch(/## 2 [\s\S]*- assets\/sea\.svg\n- assets\/moon\.svg \(timeline\)/);
  expect(await readFile(page, 'Inset/assets/moon.svg')).toContain('#777777');
  // Choose a file… still copies a new one in, on the timeline only.
  await t.getByRole('button', { name: 'Add a picture to row 2' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Choose a file…' }).click();
  await (await chooser).setFiles({ name: 'star.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg('#ffcc00')) });
  await script(page).toMatch(/- assets\/moon\.svg \(timeline\)\n- assets\/star\.svg \(timeline\)/);
});

test('an inset snaps to a row start; its panel sets a delay, the wait for a run-on, and opens Edit (Kiva, 2026-12-14)', async ({ page }) => {
  await setUp(page, '#/Inset', short);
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
  await script(page).toMatch(/## 2 [\s\S]*Timeline: place on top left small: assets\/face\.svg for 2 s/);
  // The panel: a delay typed (SW-2: on its Timing's start line).
  const delay = t.getByRole('spinbutton', { name: 'Delay in seconds' });
  await delay.fill('2');
  await delay.press('Enter');
  await script(page).toContain('place on top left small: assets/face.svg from 2 s for 2 s');
  await t.getByRole('button', { name: 'Edit…' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('an inset is placed anywhere from its panel and the preview, and two in different places show together (AS-25, step 7)', async ({ page }) => {
  // A second clip over the same seconds, in the opposite corner.
  const two = text.replace('- assets/face.svg (timeline)', '- assets/face.svg (timeline)\n- assets/moon.svg (timeline)').replace('top left small', 'top left small, inset assets/moon.svg from 2 s for 4 s');
  await setUp(page, '#/Inset', { ...files, 'Inset/script.md': two, 'Inset/assets/moon.svg': svg('#9b3d8f') });
  const t = timeline(page);
  const ruler = t.locator('.ruler');
  const box = (await ruler.boundingBox())!;
  await page.mouse.click(box.x + (2.5 / (21 * 60 / 160)) * box.width, box.y + box.height / 2);
  await expect(page.locator('.screen [data-inset]')).toHaveCount(2);
  // H typed: written as a place set by hand, shown as Custom.
  await opened(page, t.getByRole('button', { name: /^Inset face\.svg/ }));
  await t.getByRole('button', { name: /^Inset face\.svg/ }).click({ position: { x: 6, y: 10 } });
  await t.getByRole('spinbutton', { name: 'Across, % of the frame' }).fill('5');
  await page.keyboard.press('Tab');
  await script(page).toContain('place on top at 5% 4% size 24%: assets/face.svg from 1 s for 4 s');
  await expect(t.locator('[data-place-free]')).toHaveText('Custom');
  // Its box on the preview dragged with Alt held (no snapping) follows the pointer exactly.
  const grab = page.locator('.screen [data-grab="at 5% 4% size 24%"]');
  await grab.scrollIntoViewIfNeeded();
  const b = (await grab.boundingBox())!, screen = (await page.locator('.screen:has([data-inset])').boundingBox())!;
  await page.keyboard.down('Alt');
  const hold = { x: b.x + b.width * 0.25, y: b.y + b.height * 0.25 }; // on the box itself: clear of its corner and middle dots, bigger on Full's preview
  await page.mouse.move(hold.x, hold.y);
  await page.mouse.down();
  await page.mouse.move(hold.x + screen.width * 0.3, hold.y + screen.height * 0.3, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.up('Alt');
  await script(page).toContain('at 35% 34% size 24%');
  const shown = (await page.locator('.screen [data-inset="assets/face.svg"]').boundingBox())!;
  expect((shown.x - screen.x) / screen.width).toBeCloseTo(0.35, 1);
  // A spot takes it to one of the nine, at its size: back in the old words where they fit.
  await t.getByRole('group', { name: 'Spot' }).getByRole('button', { name: 'Top right' }).click();
  await script(page).toContain('place on top right small: assets/face.svg from 1 s for 4 s,');
  await t.getByRole('group', { name: 'Spot' }).getByRole('button', { name: 'Top', exact: true }).click();
  await script(page).toContain('place on top at 38% 4% size 24%: assets/face.svg from 1 s for 4 s,');
});

test('a clip on top clicked on the preview opens its panel; a click away lets its handles go (step 7)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  const ruler = await t.locator('.ruler').boundingBox();
  await page.mouse.click(ruler!.x + (2 / (21 * 60 / 160)) * ruler!.width, ruler!.y + ruler!.height / 2);
  const grab = page.locator('.screen [data-grab="top left small"]');
  await grab.click();
  await toFull(page); // TL-2d: a clip picked in the drawer stays there; its lines and panel are in Full
  await expect(t.getByRole('group', { name: 'Spot' }).getByRole('button', { name: 'Top left' })).toHaveAttribute('aria-pressed', 'true');
  await expect(grab.locator('[data-handle]')).toHaveCount(5);
  const s = (await page.locator('.screen:has([data-grab])').boundingBox())!;
  await page.mouse.click(s.x + s.width * 0.7, s.y + s.height * 0.7);
  await expect(grab.locator('[data-handle]')).toHaveCount(0);
});

test('a picked clip on top loses its handles and outline while the playhead is outside its time, and gets them back (Kiva 2026-12-19)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  const ruler = () => box(t.locator('.ruler'));
  const r = await ruler();
  await page.mouse.click(r.x + (2 / (21 * 60 / 160)) * r.width, r.y + r.height / 2);
  const grab = page.locator('.screen [data-grab="top left small"]');
  await grab.click();
  await toFull(page); // TL-2d: a clip picked in the drawer stays there; its lines and panel are in Full
  await expect(grab.locator('[data-handle]')).toHaveCount(5);
  const face = await box(strip(page, 'face')), now = await ruler(); // face.svg: from 1 s to 5 s
  await page.mouse.click(face.x + face.width + 30, now.y + now.height / 2); // past its end
  await expect(page.locator('.screen [data-grab]')).toHaveCount(0);
  await expect(page.locator('.screen [data-outline]')).toHaveCount(0);
  await expect(t.getByRole('group', { name: 'Spot' }).getByRole('button', { name: 'Top left' })).toHaveAttribute('aria-pressed', 'true'); // still picked
  await page.mouse.click(face.x + 20, now.y + now.height / 2);
  await expect(grab.locator('[data-handle]')).toHaveCount(5);
});

test('sizing a clip on top from its middle dot follows the pointer smoothly, its middle kept still (Kiva 2026-12-18)', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page);
  const ruler = await t.locator('.ruler').boundingBox();
  await page.mouse.click(ruler!.x + (2 / (21 * 60 / 160)) * ruler!.width, ruler!.y + ruler!.height / 2);
  const grab = page.locator('.screen [data-grab="top left small"]');
  await grab.click();
  const dot = await box(grab.locator('[data-handle="mid"]'));
  const s = await box(page.locator('.screen:has([data-grab])'));
  const before = await box(grab), mid = before.x + before.width / 2;
  // Alt: no snapping, so each pixel the pointer moves must show (it used to step by whole percents, edges in turn).
  await page.keyboard.down('Alt');
  await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2);
  await page.mouse.down();
  const widths: number[] = [];
  for (let i = 1; i <= 7; i++) { // (it sits near the frame's left edge: further, the frame would push it right)
    await page.mouse.move(dot.x + dot.width / 2 + i * 2, dot.y + dot.height / 2);
    const b = await grab.evaluate((e) => e.getBoundingClientRect().toJSON() as DOMRect);
    expect(Math.abs(b.x + b.width / 2 - mid)).toBeLessThan(0.75);
    widths.push(b.width);
  }
  for (let i = 1; i < widths.length; i++) expect(widths[i]).toBeGreaterThan(widths[i - 1]);
  await page.mouse.up();
  await page.keyboard.up('Alt');
  // Let go: written in whole percents, its middle where it was.
  await script(page).toMatch(/top at \d+% \d+% size \d+%: assets\/face\.svg/);
  const [, x, y, w] = (await page.locator('.screen [data-grab^="at "]').getAttribute('data-grab'))!.match(/at (\d+)% (\d+)% size (\d+)%/)!.map(Number);
  expect(Math.abs(((x + w / 2) / 100) * s.width - (mid - s.x))).toBeLessThan(s.width * 0.006);
  expect(y).toBeGreaterThanOrEqual(0);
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

test('a click on a strip in the drawer picks it there, and "Change it in Full" opens Full with it picked: a line for each place above the tiles (AS-26, TL-2c, TL-2d)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page);
  const row = t.getByRole('button', { name: /^Row 1 · / });
  await expect(stack(page)).toHaveAttribute('data-open', 'false');
  // Kiva 2026-12-21: the click doesn't take you to Full; the drawer's line names the clip and offers the way.
  await strip(page, 'face').click();
  await expect(strip(page, 'face')).toHaveAttribute('aria-pressed', 'true');
  await expect(layout(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
  await expect(t.locator('.oneline b')).toHaveText('Clip on top · face.svg');
  await expect(stack(page)).toHaveAttribute('data-open', 'false');
  // Esc lets it go, still in the drawer; so does a click on a row's tile.
  await page.keyboard.press('Escape');
  await expect(strip(page, 'face')).toHaveAttribute('aria-pressed', 'false');
  await expect(layout(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
  await strip(page, 'face').click();
  await t.getByRole('button', { name: 'Change it in Full' }).click();
  await expect(layout(page, 'Full')).toHaveAttribute('aria-pressed', 'true');
  await expect(strip(page, 'face')).toHaveAttribute('aria-pressed', 'true');
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await expect(t.getByLabel('Delay in seconds')).toBeVisible(); // its panel, in Full
  await expect.poll(async () => Math.round((await box(strip(page, 'face'))).height)).toBe(24);
  const [face, moon, star, map] = await Promise.all(['face', 'moon', 'star', 'map'].map((n) => box(strip(page, n))));
  const tile = await box(row);
  for (const s of [face, moon, star, map]) expect(s.y + s.height).toBeLessThanOrEqual(tile.y);
  await expect(strip(page, 'face').getByText('face.svg')).toBeVisible();
  expect(moon.y).toBe(star.y); // one place, one line
  // Different places on lines that do not overlap: the first place used (moon's, from the row's start) is the bottom line.
  const lines = [face, moon, map].sort((a, b) => a.y - b.y);
  for (let i = 1; i < lines.length; i++) expect(lines[i].y).toBeGreaterThanOrEqual(lines[i - 1].y + lines[i - 1].height);
  expect(moon.y).toBeGreaterThan(face.y);
  expect(map.y).toBeGreaterThan(face.y); // map, from 0.5 s, the next line; face, from 1 s, the top
  await expect(t.getByRole('group', { name: 'Clips on top' }).locator('.lname', { hasText: 'Top left · small' })).toBeVisible();
  await expect(t.getByRole('group', { name: 'Clips on top' }).getByText('Placed by hand', { exact: true })).toBeVisible();
  await expect(t.getByRole('button', { name: 'Add a clip on top' })).toBeVisible();
  // Back in the drawer the clip is let go, so the drawer stays the drawer.
  await layout(page, 'Drawer').click();
  await expect(stack(page)).toHaveAttribute('data-open', 'false');
  await expect(strip(page, 'face')).toHaveAttribute('aria-pressed', 'false');
  await expect(layout(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
});

test.describe('on a touch screen', () => {
  test.use({ hasTouch: true });
  test('a tap on a closed strip opens the stack and picks the clip (AS-26)', async ({ page }) => {
    await setUp(page, '#/Inset', manyFiles);
    await expect(stack(page)).toHaveAttribute('data-open', 'false');
    await strip(page, 'map').tap();
    await expect(strip(page, 'map')).toHaveAttribute('aria-pressed', 'true');
    await toFull(page); // TL-2d: a clip picked in the drawer stays there; its lines and panel are in Full
    await expect(stack(page)).toHaveAttribute('data-open', 'true');
    await expect(timeline(page).getByText('Placed by hand').first()).toBeVisible();
  });
});

test('Enter on a strip in the drawer picks it, and Full has it picked; in Review a strip opens Full and changes nothing (AS-26, TL-2c)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page);
  await strip(page, 'face').focus();
  // In the drawer the keys change nothing: the clip is where it was.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(strip(page, 'face')).toHaveAttribute('aria-pressed', 'true');
  await expect(layout(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
  await toFull(page);
  await expect(strip(page, 'face')).toHaveAttribute('aria-pressed', 'true');
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  expect(await readFile(page, 'Inset/script.md')).toContain('inset assets/face.svg from 1 s for 4 s top left small');
  await page.keyboard.press('Escape'); // the clip
  await page.keyboard.press('Escape'); // the layout
  await expect(layout(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: /^Review/ }).click();
  await expect(page.getByRole('button', { name: /^Review/ })).toHaveAttribute('aria-current', /.+/);
  await expect(t.getByRole('button', { name: /^Add a picture to row/ })).toHaveCount(0);
  const face = strip(page, 'face');
  await expect(face).toHaveAttribute('aria-label', 'Inset face.svg, 1 s in, for 4 s');
  await face.click();
  await expect(layout(page, 'Full')).toHaveAttribute('aria-pressed', 'true');
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await expect.poll(async () => Math.round((await box(face)).height)).toBe(24);
  await expect(face).toHaveAttribute('aria-pressed', 'false');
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
  await script(page).toContain(': assets/sky.svg');
});

test('a focused strip taken off with Delete, where its line is; in the drawer Delete does nothing (AS-26 review, TL-2c)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  // map is its row's last clip on top, so its strip leaves the page (the others keep theirs).
  await strip(page, 'map').focus();
  await page.keyboard.press('Delete');
  await expect(strip(page, 'map')).toHaveCount(1);
  await toFull(page);
  await strip(page, 'map').focus();
  await page.keyboard.press('Delete');
  await expect(strip(page, 'map')).toHaveCount(0);
  await expect(stack(page)).toHaveAttribute('data-open', 'true'); // the lines stay: they are the layout's
});

test('a clip on top lasting past its row runs on, or stops at the row’s end, with the row clip’s words (unification step 1, SW-2)', async ({ page }) => {
  await setUp(page, '#/Inset', { ...files, 'Inset/script.md': text.replace('from 1 s for 4 s', 'from 1 s for 12 s') });
  const t = timeline(page);
  const clip = strip(page, 'face');
  await opened(page, clip);
  await clip.click();
  // SW-2: its end line; a picture's typed length is Exactly…, and Stop caps it.
  const choice = t.getByRole('group', { name: 'Its end' });
  await expect(choice.getByRole('button')).toHaveText(['Its own length', 'Stop at the row’s end', 'Fit its turn', 'Exactly…', 'Stitch to…']);
  await expect(choice.getByRole('button', { name: 'Exactly…' })).toHaveAttribute('aria-pressed', 'true');
  const long = (await clip.boundingBox())!.width;
  await choice.getByRole('button', { name: 'Stop at the row’s end' }).click();
  await script(page).toContain('place on top left small: assets/face.svg from 1 s for 12 s stops');
  await expect.poll(async () => (await clip.boundingBox())!.width).toBeLessThan(long - 20);
  await expect(t.locator('[data-ready="stops"]')).toHaveCount(1); // SW-2: drawn as a stitch to its row's end
  await choice.getByRole('button', { name: 'Exactly…' }).click();
  await expect(t.locator('[data-ready="stops"]')).toHaveCount(0);
  await script(page).toContain('place on top left small: assets/face.svg from 1 s for 12 s\n');
  // A trim sets its length by hand: it no longer stops at the row's end (fresh-eyes review).
  await choice.getByRole('button', { name: 'Stop at the row’s end' }).click();
  await script(page).toContain('assets/face.svg from 1 s for 12 s stops');
  await clip.focus();
  await page.keyboard.press('Shift+ArrowLeft');
  await script(page).toMatch(/place on top left small: assets\/face\.svg from 1 s for [\d.]+ s\n/);
  // Fit its turn with no clip after it in its place: drawn as a stitch to its row's end (SW-2).
  await choice.getByRole('button', { name: 'Fit its turn' }).click();
  await script(page).toContain('- assets/face.svg (edit: fit turn) (timeline)');
  await expect(t.locator('[data-ready="fit"]')).toHaveCount(1);
});

// AS-29 (Kiva's picks, 2026-12-16): editing the stack.
test('pointing never opens anything; a picked clip is let go with Esc or a click on a row’s tile, and the lines stay (AS-29, TL-2b)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page), face = strip(page, 'face');
  await face.hover();
  await page.waitForTimeout(400); // time itself is tested: pointing alone never opens it
  await expect(stack(page)).toHaveAttribute('data-open', 'false');
  await expect(layout(page, 'Drawer')).toHaveAttribute('aria-pressed', 'true');
  await expect(face).toHaveAttribute('title', /^face\.svg · 4 s · Top left · small: click to open$/);
  await face.click();
  await toFull(page); // TL-2d: a clip picked in the drawer stays there; its lines and panel are in Full
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await expect(face).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(face).toHaveAttribute('aria-pressed', 'false');
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await expect(layout(page, 'Full')).toHaveAttribute('aria-pressed', 'true');
  await face.click();
  await expect(face).toHaveAttribute('aria-pressed', 'true');
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await expect(face).toHaveAttribute('aria-pressed', 'false');
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await expect(t.getByRole('button', { name: 'Close the clips on top' })).toHaveCount(0);
  await expect(t.getByRole('button', { name: /^Pin/ })).toHaveCount(0);
});

// Kiva 2026-12-16: "they keep closing on me and stuff moving around". How far the tiles' top moved at most, read every
// frame while `run` works.
async function tileMoves(page: Page, run: () => Promise<unknown>) {
  await page.evaluate(() => {
    const w = window as unknown as { moves: number[] | null };
    const moves: number[] = (w.moves = []);
    const tile = () => document.querySelector('[aria-label="Timeline"] .blk')!.getBoundingClientRect().top;
    const at = tile();
    // Read just after each frame is drawn (a frame's callback runs before a ResizeObserver has put things right).
    const look = () => setTimeout(() => { if (w.moves === moves) (moves.push(Math.abs(tile() - at)), requestAnimationFrame(look)); });
    requestAnimationFrame(look);
  });
  await run();
  await page.waitForTimeout(400); // time itself is tested: every frame of the 0.4 s after is read
  return Math.max(0, ...(await page.evaluate(() => { const w = window as unknown as { moves: number[] | null }; const m = w.moves!; w.moves = null; return m; })));
}

test('in Full the tiles never move: picking a clip or a row, letting go, or losing a line’s clip (2026-12-16, TL-2b)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page);
  await toFull(page);
  await expect(t.getByText('Click a row or a clip on top to change it here.')).toBeVisible();
  await expect.poll(async () => Math.round((await box(strip(page, 'face'))).height)).toBe(24);
  expect(await tileMoves(page, () => strip(page, 'face').click())).toBeLessThan(1);
  await expect(t.getByLabel('Delay in seconds')).toBeVisible();
  // face goes to moon's place: its own line stays (an empty line is taken off by hand), the tiles hold.
  const spot = t.getByRole('group', { name: 'Spot' }).getByRole('button', { name: 'Bottom left' });
  await spot.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400); // time itself is tested: the page scrolls smoothly
  expect(await tileMoves(page, () => spot.click())).toBeLessThan(1);
  // Esc lets the clip go: the lines stay and the panel's place stays.
  expect(await tileMoves(page, () => page.keyboard.press('Escape'))).toBeLessThan(1);
  await expect(t.getByText('Click a row or a clip on top to change it here.')).toBeVisible();
  await t.getByRole('button', { name: /^Row 2 · / }).hover(); // pointed at first: the test scrolls it into view
  expect(await tileMoves(page, () => t.getByRole('button', { name: /^Row 2 · / }).click())).toBeLessThan(1);
  expect(await tileMoves(page, () => t.getByRole('button', { name: /^Row 2 · / }).click())).toBeLessThan(1);
});

test('the timeline’s own controls leave the clip on top picked; a row’s tile lets it go (2026-12-16)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page), face = strip(page, 'face');
  await face.click();
  const open = async () => {
    await toFull(page); // TL-2d: a clip picked in the drawer stays there; its lines and panel are in Full
    await expect(stack(page)).toHaveAttribute('data-open', 'true');
    await expect(face).toHaveAttribute('aria-pressed', 'true');
  };
  await t.getByRole('button', { name: 'Zoom in' }).click();
  await open();
  await t.getByRole('button', { name: /^View/ }).click();
  await expect(t.getByRole('group', { name: 'View', exact: true })).toBeVisible();
  await t.getByRole('button', { name: /^View/ }).click();
  await open();
  await t.getByLabel('Delay in seconds').click();
  await open();
  await t.getByRole('button', { name: 'Scroll right' }).click();
  await open();
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await expect(face).toHaveAttribute('aria-pressed', 'false');
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
});

test('a clip dragged onto another line takes that place, sliding past a clip there; its ends trim and stop at the next clip (AS-29)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page);
  await opened(page, strip(page, 'moon'));
  // Lines from the bottom: moon's place (bottom left), map's (by hand), face's (top left).
  const moon = await box(strip(page, 'moon')), face = await box(strip(page, 'face'));
  expect(face.y).toBeLessThan(moon.y);
  await page.mouse.move(moon.x + moon.width / 2, moon.y + moon.height / 2);
  await page.mouse.down();
  await page.mouse.move(moon.x + moon.width / 2, face.y + face.height / 2, { steps: 6 });
  // It lifts and follows the pointer; the dashed box lands after face, the room before face being too short.
  await expect(t.locator('[data-landing]')).toBeVisible();
  const landing = await box(t.locator('[data-landing]'));
  expect(Math.abs(landing.y - face.y)).toBeLessThan(2);
  expect(landing.x).toBeGreaterThanOrEqual(face.x + face.width - 2);
  await page.mouse.up();
  await script(page).toMatch(/place on top left small: assets\/moon\.svg from [\d.]+ s for 1\.5 s/);
  expect(await readFile(page, 'Inset/script.md')).not.toContain('moon.svg for 1.5 s bottom left small');

  // The left end of face, dragged right with Alt (no snapping): it starts later and ends where it did. The stack is
  // still open: moon is picked.
  await strip(page, 'face').hover();
  const f = await box(strip(page, 'face'));
  await page.keyboard.down('Alt');
  await page.mouse.move(f.x + 3, f.y + f.height / 2);
  await page.mouse.down();
  await page.mouse.move(f.x + 3 + f.width / 4, f.y + f.height / 2, { steps: 5 });
  await page.mouse.up();
  await page.keyboard.up('Alt');
  await script(page).toMatch(/place on top left small: assets\/face\.svg from (?!1 s)[\d.]+ s for (?!4 s)[\d.]+ s/);
  const [, from, len] = (await readFile(page, 'Inset/script.md')).match(/: assets\/face\.svg from ([\d.]+) s for ([\d.]+) s/)!;
  expect(Number(from) + Number(len)).toBeCloseTo(5, 0);
  expect(Number(from)).toBeGreaterThan(1.5);

  // face's right end, dragged far right, stops at the next clip in its line: moon, moved right after it just now. Its
  // left end, dragged far left, stops at the line's start (nothing before it there).
  const trim = async (x: number, by: number) => {
    const f = await box(strip(page, 'face'));
    await page.keyboard.down('Alt');
    await page.mouse.move(x === 0 ? f.x + 3 : f.x + f.width - 3, f.y + f.height / 2);
    await page.mouse.down();
    await page.mouse.move((x === 0 ? f.x + 3 : f.x + f.width - 3) + by, f.y + f.height / 2, { steps: 5 });
    await page.mouse.up();
    await page.keyboard.up('Alt');
  };
  await trim(1, 400);
  const grown = await box(strip(page, 'face')), next = await box(strip(page, 'moon'));
  expect(Math.abs(grown.y - next.y)).toBeLessThan(2); // one line
  expect(grown.x + grown.width).toBeLessThanOrEqual(next.x + 2);
  await trim(0, -2000);
  await script(page).toMatch(/place on top left small: assets\/face\.svg for 5 s/);
  // The keys keep to the line too: Shift+→ can't grow face into moon, → can't move it there.
  await strip(page, 'face').focus();
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(500); // time itself is tested: nothing is written
  expect(await readFile(page, 'Inset/script.md')).toMatch(/place on top left small: assets\/face\.svg for 5 s/);
});

test('a press on a closed strip that slips a few pixels only opens it, never moves it (AS-29 review)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const s = await box(strip(page, 'moon'));
  await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2);
  await page.mouse.down();
  await page.mouse.move(s.x + s.width / 2 + 30, s.y - 60, { steps: 4 });
  await page.mouse.up();
  await toFull(page); // TL-2d: a clip picked in the drawer stays there; its lines and panel are in Full
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await page.waitForTimeout(500); // time itself is tested: nothing is written
  expect(await readFile(page, 'Inset/script.md')).toContain('inset assets/moon.svg for 1.5 s bottom left small');
});

test('the Now badge beside the playhead\'s dot picks a clip on show; pointing at a clip outlines its box on the preview (AS-29)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page);
  const face = await box(strip(page, 'face'));
  const ruler = await box(t.locator('.ruler'));
  await page.mouse.click(face.x + 6, ruler.y + ruler.height / 2); // just after 1 s: moon, map and face on show
  const now = t.getByRole('group', { name: 'Clips on top now' });
  await expect(now.getByRole('button')).toHaveCount(3);
  await expect(now.getByRole('button').first()).toHaveAccessibleName('Pick face.svg'); // the top line's, in front
  // Beside the playhead's red dot on the ruler, on its right (Kiva, 2026-12-16).
  const grip = await box(t.locator('.grip')), badge = await box(now);
  expect(badge.x).toBeGreaterThan(grip.x + grip.width / 2 + 7);
  expect(badge.x).toBeLessThan(grip.x + grip.width / 2 + 20);
  expect(Math.abs(badge.y + badge.height / 2 - (grip.y + 11))).toBeLessThan(4);
  await strip(page, 'map').hover();
  await expect(page.locator('.screen [data-outline="on"]')).toBeVisible();
  await strip(page, 'star').hover(); // from 2 s: not on show now
  await expect(page.locator('.screen [data-outline="away"]')).toBeVisible();
  await now.getByRole('button', { name: 'Pick moon.svg' }).click();
  await expect(strip(page, 'moon')).toHaveAttribute('aria-pressed', 'true');
  await toFull(page); // TL-2d: a clip picked in the drawer stays there; its lines and panel are in Full
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await expect(now).toHaveCount(0); // only while closed
  await expect(t.locator('.tracks > .head')).toHaveClass(/over/); // the playhead runs up through the open stack
});

test('a file dragged in from the computer onto the open lines lands on the line under the pointer (AS-29)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page);
  await toFull(page); // TL-2c: the lines, and so a drop onto them, are in Full
  const tile = await box(t.getByRole('button', { name: /^Row 1 · / }));
  const dataTransfer = await page.evaluateHandle((svg) => {
    const d = new DataTransfer();
    d.items.add(new File([svg], 'sky.svg', { type: 'image/svg+xml' }));
    return d;
  }, svg('#87ceeb'));
  const target = stack(page);
  await target.dispatchEvent('dragenter', { dataTransfer, clientX: tile.x + 20, clientY: tile.y + 40 });
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  await strip(page, 'face').hover({ trial: true }); // let the lines come to rest
  await page.waitForTimeout(300); // time itself is tested: the room grows over 0.18 s
  const face = await box(strip(page, 'face'));
  const at = { dataTransfer, clientX: face.x + face.width + 30, clientY: face.y + face.height / 2 };
  await target.dispatchEvent('dragover', at);
  await expect(t.locator('[data-landing]')).toBeVisible();
  await target.dispatchEvent('drop', at);
  await script(page).toMatch(/place on top left small: assets\/sky\.svg from [\d.]+ s/);
  await script(page).toContain('- assets/sky.svg (timeline)');
});

// AS-29b: the lines as layers, front first in the front matter.
const lineName = (page: Page, key: string) => timeline(page).locator(`[data-line="${key}"] .lname`);
test('a line picked up by its name and dragged to the top goes in front, its clips with it; ↑ ↓ move it a line (AS-29b)', async ({ page }) => {
  await setUp(page, '#/Inset', manyFiles);
  const t = timeline(page);
  await opened(page, strip(page, 'moon'));
  // Bottom first: moon's place (bottom left), map's (by hand), face's (top left, in front).
  await expect(t.locator('[data-line="top left small"] .lname')).toContainText('front');
  // Picked up where it holds no clip (moon covers its name, at its start).
  const line = await box(t.locator('[data-line="bottom left small"]'));
  await page.mouse.move(line.x + line.width - 20, line.y + line.height / 2);
  await page.mouse.down();
  await page.mouse.move(line.x + line.width - 20, line.y + line.height / 2 - 60, { steps: 8 });
  await expect(t.locator('.slot')).toBeVisible(); // a dashed slot where it lands
  await page.mouse.up();
  await script(page).toContain('layers: [bottom left small, top left small, at 40% 50% size 30%]');
  await expect(lineName(page, 'bottom left small')).toContainText('front');
  await expect.poll(async () => (await box(strip(page, 'moon'))).y).toBeLessThan((await box(strip(page, 'face'))).y);
  // A click on a line (where it holds no clip) chooses it: its ↑ ↓ are in the header.
  const top = await box(t.locator('[data-line="top left small"]'));
  await page.mouse.click(top.x + top.width - 20, top.y + top.height / 2);
  await t.getByRole('button', { name: 'Move Top left · small down a line, further back' }).click();
  await script(page).toContain('layers: [bottom left small, at 40% 50% size 30%, top left small]');
  await expect(t.getByRole('button', { name: 'Move Top left · small down a line, further back' })).toBeDisabled();
  // A picked clip's line is chosen too.
  await strip(page, 'map').click();
  await t.getByRole('button', { name: 'Move Placed by hand up a line, further in front' }).click();
  await script(page).toContain('layers: [at 40% 50% size 30%, bottom left small, top left small]');
});

// "+ Line placed by hand" went (Kiva, 2026-12-17): an empty line comes from the script's layers.
test('no "+ Line placed by hand"; an empty line placed by hand has its box dragged on the preview, and can go (AS-29b)', async ({ page }) => {
  await setUp(page, '#/Inset', { ...manyFiles, 'Inset/script.md': `---\nlayers: [at 35% 35% size 30%, top left small, at 40% 50% size 30%, bottom left small]\n---\n\n${many}` });
  const t = timeline(page);
  const face = await box(strip(page, 'face'));
  const ruler = await box(t.locator('.ruler'));
  await page.mouse.click(face.x + 6, ruler.y + ruler.height / 2); // the playhead in: the preview shows
  await opened(page, strip(page, 'face'));
  await expect(t.getByRole('button', { name: /Line placed by hand/ })).toHaveCount(0);
  const fresh = await box(t.locator('[data-line="at 35% 35% size 30%"]'));
  await page.mouse.click(fresh.x + fresh.width - 20, fresh.y + fresh.height / 2);
  // Chosen (a click where it holds no clip), its place is outlined on the preview, dashed (nothing on show there), and dragged to a new spot.
  const outline = page.locator('.screen [data-outline="away"]');
  await expect(outline).toBeVisible();
  await page.locator('.screen:has([data-outline])').scrollIntoViewIfNeeded();
  const o = await box(outline), screen = await box(page.locator('.screen:has([data-outline])'));
  await page.mouse.move(o.x + o.width / 2, o.y + o.height / 2);
  await page.mouse.down();
  await page.mouse.move(o.x + o.width / 2 - screen.width * 0.3, o.y + o.height / 2 + screen.height * 0.25, { steps: 6 });
  await page.mouse.up();
  await script(page).toContain('layers: [at 4% 60% size 30%, top left small'); // its left edge snapped to the 4% margin
  await expect(stack(page)).toHaveAttribute('data-open', 'true');
  // A clip in a place set by hand moves with its place: map's, from the preview too.
  await strip(page, 'map').click();
  // (Picked, its box has handles: the dot in its middle sizes it, so it is grabbed beside the dot.)
  const m = await box(page.locator('.screen [data-outline]'));
  await page.mouse.move(m.x + m.width / 4, m.y + m.height / 2);
  await page.mouse.down();
  await page.mouse.move(m.x + m.width / 4 + screen.width * 0.1, m.y + m.height / 2, { steps: 4 });
  await page.mouse.up();
  await script(page).toMatch(/place on top at 50% 50% size 30%: assets\/map\.svg from 0\.5 s for 3 s/);
  await script(page).toContain('at 50% 50% size 30%, bottom left small]');
  // One Ctrl+Z puts the place back whole, its clips and its line; Ctrl+Y moves it again.
  await page.keyboard.press('Control+z');
  await script(page).toMatch(/inset assets\/map\.svg from 0\.5 s for 3 s at 40% 50% size 30%/);
  await script(page).toContain('at 40% 50% size 30%, bottom left small]');
  await page.keyboard.press('Control+y');
  await script(page).toContain('at 50% 50% size 30%, bottom left small]');
  // The empty line goes with its ×.
  const empty = await box(t.locator('[data-line="at 4% 60% size 30%"]'));
  await page.mouse.click(empty.x + empty.width - 20, empty.y + empty.height / 2);
  await t.getByRole('button', { name: 'Take off the empty line Placed by hand' }).click();
  await script(page).toContain('layers: [top left small, at 50% 50% size 30%, bottom left small]');
});

// Plays the two clips (a then b in one corner) on a computer four times slower and gives each frame from a's start to
// b's end: the clip whose picture shows in the corner (a box not made ready ahead), "!" when it has no frame, and how
// far in it is.
type Studio = { open(files: Record<string, string>, name: string): Promise<void> };
const twoClips = async (page: Page) => [await webm(page, 3000, false, 160, 90), await webm(page, 3000, true, 160, 90)];
async function cornerFrames(page: Page, studio: Studio, [a, b]: string[]) {
  const cut = text.replace('- assets/face.svg (timeline)', '- assets/a.webm (timeline)\n- assets/b.webm (timeline)')
    .replace('inset assets/face.svg from 1 s for 4 s top left small', 'inset assets/a.webm from 0.5 s for 2 s top left small, inset assets/b.webm from 2.5 s for 2 s top left small');
  await studio.open({ ...files, 'Inset/script.md': cut, 'Inset/assets/a.webm': a, 'Inset/assets/b.webm': b }, 'Inset');
  await expect(page.getByRole('button', { name: 'Play the script' })).toBeVisible({ timeout: 15000 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.evaluate(() => {
    const w = window as unknown as { frames: string[]; watched: boolean; watch(): void };
    [w.frames, w.watched] = [[], false];
    w.watch = () => {
      const t0 = performance.now();
      const tick = () => {
        const shown = [...document.querySelectorAll<HTMLElement>('.screen .inset[data-inset]')].filter((d) => getComputedStyle(d).opacity !== '0');
        const top = shown.at(-1), v = top?.querySelector('video');
        w.frames.push(top && v ? `${top.dataset.inset!.slice(7, 8)}${v.readyState >= 2 ? '' : '!'}${v.currentTime.toFixed(2)}` : '-');
        if (performance.now() - t0 < 5500) requestAnimationFrame(tick);
        else w.watched = true;
      };
      requestAnimationFrame(tick);
    };
  });
  await page.getByRole('button', { name: 'Play the script' }).click();
  await page.evaluate(() => (window as unknown as { watch(): void }).watch());
  await expect.poll(() => page.evaluate(() => (window as unknown as { watched: boolean }).watched), { timeout: 20000, intervals: [500] }).toBe(true);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const frames = await page.evaluate(() => (window as unknown as { frames: string[] }).frames);
  const from = frames.findIndex((f) => f.startsWith('a')), to = frames.findLastIndex((f) => f.startsWith('b'));
  expect(from).toBeGreaterThanOrEqual(0);
  expect(to).toBeGreaterThan(from);
  return frames.slice(from, to + 1);
}

// Inset cuts (Kiva, 2026-12-17: "the insets don't cut smoothly"): a clip on top got its player only at its cut, so its
// box stood black 80 to 370 ms, then the clip ran late and jumped. On every frame from the first clip's start to the
// second's end, the corner shows a video with a frame, and the second shows from its first frame on time.
test('a clip on top cuts to the next in its place on its frame, never a black box (KP-66)', async ({ page, studio }) => {
  const span = await cornerFrames(page, studio, await twoClips(page));
  expect(span.filter((f) => f === '-' || f.includes('!'))).toEqual([]); // never an empty or black corner
  const first = span.find((f) => f.startsWith('b'))!;
  expect(Number(first.slice(1))).toBeLessThan(0.15); // the second clip starts at its start, not late
});

// KP-66: a clip whose file comes late (b's given to its player 3 s after asked) has no frame at its cut: the clip
// before it stands in its place, on a frame, until b has one or for 0.6 s at most, never black at the cut.
test('a clip on top with no frame yet at its cut leaves the one before it standing (KP-66)', async ({ page, studio }) => {
  const clips = await twoClips(page);
  await page.addInitScript((size) => {
    const make = URL.createObjectURL, late = new Set<string>();
    URL.createObjectURL = (o: Blob | MediaSource) => {
      const url = make(o);
      if (o instanceof Blob && o.size === size) late.add(url); // b's file, by its size
      return url;
    };
    const set = (el: HTMLMediaElement, v: string, put: (v: string) => void) => (late.has(v) ? setTimeout(() => put(v), 3000) : put(v));
    const src = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src')!;
    Object.defineProperty(HTMLMediaElement.prototype, 'src', { ...src, set(this: HTMLMediaElement, v: string) { set(this, v, (x) => src.set!.call(this, x)); } });
    const setAttribute = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (this: Element, name: string, v: string) {
      if (this instanceof HTMLMediaElement && name === 'src') return set(this, v, (x) => setAttribute.call(this, name, x));
      setAttribute.call(this, name, v);
    };
  }, Buffer.from(clips[1].slice(7), 'base64').length);
  const span = await cornerFrames(page, studio, clips);
  const cut = span.findIndex((f) => f.startsWith('a') && Number(f.slice(1)) > 1.9);
  expect(cut).toBeGreaterThanOrEqual(0);
  // Right after a's turn ends, a few frames on: still a, on a frame (held), not an empty or black corner.
  expect(span.slice(cut, cut + 8).filter((f) => !/^a\d/.test(f))).toEqual([]);
});

// Kiva 2026-12-17 ("these should stay locked to the left of the timeline … you may need to reference"), pick B: each
// line's name is a tag held at the timeline's left edge as it scrolls, in front of the clips; a press on it reaches
// the clip under it. The header's Add and Close stay in view too.
test('the open lines keep their names at the left edge as the timeline scrolls, and a press on a name reaches its clip', async ({ page }) => {
  const long = many + Array.from({ length: 8 }, (_, i) => `## ${i + 3} <!-- id: r${i + 3} -->\nDialogue:\n${'Words to read for a while. '.repeat(4)}\n\nFiles:\n- assets/sea.svg\n`).join('\n');
  await setUp(page, '#/Inset', { ...manyFiles, 'Inset/script.md': long });
  const t = timeline(page);
  for (let i = 0; i < 3; i++) await t.getByRole('button', { name: 'Zoom in' }).click();
  await opened(page, strip(page, 'face'));
  const names = t.locator('[data-line] .place');
  await expect(names).toHaveCount(3);
  // Scrolled so face (top left) starts under its line's name: a press on the name picks face.
  const sc = t.locator('.scroll').first();
  const start = await box(sc), was = await box(strip(page, 'face'));
  await sc.evaluate((el, by) => (el.scrollLeft += by), was.x - start.x - 20);
  const tag = await box(t.locator('[data-line="top left small"] .place'));
  await expect.poll(async () => (await box(strip(page, 'face'))).x).toBeLessThan(tag.x + tag.width / 2);
  await page.mouse.click(tag.x + tag.width / 2, tag.y + tag.height / 2);
  await expect(strip(page, 'face')).toHaveAttribute('aria-pressed', 'true');
  // Scrolled far along, every name is still at the left edge, and the header's Add at the right.
  await sc.evaluate((el) => (el.scrollLeft = el.scrollWidth - el.clientWidth));
  const view = await box(sc);
  await expect.poll(async () => (await sc.evaluate((el) => el.scrollLeft)) > 200).toBe(true);
  for (const n of await names.all()) {
    const b = await box(n);
    expect(b.x).toBeGreaterThanOrEqual(view.x - 1);
    expect(b.x).toBeLessThan(view.x + 12);
    await expect(n).toBeVisible();
  }
  const add = await box(t.getByRole('button', { name: 'Add a clip on top' }));
  expect(add.x + add.width).toBeLessThanOrEqual(view.x + view.width + 1);
});

// TL-2b (Kiva's pick 2026-12-21, "Lines always there"): filling the window, the lines for clips on top are part of the
// layout: picking a clip moves neither the tiles, the ruler nor the preview (the tiles dropped 86 px in Full, the
// preview rose 86 px in Big preview). There is no Close; Esc unpicks first, then goes back to the drawer, where the
// lines are closed again.
test('in Full and Big preview the lines for clips on top are always there, and picking a clip moves nothing', async ({ page }) => {
  await setUp(page, '#/Inset', files);
  const t = timeline(page), clip = strip(page, 'face');
  const layoutButton = (name: string) => t.getByRole('group', { name: 'Timeline layout' }).getByRole('button', { name, exact: true });
  const top = async (selector: string) => Math.round((await t.locator(selector).first().boundingBox())!.y);
  await expect(t.getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await expect(stack(page)).toHaveAttribute('data-open', 'false');
  const tops = () => Promise.all(['.ruler', '.pics', '.preview.docked', '.slider'].map(top));
  for (const layout of ['Full', 'Big preview']) {
    await pickLayout(page, layout);
    await expect(stack(page)).toHaveAttribute('data-open', 'true');
    await expect(t.getByRole('group', { name: 'Clips on top' }).locator('.line').first()).toBeVisible();
    await expect(t.getByRole('button', { name: 'Close the clips on top' })).toHaveCount(0);
    await expect.poll(async () => Math.round((await clip.boundingBox())!.height)).toBe(24); // risen to its line
    const before = await tops();
    expect(before[2], `${layout}: the preview's top is on screen`).toBeGreaterThanOrEqual(0);
    await clip.click();
    await expect(clip).toHaveAttribute('aria-pressed', 'true');
    await expect(t.getByLabel('Delay in seconds')).toBeVisible();
    expect(await tops(), layout).toEqual(before);
    // Esc: the clip first, the layout stays; the lines stay too.
    await page.keyboard.press('Escape');
    await expect(clip).toHaveAttribute('aria-pressed', 'false');
    await expect(layoutButton('Full')).toHaveAttribute('aria-pressed', 'true');
    await expect(stack(page)).toHaveAttribute('data-open', 'true');
    expect(await tops(), `${layout} after Esc`).toEqual(before);
  }
  await page.keyboard.press('Escape'); // TL-3: the grown preview first, then the drawer
  await page.keyboard.press('Escape');
  await expect(layoutButton('Drawer')).toHaveAttribute('aria-pressed', 'true');
  await expect(stack(page)).toHaveAttribute('data-open', 'false');
});
