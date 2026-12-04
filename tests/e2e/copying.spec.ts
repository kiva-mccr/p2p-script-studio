import { expect, test, type Page } from './base';
import { listFiles, readFile, setUp, webm } from './folder';

// Adding a file shows a tile at once, with a bar while it copies and × to stop (mock-up "Adding a video, at once",
// 2026-12-04). Copies here are slowed down: every piece of a file written waits while `window.held` is true, or
// `window.slow` milliseconds.

const SCRIPT = `---\ntitle: Clips\nstatus: draft\n---\n\n# Clips\n\n## 1\nDialogue:\nLine 1.\n\nOn screen:\nShot 1.\n\nFiles:\n- assets/old.webm\n`;

// Returns a second video, not the same as old.webm (a file already in assets/ isn't copied again, AS-4).
async function openClips(page: Page): Promise<string> {
  const video = await webm(page);
  const other = await webm(page, 900);
  await page.addInitScript(() => {
    const w = window as unknown as { held: boolean; slow: number };
    const write = FileSystemWritableFileStream.prototype.write;
    FileSystemWritableFileStream.prototype.write = async function (this: FileSystemWritableFileStream, data) {
      if (data instanceof Blob) {
        while (w.held) await new Promise((resolve) => setTimeout(resolve, 20));
        if (w.slow) await new Promise((resolve) => setTimeout(resolve, w.slow));
      }
      return write.call(this, data);
    };
  });
  await setUp(page, '#/Clips', { 'Clips/script.md': SCRIPT, 'Clips/assets/old.webm': video });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  return other;
}

async function choose(page: Page, files: { name: string; mimeType: string; buffer: Buffer }[]) {
  await page.getByLabel('Dialogue, row 1').hover();
  await page.getByRole('button', { name: '+ Add', exact: true }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose a file…' }).click();
  await (await chooser).setFiles(files);
}

const bytes = (b64: string) => Buffer.from(b64.slice('base64:'.length), 'base64');

test('a video shows a tile with its still the moment it is picked, and its preview once copied; the row\'s other previews stay', async ({ page }) => {
  const video = await openClips(page);
  const oldStill = page.getByRole('button', { name: 'Play old.webm here' }).locator('..').locator('img');
  await expect.poll(() => oldStill.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const before = await oldStill.getAttribute('src');

  await page.evaluate(() => ((window as unknown as { held: boolean }).held = true));
  await choose(page, [{ name: 'new clip.webm', mimeType: 'video/webm', buffer: bytes(video) }]);
  const tile = page.getByRole('status', { name: 'Copying new clip.webm' });
  await expect(tile).toContainText('Copying');
  await expect(page.getByRole('button', { name: 'Choose a file…' })).toHaveCount(0); // the menu closed at once
  // The still is made from the picked file while the copy waits.
  await expect.poll(() => tile.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect(await readFile(page, 'Clips/script.md')).not.toContain('new clip.webm');

  await page.evaluate(() => ((window as unknown as { held: boolean }).held = false));
  await expect(page.getByRole('button', { name: 'Play new clip.webm here' })).toBeVisible();
  await expect(tile).toHaveCount(0);
  await expect.poll(() => readFile(page, 'Clips/script.md'), { timeout: 10000 }).toContain('- assets/old.webm\n- assets/new clip.webm\n');
  expect(await oldStill.getAttribute('src')).toBe(before); // not made again
});

test('a big file shows how much is copied, and × stops it and leaves nothing behind', async ({ page }) => {
  await openClips(page);
  await page.evaluate(() => ((window as unknown as { slow: number }).slow = 700));
  await choose(page, [{ name: 'master.mov', mimeType: 'video/quicktime', buffer: Buffer.alloc(9 * 1024 * 1024) }]);
  const tile = page.getByRole('status', { name: 'Copying master.mov' });
  await expect(tile).toContainText('Copying · 4.0 MB of 9.0 MB');
  await page.getByRole('button', { name: 'Stop copying master.mov' }).click();
  await expect(tile).toHaveCount(0);
  await expect.poll(() => listFiles(page, 'Clips/assets')).toEqual(['old.webm']);
  await page.waitForTimeout(2500); // past the save
  expect(await readFile(page, 'Clips/script.md')).not.toContain('master.mov');
});
