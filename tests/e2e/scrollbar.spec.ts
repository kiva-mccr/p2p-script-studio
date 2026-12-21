import { expect, test } from './base';
import { readFileSync } from 'node:fs';
import { setUp } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');

// Headless Chromium hides scrollbars, so nothing could shift: show them, as on a real desktop.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

test("the top bar's buttons stay put when a tab is too short to scroll", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible(); // Write is longer than the window: it scrolls
  const share = page.getByRole('button', { name: 'Export / Share' });
  const x = async () => (await share.boundingBox())!.x;
  const inWrite = await x();
  for (const tab of [/^Review/, /^History/, /^Assets/]) { // History and Assets are short here
    await page.getByRole('button', { name: tab }).click();
    await expect.poll(x).toBe(inWrite);
  }
});

test("in feedback mode, a scroll bar is picked, not dragged, unless Use the page is on (issue #252, #354)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await page.setViewportSize({ width: 1280, height: 480 });
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  const t = page.locator('[data-tour="timeline"]');
  // The open drawer's body scrolls up and down on a short window (it is at most half of it, TL-2c): a real scroll
  // bar (the tracks' own is the strip under them since #336).
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  const body = t.locator('.body');
  await expect.poll(() => body.evaluate((el) => el.scrollHeight > el.clientHeight + 40)).toBe(true);
  const box = (await body.boundingBox())!;
  const bar = await body.evaluate((el: HTMLElement) => el.offsetWidth - el.clientWidth);
  expect(bar).toBeGreaterThan(0);
  const drag = async () => {
    await page.mouse.move(box.x + box.width - bar / 2, box.y + 30); // on the thumb, below the ▲
    await page.mouse.down();
    await page.mouse.move(box.x + box.width - bar / 2, box.y + box.height - 8, { steps: 8 });
    await page.mouse.up();
  };
  const top = () => body.evaluate((el) => el.scrollTop);
  await page.getByRole('button', { name: 'Help and version' }).click();
  await page.getByRole('menuitem', { name: 'Feedback…' }).click();
  await drag();
  const panel = page.getByRole('region', { name: 'Feedback' });
  await expect(panel.getByRole('heading')).toHaveText('Feedback on: div "Scroll bar"'); // the app's own bar (UX-17)
  expect(await top()).toBe(0);
  // Paused, the page is used as usual, scroll bars too.
  await panel.getByRole('button', { name: 'Pick again' }).click();
  await page.keyboard.press('u');
  await drag();
  await expect.poll(top).toBeGreaterThan(0);
  await expect(panel).toHaveCount(0);
  await page.keyboard.press('Escape');
});

test("in feedback mode, the timeline's strip is picked whole, not dragged (#336)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('timeline-open', '1'));
  await page.setViewportSize({ width: 1280, height: 800 });
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  const t = page.locator('[data-tour="timeline"]');
  const scroll = t.locator('.scroll');
  await page.getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(() => scroll.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await page.getByRole('button', { name: 'Help and version' }).click();
  await page.getByRole('menuitem', { name: 'Feedback…' }).click();
  await t.getByRole('scrollbar').click({ position: { x: 60, y: 10 } }); // near its left end: Feedback's own bar sits over the rest, now the drawer is short
  const panel = page.getByRole('region', { name: 'Feedback' });
  await expect(panel.getByRole('heading')).toHaveText('Feedback on: scrollbar "Scroll the timeline"');
  expect(await scroll.evaluate((el) => el.scrollLeft)).toBe(0);
  await page.keyboard.press('Escape');
});
