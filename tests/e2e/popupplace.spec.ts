import { expect, test } from './base';
import type { Locator, Page } from '@playwright/test';

// AP-36 (Kiva, 2026-11-13: "When a subwindow is opened it should be centered to what is on the viewers screen
// instead of centered on the whole length/unseen page"): a window opened far down a long script sits in the part of
// the page on screen, never halfway down the whole page. Every window is screens/Window.svelte, fixed to the screen.
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="#4a4"/></svg>';
const rows = Array.from({ length: 30 }, (_, i) => `## ${i + 1} <!-- id: r${String(i).padStart(4, '0')} -->\nDialogue:\nHello there, line ${i + 1}.\n\nOn screen:\nA thing.\n\nFiles:\n- assets/f0.svg\n`).join('\n');
const files = { 'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${rows}`, 'Trailer/assets/f0.svg': SVG };

const toRow28 = async (page: Page) => {
  const cell = page.getByLabel('Dialogue, row 28', { exact: true });
  await cell.scrollIntoViewIfNeeded();
  await cell.hover();
};

// The window's whole box is on screen, across the middle, with the page still scrolled far down.
const onScreen = async (page: Page, box: Locator) => {
  await expect(box).toBeVisible();
  const [b, view, y] = await Promise.all([box.boundingBox(), page.evaluate(() => ({ w: innerWidth, h: innerHeight })), page.evaluate(() => scrollY)]);
  expect(y).toBeGreaterThan(view.h * 2);
  expect(b!.y).toBeGreaterThanOrEqual(0);
  expect(b!.y + b!.height).toBeLessThanOrEqual(view.h);
  expect(Math.abs(b!.x + b!.width / 2 - view.w / 2)).toBeLessThan(20);
};

test('a window opened far down a long script opens on screen, not down the whole page (AP-36)', async ({ page, studio }) => {
  await studio.open(files, 'Trailer');
  await studio.settled();
  await toRow28(page);
  await page.getByRole('group', { name: 'Images and files, row 28', exact: true }).getByRole('button', { name: /^Add to row \d+'s files$/ }).click();
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  await onScreen(page, page.getByRole('dialog', { name: 'Reuse a file' }).locator('.window'));
  await page.keyboard.press('Escape');
  for (const item of ['Credits', 'Plugins', 'Settings']) {
    await toRow28(page);
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await page.getByRole('menuitem', { name: item }).click();
    await onScreen(page, page.locator('dialog[open] .window'));
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog[open]')).toHaveCount(0);
  }
});
