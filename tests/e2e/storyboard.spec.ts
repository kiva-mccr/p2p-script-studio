import { expect, test, type Page } from './base';

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="#4a4"/></svg>';

// BD-1 (Kiva's picks 2026-12-16): Export / Share > Storyboard… shows one frame per cut in reading order, a tick for
// each detail under a frame (remembered), and prints like Print: window.print is replaced and counted.
async function openStoryboard(page: Page) {
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Storyboard…' }).click();
  await expect(page.getByRole('button', { name: 'Storyboard (print, PDF)' })).toHaveAttribute('aria-pressed', 'true');
}

test.beforeEach(async ({ page, studio }) => {
  await page.addInitScript(() => {
    (window as unknown as { printed: number }).printed = 0;
    window.print = () => void (window as unknown as { printed: number }).printed++;
  });
  await studio.openExample({ 'Episode 03/assets/icons-ingredients.svg': SVG });
});

test('the storyboard shows a frame for every cut, numbered in reading order, with the details ticked', async ({ page }) => {
  await openStoryboard(page);
  const board = page.getByTestId('storyboard');
  const frames = board.getByRole('figure');
  await expect.poll(() => frames.count()).toBeGreaterThanOrEqual(6);
  const count = await frames.count();
  // Numbered 1..n in order; the first line has no wrap mark, every later line starts with one.
  await expect(board.locator('.n')).toHaveText(Array.from({ length: count }, (_, i) => String(i + 1)));
  await expect(board.getByRole('img', { name: 'Continued from the line above' })).toHaveCount(Math.ceil(count / 4) - 1);
  await expect(frames.first()).toContainText('0:00');
  await expect(frames.first()).toContainText('Row 1');
  await expect(frames.first().locator('.section')).toHaveText('Intro');
  await expect(board.locator('.section')).toHaveText(['Intro', 'Inside the leaf', 'Wrap-up']);
  // Every word of the dialogue is under exactly one frame.
  await expect(board.locator('.words').first()).toBeVisible();
  await expect(board.locator('.screen')).toHaveCount(0); // On screen is off by default
  // A placeholder is a card.
  await expect(board.locator('.card').first()).toBeVisible();
  // The svg is drawn; a picture missing from the folder shows its name.
  await expect(board.locator('img[alt="icons-ingredients.svg"]').first()).toBeVisible();
});

test('the ticks and the frame size are remembered, and Print… prints only the storyboard', async ({ page }) => {
  await openStoryboard(page);
  const settings = page.getByLabel('Settings');
  await settings.getByLabel('On screen').check();
  await settings.getByLabel('Words').uncheck();
  await settings.getByRole('radio', { name: 'L' }).check();
  const board = page.getByTestId('storyboard');
  await expect(board.locator('.words')).toHaveCount(0);
  await expect(board.locator('.screen').first()).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await openStoryboard(page);
  await expect(settings.getByLabel('On screen')).toBeChecked();
  await expect(settings.getByLabel('Words')).not.toBeChecked();
  await expect(settings.getByRole('radio', { name: 'L' })).toBeChecked();
  const count = await board.getByRole('figure').count();
  await expect(board.getByRole('img', { name: 'Continued from the line above' })).toHaveCount(Math.ceil(count / 3) - 1);

  await settings.getByRole('button', { name: 'Print…' }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
  await page.emulateMedia({ media: 'print' });
  const printed = page.locator('.print-view');
  await expect(printed).toBeVisible();
  await expect(page.getByRole('button', { name: 'Back to the script' })).toBeHidden();
  await expect(printed.getByRole('figure')).toHaveCount(count);
  await expect(printed.locator('.screen').first()).toBeVisible();
  await expect(printed.locator('.words')).toHaveCount(0);
  // Closing the print window takes it away.
  await page.emulateMedia({ media: 'screen' });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  await expect(printed).toHaveCount(0);
});
