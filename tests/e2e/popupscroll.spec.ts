import { expect, test } from './base';
import { setUp } from './folder';

// PW-1 (Kiva's pick, 2026-12-14: "Page stays still"): while a window is open, the script behind it never moves.
// Before, a wheel past the end of Reuse a file's list, or over the dimmed page around it, scrolled the script, and
// that scroll unfolded the timeline's drawer behind the window (lib/drawerpush.ts).
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="#4a4"/></svg>';
const rows = Array.from({ length: 30 }, (_, i) => `## ${i + 1} <!-- id: r${String(i).padStart(4, '0')} -->\nDialogue:\nHello there, line ${i + 1}.\n\nOn screen:\nA thing.\n\nFiles:\n`).join('\n');
const files: Record<string, string> = {
  'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${rows}`,
  'Water/script.md': '---\ntitle: Water\n---\n\n## 1 <!-- id: wwwww -->\nDialogue:\nHi.\n\nOn screen:\n\nFiles:\n- assets/f0.svg\n',
};
for (let i = 0; i < 40; i++) files[`Water/assets/f${i}.svg`] = SVG;

test('the page behind a window stays still, and its timeline stays folded, while the window\'s list scrolls (PW-1)', async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem('timeline-open')); // after base's: folded
  await setUp(page, '#/Trailer', files);
  const drawer = page.getByRole('button', { name: /^Timeline/ });
  await expect(drawer).toHaveAttribute('aria-expanded', 'false');
  const pageY = () => page.evaluate(() => window.scrollY);
  await page.getByLabel('Dialogue, row 1', { exact: true }).hover();
  await page.getByRole('group', { name: 'Images and files, row 1', exact: true }).getByRole('button', { name: /^Add to row \d+'s files$/ }).click();
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  const box = page.getByRole('dialog', { name: 'Reuse a file' });
  await expect(box.locator('.tile')).toHaveCount(40);
  const list = box.locator('.body');
  const end = await list.evaluate((e) => e.scrollHeight - e.clientHeight);
  expect(end).toBeGreaterThan(0);
  const at = await pageY();
  // Down the list and well past its end: the list reaches its end, the page doesn't move.
  const b = (await list.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 500);
  await expect.poll(() => list.evaluate((e) => e.scrollTop)).toBeGreaterThanOrEqual(end - 1);
  // Over the dimmed page beside the window, and its title: nothing behind moves either.
  await page.mouse.move(20, 600);
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 500);
  await page.mouse.move(b.x + 40, b.y - 60);
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 500);
  await page.waitForTimeout(400); // the wheels' scrolls would have landed by now, and a push past the bottom with them
  expect(await pageY()).toBe(at);
  await expect(drawer).toHaveAttribute('aria-expanded', 'false');
  // Closed, the page scrolls again from where it was.
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, 400);
  await expect.poll(pageY).toBeGreaterThan(at);
});
