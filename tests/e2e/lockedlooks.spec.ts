import { expect, test, type Locator, type Page } from './base';
import { bmp, setUp, still } from './folder';

// Locked looks (LK-4, the user's go 2026-12-15): pictures of the parts that slipped lately (the timeline, windows on
// top of each other, the Edit window), beside screens.spec's whole screens. Each is a picture of one part, not the
// page, on a made-up script of flat-coloured pictures, so nothing in it waits on a video. Made and compared on
// GitHub's runner only; a change meant to show is accepted as tests/screens/README.md says.
test.skip(!process.env.CI, "pictures are made and compared on GitHub's runner");

const pic = (w: number, h: number) => 'base64:' + bmp(w, h).toString('base64');
const text = `# Looks

## 1 <!-- id: r1 -->
Dialogue:
One two three four five six seven eight nine ten.

Files:
- assets/wide.bmp
- assets/small.bmp (timeline)

## 2 <!-- id: r2 -->
Dialogue:
Eleven twelve thirteen fourteen.

Files:
- assets/tall.bmp

## 3 <!-- id: r3 -->
On screen:
A row with no words and no picture.
`;
const files = { 'Looks/script.md': text, 'Looks/assets/wide.bmp': pic(320, 180), 'Looks/assets/small.bmp': pic(40, 30), 'Looks/assets/tall.bmp': pic(90, 160) };

async function shot(page: Page, part: Locator | Page, name: string) {
  await page.mouse.move(0, 0); // no hover
  // The page behind is put at its top: where it rests under the timeline differed by a few pixels one run in 30.
  await still(page);
  await page.evaluate(() => scrollTo(0, 0));
  await still(page);
  await expect.soft(part).toHaveScreenshot(`${name}.png`); // soft: one run prints every picture that changed
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-09T12:00:00'));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1'));
  await setUp(page, '#/Looks', files);
});

const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });

test('the timeline looks as it did: open, a block chosen, folded', async ({ page }) => {
  const t = timeline(page);
  await expect(t.getByRole('button', { name: 'Make the preview big' })).toBeVisible();
  await shot(page, t, 'locked-timeline-open');
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await shot(page, t, 'locked-timeline-block-chosen');
  await page.getByRole('button', { name: /^Timeline/ }).first().click();
  await shot(page, t, 'locked-timeline-folded');
});

test('windows on top of each other look as they did: the big preview, Reuse a file over it, a file shown big over both', async ({ page }) => {
  await timeline(page).getByRole('button', { name: /^Row 2 · / }).click();
  await timeline(page).getByRole('button', { name: 'Make the preview big' }).click();
  await expect(page.locator('.preview.big')).toBeVisible();
  await shot(page, page, 'locked-windows-big-preview');
  // Opened from the script's row, by the keyboard: the big preview floats over the row's Files (TL-2c: the
  // timeline's own Add is in Full, where the preview doesn't float).
  await page.getByRole('button', { name: "Add to row 1's files" }).press('Enter');
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  const box = page.getByRole('dialog', { name: 'Reuse a file' });
  await expect(box.getByRole('button', { name: /tall\.bmp/ }).first()).toBeVisible();
  await shot(page, page, 'locked-windows-reuse-over-preview');
  await box.getByRole('button', { name: /tall\.bmp/ }).first().dblclick();
  await expect(page.getByRole('dialog', { name: 'tall.bmp shown big' })).toBeVisible();
  await shot(page, page, 'locked-windows-big-view-over-both');
});

test('the Edit window looks as it did: a picture whole, then cropped to a rectangle', async ({ page }) => {
  const tile = page.getByRole('group', { name: 'Images and files, row 1' });
  await tile.locator('.shot').first().hover();
  await tile.getByRole('button', { name: 'Edit wide.bmp' }).click();
  const window = page.getByRole('dialog', { name: /Edit wide\.bmp/ });
  await expect(window.getByRole('group', { name: 'Crop' })).toBeVisible();
  await shot(page, window, 'locked-edit-picture');
  await window.getByRole('button', { name: 'Rectangle' }).click();
  await expect(window.getByRole('button', { name: /Crop’s .* corner/ })).toHaveCount(4);
  await shot(page, window, 'locked-edit-picture-rectangle');
});
