import { expect, test, type Page, toFull } from './base';
import { readFile, setUp } from './folder';

// Swapping a clip between the row's pictures and the clips on top (Kiva 2026-12-16; picks: Use as and drag, "stays
// where it was"): Use as on a clip on top's panel, and a picture's right-click.
const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${fill}"/></svg>`;
const text = `# Swap

## 1 <!-- id: r1 -->
Dialogue:
One two three four five six seven eight nine ten eleven twelve.

Files:
- assets/sun.svg
- assets/face.svg (timeline)

Timeline: inset assets/face.svg from 1 s for 2 s top left small
`;
const files = { 'Swap/script.md': text, 'Swap/assets/sun.svg': svg('#b5651d'), 'Swap/assets/face.svg': svg('#2a5bd7') };

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1')));
const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const script = (page: Page) => expect.poll(() => readFile(page, 'Swap/script.md'), { timeout: 15000 });

test('Use as on a clip on top makes it a place of the collage where it showed; a right-click puts it back on top', async ({ page }) => {
  await setUp(page, '#/Swap', files);
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset face\.svg/ });
  await clip.click();
  await toFull(page); // TL-2d: a clip picked in the drawer stays there; its lines and panel are in Full
  await expect(t.locator('[data-open]')).toHaveAttribute('data-open', 'true');
  await clip.hover();
  await expect(clip).toHaveAttribute('aria-pressed', 'true');
  await t.getByRole('button', { name: 'Use as face.svg' }).click();
  await expect(page.getByRole('menu', { name: 'Use as' }).getByRole('menuitem')).toHaveText(['Its own place in the collage', 'Joined to the row’s pictures, in turn']);
  await page.getByRole('menuitem', { name: 'Its own place in the collage' }).click();
  // The sun keeps filling the frame and the face keeps its corner: both places set by hand where they showed.
  await script(page).toContain('Timeline: place shares at 0% 0% size 100%: assets/sun.svg, place shares at 4% 4% size 24%: assets/face.svg');
  expect(await readFile(page, 'Swap/script.md')).toContain('- assets/face.svg (timeline)');
  // The row's panel is open on it; the face's right-click there puts it back on top, at its box, for the row.
  const pick = t.getByRole('group', { name: 'The row’s pictures' }).getByRole('button', { name: /face\.svg/ });
  await expect(pick).toBeVisible();
  await pick.click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Use as: A clip on top' }).click();
  await script(page).toMatch(/Timeline: place on top at 4% 4% size 24%: assets\/face\.svg for [\d.]+ s stops/);
  await expect(t.getByRole('button', { name: /^Inset face\.svg/ })).toHaveAttribute('aria-pressed', 'true');
  // Its strip's right-click: joined to the row's pictures, it plays after the sun, a sequence (nothing to write).
  await t.getByRole('button', { name: /^Inset face\.svg/ }).click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Use as: Joined to the row’s pictures, in turn' }).click();
  await script(page).not.toContain('Timeline:');
  await expect(t.getByText('Sequence · 2')).toBeVisible();
});

test('a row’s only picture goes on top small in the top right, from the row panel’s Use as', async ({ page }) => {
  await setUp(page, '#/Swap', { ...files, 'Swap/script.md': text.replace(/\n- assets\/face[^\n]*\n\nTimeline:[^\n]*\n/, '\n') });
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 1 · / }).click();
  // AS-31b: the bar under the line has the picked picture's Use as (the first picture, picked when the row opens).
  await toFull(page);
  await expect(t.getByRole('group', { name: 'The picture picked' })).toContainText('sun.svg · fills the row');
  await t.getByRole('button', { name: 'Use as sun.svg' }).click();
  await expect(page.getByRole('menu', { name: 'Use as' }).getByRole('menuitem')).toHaveText(['A clip on top']);
  await page.getByRole('menuitem', { name: 'A clip on top' }).click();
  await script(page).toMatch(/Timeline: place on top right small: assets\/sun\.svg for [\d.]+ s stops/);
  // Ctrl+Z puts it back: one step.
  await page.keyboard.press('Control+z');
  await script(page).not.toContain('place on top');
});
