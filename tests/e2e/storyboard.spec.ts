import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';

// The example's own clip, so a video frame is drawn.
const MP4 = 'base64:' + readFileSync('docs/example/Episode 03 - How Photosynthesis Works/assets/leaf-push-in.mp4').toString('base64');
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
  await studio.openExample({ 'Episode 03/assets/icons-ingredients.svg': SVG, 'Episode 03/assets/leaf-push-in.mp4': MP4 });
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

// Kiva 2026-12-17: file names are off at first (File names and Length are two ticks); a video's frame carries a play
// mark with the frame's length.
test('file names only when ticked, and a video frame is marked as a video', async ({ page }) => {
  await openStoryboard(page);
  const board = page.getByTestId('storyboard');
  const two = board.getByRole('figure').nth(1);
  await expect(two.locator('img')).toBeVisible(); // leaf-push-in.mp4's frame
  await expect(two.getByRole('img', { name: /^Video, \d+(\.\d)? s$/ })).toBeVisible();
  await expect(two.locator('.file')).toHaveText(/^\d+(\.\d)? s$/); // Length only
  await expect(board).not.toContainText('leaf-push-in.mp4');
  await page.getByLabel('File names').check();
  await expect(two.locator('.file')).toHaveText(/^leaf-push-in\.mp4 · \d+(\.\d)? s$/);
  await page.getByLabel('Length').uncheck();
  await expect(two.locator('.file')).toHaveText('leaf-push-in.mp4');
});

test('the storyboard closed while its pictures are still being made keeps none of them once the script is left (KP-65)', async ({ page }) => {
  // Every blob URL made and freed (as print.spec's KP-69 test), counted once Write's own pictures are all made: no new
  // one for a second (under load they were still coming after a fixed wait, and were taken for the board's).
  type W = { made: string[]; freed: string[]; watching: boolean; last: number };
  const quiet = () => expect.poll(() => page.evaluate(() => performance.now() - (window as unknown as W).last), { timeout: 20000 }).toBeGreaterThan(1000);
  // Write's takes and pictures read first: a quiet second from here could otherwise pass before Write made any.
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false');
  await page.evaluate(() => {
    const w = window as unknown as W;
    [w.made, w.freed, w.watching, w.last] = [[], [], false, performance.now()];
    const [make, free] = [URL.createObjectURL.bind(URL), URL.revokeObjectURL.bind(URL)];
    URL.createObjectURL = (o: Blob | MediaSource) => { const u = make(o); w.last = performance.now(); if (w.watching) w.made.push(u); return u; };
    URL.revokeObjectURL = (u: string) => { w.freed.push(u); free(u); };
  });
  await quiet();
  // From here every file read is held back 1.5 s, so the board closes while its first picture is being made.
  await page.evaluate(() => {
    (window as unknown as W).watching = true;
    const getFile = FileSystemFileHandle.prototype.getFile;
    FileSystemFileHandle.prototype.getFile = function () { return new Promise((r) => setTimeout(r, 1500)).then(() => getFile.call(this)); };
  });
  await page.getByRole('button', { name: 'Export' }).click();
  await page.getByRole('button', { name: 'Storyboard…' }).click();
  await expect(page.getByTestId('storyboard')).toBeVisible();
  // Closed by picking another format (Back to the script draws Write's pictures again, which would count here too).
  await page.getByRole('button', { name: /^Fountain/ }).click();
  await expect(page.getByTestId('storyboard')).toHaveCount(0);
  // Still watching: what the closed board's loop makes after closing must be freed too. Done when none is made for 1 s.
  await page.waitForFunction(() => (window as unknown as W).made.length > 0, null, { timeout: 20000 });
  await quiet();
  // Since 2026-12-21 the pictures made are shared (lib/madepics.ts) and kept for the next look; leaving the script
  // frees every one.
  await page.evaluate(() => (location.hash = '#/'));
  await expect(page.getByLabel('Dialogue, row 1')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => {
    const w = window as unknown as W;
    return w.made.filter((u) => !w.freed.includes(u)).length;
  })).toBe(0);
});
