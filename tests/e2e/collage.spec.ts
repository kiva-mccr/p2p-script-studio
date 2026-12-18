import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { colourAt, readFile, readJsonFiles, setUp } from './folder';

// Clip unification step 3 (Kiva's go 2026-12-16): a collage's ready-made layouts, a place set by hand from the
// panel's Where and Size, and layouts saved for everyone in the folder (deleted with ×, back with Undo).
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${fill}"/></svg>`;
const two = example.replace('- assets/icons-ingredients.svg\n- assets/music-bed.mp3\n', '- assets/icons-ingredients.svg\n- assets/sun.svg\n- assets/music-bed.mp3\n\nTimeline: collage\n');
const files = {
  'Episode 03/script.md': two,
  'Episode 03/assets/icons-ingredients.svg': svg('#2b67a8'),
  'Episode 03/assets/sun.svg': svg('#b5651d'),
};
test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));
const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const saved = (page: Page) => expect.poll(() => readFile(page, 'Episode 03/script.md'), { timeout: 15000 });

test('a collage: a layout picked, a place sized and moved by hand, drawn so in the preview', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  const places = t.getByRole('group', { name: 'The collage’s places' });
  const layouts = places.getByRole('group', { name: 'Layouts' });
  await expect(layouts.getByRole('button', { name: 'Side by side' })).toHaveAttribute('aria-pressed', 'true');
  await layouts.getByRole('button', { name: 'Big and small' }).click();
  await saved(page).toContain('Timeline: layout big and small, place shares: assets/icons-ingredients.svg, place shares: assets/sun.svg\n');
  await expect(places.locator('[data-spot]').nth(1)).toHaveAccessibleName(/^Place 2: sun\.svg\. Small/);
  // In the preview: the big place fills the top left, the small one sits right of it.
  await t.getByRole('button', { name: 'Make the preview big' }).click();
  const screen = page.locator('.preview.big .screen');
  const name = ([r, g, b]: number[]) => (b > 130 && r < 90 ? 'blue' : r > 150 && b < 70 ? 'orange' : r + g + b < 60 ? 'black' : 'other');
  await expect.poll(async () => (await colourAt(page, screen, [[0.3, 0.3], [0.85, 0.5], [0.85, 0.1]])).map(name).join()).toBe('blue,orange,black');
  await page.keyboard.press('Escape');
  // Place 2 picked: L (kept inside the frame), then H 10 by hand. The spot card says so; the layout stays named.
  await t.getByRole('group', { name: 'The row’s pictures' }).getByRole('button', { name: /sun\.svg/ }).click();
  await places.getByRole('group', { name: 'Size' }).getByRole('button', { name: 'L', exact: true }).click();
  await saved(page).toContain('Timeline: layout big and small, place shares: assets/icons-ingredients.svg, place shares at 50% 25% size 50%: assets/sun.svg\n');
  await places.getByLabel('Across, % of the frame').fill('10');
  await places.getByLabel('Across, % of the frame').press('Enter');
  await saved(page).toContain('Timeline: layout big and small, place shares: assets/icons-ingredients.svg, place shares at 10% 25% size 50%: assets/sun.svg\n');
  await expect(places.locator('.word')).toHaveText('By hand');
  // The app's own layout again: back to no words, every place as before.
  await layouts.getByRole('button', { name: 'Side by side' }).click();
  await saved(page).toContain('Timeline: place shares: assets/icons-ingredients.svg, place shares: assets/sun.svg\n');
});

test('a collage layout saved for everyone; × deletes it and Undo brings it back', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  const places = t.getByRole('group', { name: 'The collage’s places' });
  await expect(places.getByRole('button', { name: '+ Save layout' })).toBeDisabled();
  await places.getByRole('group', { name: 'Size' }).getByRole('button', { name: 'S', exact: true }).click();
  await saved(page).toContain('place shares at 13% 38% size 25%: assets/icons-ingredients.svg');
  await places.getByRole('button', { name: '+ Save layout' }).click();
  // The cursor is in the name box, though + Save layout stays on the page (KP-83, lib/focusnow.md).
  await expect(places.getByLabel('The layout’s name')).toBeFocused();
  await places.getByLabel('The layout’s name').fill('Small left');
  await places.getByLabel('The layout’s name').press('Enter');
  const mine = places.getByRole('button', { name: 'Small left, saved' });
  await expect(mine).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await readJsonFiles(page, '.studio/layouts')).map((l) => l.name)).toEqual(['Small left']);
  // Another layout, then the saved one again: every place written by hand.
  await places.getByRole('button', { name: 'Corners' }).click();
  await saved(page).toContain('Timeline: layout corners, place shares: assets/icons-ingredients.svg, place shares: assets/sun.svg\n');
  await mine.click();
  await saved(page).toContain('Timeline: place shares at 13% 38% size 25%: assets/icons-ingredients.svg, place shares at 50% 25% size 50%: assets/sun.svg\n');
  // × deletes it; Undo writes it back.
  await places.getByRole('button', { name: 'Delete Small left' }).click();
  await expect(mine).toHaveCount(0);
  await page.locator('[data-undo]').getByRole('button', { name: 'Undo' }).click();
  await expect(mine).toBeVisible();
  await expect.poll(async () => (await readJsonFiles(page, '.studio/layouts')).length).toBe(3);
});

