import { expect, test, type Page, toFull } from './base';
import { setUp } from './folder';

// Which window sits on top (Kiva's picks 2026-12-14, mock-up https://claude.ai/artifact/GHh4JfBRtTTJZfckzim8HS):
// a window covers the big preview wherever it was opened from, and the big preview keeps clear of open side panels.
const svg = (fill: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${fill}"/></svg>`;
const text = `# Layers

## 1 <!-- id: r1 -->
Dialogue:
One two three four five six seven eight nine ten.

Files:
- assets/sun.svg
- assets/face.svg (timeline)

Timeline: inset assets/face.svg from 1 s for 4 s top left small

## 2 <!-- id: r2 -->
Dialogue:
Eleven twelve.

Files:
- assets/sea.svg
`;
const files = {
  'Layers/script.md': text, 'Layers/assets/sun.svg': svg('#b5651d'), 'Layers/assets/face.svg': svg('#2a5bd7'), 'Layers/assets/sea.svg': svg('#1e6b45'),
};

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => localStorage.getItem('timeline-open') ?? localStorage.setItem('timeline-open', '1'));
});

const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
// What a press lands on at the middle of a box: inside `over`, or something else.
const onTop = (page: Page, box: { x: number; y: number; width: number; height: number }, over: string) =>
  page.evaluate(([x, y, sel]) => !!document.elementFromPoint(x as number, y as number)?.closest(sel as string), [box.x + box.width / 2, box.y + box.height / 2, over] as const);

test('Reuse a file opened from the timeline covers the big preview and the top bar, and so does its big view', async ({ page }) => {
  await setUp(page, '#/Layers', files);
  const t = timeline(page);
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await t.getByRole('button', { name: 'Make the preview big' }).click();
  const preview = (await page.locator('.preview.big').boundingBox())!;
  await toFull(page);
  await t.getByRole('button', { name: 'Add a picture to row 2' }).click();
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  const box = page.getByRole('dialog', { name: 'Reuse a file' });
  await expect(box).toBeVisible();
  // At the page's top level, not in the drawer's layer.
  expect(await box.evaluate((d) => d.closest('[aria-label="Timeline"]') === null)).toBe(true);
  expect(await onTop(page, preview, 'dialog')).toBe(true);
  expect(await onTop(page, (await page.locator('header').boundingBox())!, 'dialog')).toBe(true);
  // Typing in its Find box stays the window's: nothing in the drawer hears it.
  await box.getByRole('textbox').fill('sea');
  await expect(box.getByRole('button', { name: /sea\.svg/ }).first()).toBeVisible();
  await box.getByRole('button', { name: /sea\.svg/ }).first().dblclick();
  const look = page.getByRole('dialog', { name: 'sea.svg shown big' });
  await expect(look).toBeVisible();
  expect(await onTop(page, preview, '.look')).toBe(true);
  expect(await onTop(page, (await page.locator('header').boundingBox())!, '.look')).toBe(true);
  // Esc closes the big view only, then the window.
  await page.keyboard.press('Escape');
  await expect(look).toHaveCount(0);
  await expect(box).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
});

test('the big preview keeps clear of an open side panel, narrow or wide, and of its tabs when it folds', async ({ page }) => {
  await setUp(page, '#/Layers', files);
  const t = timeline(page);
  await t.getByRole('button', { name: 'Make the preview big' }).click();
  const preview = page.locator('.preview.big');
  const right = async () => { const b = (await preview.boundingBox())!; return b.x + b.width; };
  await page.getByRole('button', { name: /^Open comments/ }).click();
  const panel = page.getByRole('complementary', { name: 'Comments' });
  await expect(panel).toBeVisible();
  await expect.poll(async () => (await right()) <= (await panel.boundingBox())!.x - 12).toBe(true);
  await panel.getByRole('button', { name: /wide/i }).click();
  await expect.poll(async () => (await right()) <= (await panel.boundingBox())!.x - 12).toBe(true);
  // Nothing over it: a press at its middle lands on the preview.
  expect(await onTop(page, (await preview.boundingBox())!, '.preview.big')).toBe(true);
  await panel.getByRole('button', { name: 'Close Comments' }).click();
  await expect(panel).toHaveCount(0);
  // Folded, the side's tabs are still kept clear.
  const tabs = (await page.getByRole('button', { name: /^Open comments/ }).boundingBox())!;
  await expect.poll(right).toBeLessThanOrEqual(tabs.x - 12);
});

test('a menu of the top bar is over a toast it opens across (seen by the site crawl, 2026-12-18)', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await page.getByText('How Photosynthesis Works').first().click();
  // Start over's Undo bar (the bar's Turn helpers off, used before, went in KP-77).
  await page.getByRole('button', { name: 'Start over' }).click();
  const toast = page.locator('.undo').filter({ hasText: 'example is back as new' });
  await expect(toast).toBeVisible();
  for (const [name, menu] of [['Export / Share', '.share-menu'], ['More', 'header .menu']] as const) {
    await page.getByRole('button', { name, exact: true }).click();
    const m = (await page.locator(menu).boundingBox())!;
    const t = (await toast.boundingBox())!;
    const box = { x: Math.max(m.x, t.x), y: Math.max(m.y, t.y), width: Math.min(m.x + m.width, t.x + t.width) - Math.max(m.x, t.x), height: Math.min(m.y + m.height, t.y + t.height) - Math.max(m.y, t.y) };
    if (box.width > 0 && box.height > 0) expect(await onTop(page, box, menu), `${name}'s menu over the toast`).toBe(true);
    await page.keyboard.press('Escape');
  }
  // At 1280 x 800 the Export menu reaches the toast, so the check above ran at least once.
  await page.getByRole('button', { name: 'Export / Share', exact: true }).click();
  const m = (await page.locator('.share-menu').boundingBox())!;
  expect(m.y + m.height).toBeGreaterThan((await toast.boundingBox())!.y);
});
