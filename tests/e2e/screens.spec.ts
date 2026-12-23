import { expect, test, type Page } from './base';
import { exampleTag } from './folder';

// Picture comparison of every screen (CR-9, the user's ask before stage 7 evens out the styles): each screen of the
// example is compared with its picture in tests/screens/. The pictures are made on GitHub's runner, whose fonts and
// drawing differ from other computers', so the comparison runs there only (CI). A change meant to show is accepted by
// replacing the picture: a failing run prints the new pictures in its log (see tests/screens/README.md).
test.skip(!process.env.CI, "pictures are made and compared on GitHub's runner");

async function shot(page: Page, name: string) {
  await page.mouse.move(0, 0); // no hover (toHaveScreenshot waits for two pictures alike, transitions ended)
  // A file's grey stand-in holds its place until its picture is made (FilesCell.md): wait for every one on screen and
  // every picture there, or a slow video picture shows grey (write.png, 2026-12-23).
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.stand-in, img')].filter((el) => {
    const box = el.getBoundingClientRect();
    const seen = box.width > 0 && box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
    return seen && (el.matches('.stand-in') || !(el as HTMLImageElement).complete);
  }).length), { timeout: 15_000 }).toBe(0);
  await expect.soft(page).toHaveScreenshot(`${name}.png`); // soft: one run prints every picture that changed, not only the first
}

test('every screen looks as it did', async ({ page }) => {
  test.setTimeout(180_000);
  await page.clock.setFixedTime(new Date('2026-12-09T12:00:00'));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  await shot(page, 'first-time');
  await page.getByRole('button', { name: 'Open the example' }).click();
  await expect(exampleTag(page)).toBeVisible();
  await shot(page, 'list');
  await page.getByRole('button', { name: 'People' }).click();
  await shot(page, 'people');
  await page.keyboard.press('Escape');

  await page.getByText('How Photosynthesis Works').first().click();
  await expect(page.getByText('Every leaf you have ever seen').first()).toBeVisible();
  await shot(page, 'write');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  await shot(page, 'settings');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Credits' }).click();
  await expect(page.getByRole('dialog', { name: 'Credits' })).toBeVisible();
  await shot(page, 'credits');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /^Timeline/ }).first().click();
  await shot(page, 'write-timeline');
  await page.getByRole('button', { name: /^Timeline/ }).first().click();
  await page.getByRole('button', { name: 'Open planning' }).click();
  await shot(page, 'write-planning');
  await page.getByRole('button', { name: /^Comments · / }).click();
  await shot(page, 'write-comments');
  await page.getByRole('button', { name: 'Close comments' }).click();
  await page.getByRole('button', { name: 'Open the wiki' }).click();
  await shot(page, 'write-wiki');
  await page.getByRole('button', { name: 'Close wiki' }).click();
  await page.getByRole('button', { name: /^Add to row \d+'s files$/ }).first().click();
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await shot(page, 'write-reuse-a-file');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: /^Review/ }).click();
  await shot(page, 'review');
  await page.getByRole('button', { name: 'History', exact: true }).click();
  await shot(page, 'history');
  await page.getByRole('button', { name: /^Assets/ }).click();
  await shot(page, 'assets');

  for (const [what, item] of [['print', 'Print…'], ['storyboard', 'Storyboard…'], ['voice-over', 'Voice-over (.mp3, .wav)'], ['video', 'Video (.mp4)']]) {
    await page.getByRole('button', { name: 'Export / Share' }).click();
    await page.getByRole('button', { name: item }).click();
    // The .mp3 is made in about the time the picture takes (AR-3b's faster encoder): wait for it, or the picture
    // is "Making the .mp3…" one run and "Save .mp3" the next.
    if (what === 'storyboard') {
      // Every picture in: the frames first (before the board is drawn there is no name to wait on), then no file's name
      // left standing in for its picture.
      await expect(page.getByTestId('storyboard').getByRole('figure').first()).toBeVisible({ timeout: 30_000 });
      await expect(page.getByTestId('storyboard').locator('.none')).toHaveCount(0, { timeout: 30_000 });
    }
    if (what === 'voice-over') await expect(page.getByRole('button', { name: 'Save .mp3' })).toBeEnabled({ timeout: 30_000 });
    await shot(page, `export-${what}`);
    await page.getByRole('button', { name: 'Back to the script' }).click();
    await expect(page.getByRole('button', { name: 'Export / Share' })).toBeVisible();
  }
});