// Step 7 (AS-23, Kiva's picks 2026-12-16): the collage's places grabbed on the big preview: numbered and coloured,
// pointing lights the same place in the panel, a click picks one and shows its handles, a drag moves it, a corner
// sizes it from the opposite corner (snapping to a quarter, a yellow line showing it), and a click away lets it go.
test('a collage’s places dragged, picked and sized on the big preview (step 7)', async ({ page }) => {
  await setUp(page, '#/Episode%2003', files);
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await t.getByRole('button', { name: 'Make the preview big' }).click();
  const screen = page.locator('.preview.big .screen');
  const one = screen.locator('[data-grab="place:0"]'), two = screen.locator('[data-grab="place:1"]');
  await expect(one).toHaveText('1 · icons-ingredients.svg');
  await expect(two).toHaveText('2 · sun.svg');
  await two.hover();
  await expect(t.getByRole('group', { name: 'Place 2', exact: true })).toHaveClass(/lit/);
  // A click without moving picks it: its first picture in the panel's line, and its handles.
  await two.click();
  await expect(t.getByRole('group', { name: 'The row’s pictures' }).getByRole('button', { name: /sun\.svg/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(two.locator('[data-handle]')).toHaveCount(5);
  const s = (await screen.boundingBox())!;
  // Place 1 dragged right by 30% of the frame: set by hand, the others staying put.
  const a = (await one.boundingBox())!;
  await page.mouse.move(a.x + 20, a.y + a.height - 20);
  // The picture is never made again mid-drag (Kiva 2026-12-18: a new layer each move lagged and flickered): the same
  // layer stays, its place-holder following the box.
  const shot = screen.locator('.shots > .layer');
  await expect(shot).toHaveCount(1);
  await shot.evaluate((el) => (el.dataset.kept = '1'));
  const pic = shot.locator(':scope > *').first(), left = (await pic.boundingBox())!.x;
  await page.mouse.down();
  await page.mouse.move(a.x + 20 + s.width * 0.3, a.y + a.height - 20, { steps: 5 });
  await expect(shot).toHaveCount(1);
  await expect(shot).toHaveAttribute('data-kept', '1');
  expect((await pic.boundingBox())!.x).toBeGreaterThan(left + s.width * 0.2);
  await page.mouse.up();
  await saved(page).toContain('place shares at 30% 25% size 50%: assets/icons-ingredients.svg');
  // Dropped: still the same layer, its place-holder where it was let go.
  await expect(shot).toHaveAttribute('data-kept', '1');
  expect((await pic.boundingBox())!.x).toBeGreaterThan(left + s.width * 0.2);
  // Place 2's top left corner pulled in: sized from its bottom right, snapping to a quarter of the frame.
  await two.click();
  const corner = (await two.locator('[data-handle="nw"]').boundingBox())!;
  await page.mouse.move(corner.x + corner.width / 2, corner.y + corner.height / 2);
  await page.mouse.down();
  await page.mouse.move(corner.x + corner.width / 2 + s.width * 0.24, corner.y + corner.height / 2 + s.height * 0.24, { steps: 5 });
  await expect(screen.locator('.guide')).not.toHaveCount(0);
  await page.mouse.up();
  await saved(page).toContain('place shares at 75% 50% size 25%: assets/sun.svg');
  // A click on the picture away from the boxes lets it go.
  await page.mouse.click(s.x + s.width * 0.1, s.y + s.height * 0.1);
  await expect(screen.locator('[data-handle]')).toHaveCount(0);
});
