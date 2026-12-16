import { expect, test, type Page } from './base';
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
  const pick = t.locator('.pick', { hasText: 'face.svg' });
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
  await t.getByRole('button', { name: 'Use as a picture of row 1' }).click();
  await page.getByRole('menuitem', { name: /sun\.svg\s*:\s*A clip on top/ }).click();
  await script(page).toMatch(/Timeline: place on top right small: assets\/sun\.svg for [\d.]+ s stops/);
  // Ctrl+Z puts it back: one step.
  await page.keyboard.press('Control+z');
  await script(page).not.toContain('place on top');
});

// Drag between (AS-31b): a carried clip shows its row's zones, one for each way it can go; letting go on one swaps it.
async function carry(page: Page, from: { x: number; y: number }, to: () => Promise<{ x: number; y: number }>) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 6, from.y + 6, { steps: 3 });
  await page.mouse.move(from.x + 12, from.y + 20, { steps: 3 });
  const at = await to();
  await page.mouse.move(at.x, at.y, { steps: 6 });
  await page.mouse.up();
}
const middle = async (l: import('@playwright/test').Locator) => {
  await l.scrollIntoViewIfNeeded();
  const b = (await l.boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

test('dragging a clip on top onto its row’s zone makes it a place; dragging a picture onto one puts it on top', async ({ page }) => {
  await setUp(page, '#/Swap', files);
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset face\.svg/ });
  await clip.click();
  await expect(t.locator('[data-open]')).toHaveAttribute('data-open', 'true');
  const zones = t.getByRole('group', { name: 'Drop to use it as' });
  await carry(page, await middle(clip), async () => {
    await expect(zones.getByRole('region')).toHaveText(['Its own place in the collage', 'Joined to the row’s pictures, in turn']);
    return middle(zones.getByRole('region', { name: 'Its own place in the collage' }));
  });
  await script(page).toContain('Timeline: place shares at 0% 0% size 100%: assets/sun.svg, place shares at 4% 4% size 24%: assets/face.svg');
  await expect(zones).toHaveCount(0);
  // The row's panel is open: the face, dragged from it onto "A clip on top", goes back on top at its box.
  const pick = t.locator('.pick', { hasText: 'face.svg' });
  await carry(page, await middle(pick), async () => middle(zones.getByRole('region', { name: 'A clip on top' })));
  await script(page).toMatch(/place on top at 4% 4% size 24%: assets\/face\.svg for [\d.]+ s stops/);
  await expect(zones).toHaveCount(0);
});

test('a strip let go away from the zones still just moves', async ({ page }) => {
  await setUp(page, '#/Swap', files);
  const t = timeline(page);
  const clip = t.getByRole('button', { name: /^Inset face\.svg/ });
  await clip.click();
  await expect(t.locator('[data-open]')).toHaveAttribute('data-open', 'true');
  const from = await middle(clip);
  await carry(page, from, async () => ({ x: from.x + 40, y: from.y }));
  await script(page).toMatch(/Timeline: place on top left small: assets\/face\.svg from [\d.]+ s for 2 s/);
  expect(await readFile(page, 'Swap/script.md')).not.toContain('from 1 s for');
});
