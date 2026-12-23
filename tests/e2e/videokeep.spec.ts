import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { readsDone, setUp, webm, writeFile } from './folder';

// PF-22 (plan agreed by Kiva, 2026-12-08): the timeline's videos are copied into memory while the script is open and
// played from there. Before, folding, unfolding or playing the drawer read every file from the drive again, and the
// preview could be handed links already freed; over Kiva's VPN videos often didn't load.

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const script = example.replace('leaf-push-in.mp4', 'clip.webm');

test.beforeEach(({ page }) => page.addInitScript(() => localStorage.setItem('timeline-open', '1')));

const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
const keptCount = (page: Page) => timeline(page).getAttribute('data-videos-kept');

test('a video kept in memory still plays after the drive\'s file changes, through folding and playing again', async ({ page }) => {
  const clip = await webm(page, 3000);
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': script, 'Episode 03/assets/clip.webm': clip });
  await expect.poll(() => keptCount(page), { timeout: 15000 }).toBe('1');
  // The file on the drive is now something else: only the copy in memory can still play.
  await writeFile(page, 'Episode 03/assets/clip.webm', 'not a video any more', { outside: true });
  const t = timeline(page);
  await t.getByRole('button', { name: 'Fold' }).click();
  await t.getByRole('button', { name: 'Unfold' }).click();
  for (let round = 0; round < 2; round++) {
    await t.getByRole('button', { name: /^Row 1 · / }).click();
    await page.getByRole('button', { name: /Play the script|Carry on playing the script/ }).click();
    const video = page.locator('.preview video');
    await expect(video).toBeAttached({ timeout: 10000 });
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => (v.error ? -1 : v.readyState)), { timeout: 10000 }).toBeGreaterThanOrEqual(2);
    await page.getByRole('button', { name: 'Pause the script' }).click();
  }
});

test('the memory cap is set in Settings: 0 keeps none, raising it copies them', async ({ page }) => {
  const clip = await webm(page, 600);
  await page.addInitScript(() => localStorage.getItem('video-memory-mb') ?? localStorage.setItem('video-memory-mb', '0'));
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': script, 'Episode 03/assets/clip.webm': clip });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await expect(timeline(page).getByRole('button', { name: /^Row 1 · / })).toBeVisible();
  await readsDone(page); // the clip would have been read to be kept
  expect(await keptCount(page)).toBe('0');
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  const box = page.getByRole('dialog', { name: 'Settings' }).getByLabel('Videos kept in memory');
  await expect(box).toHaveValue('0');
  await box.fill('1500');
  await box.press('Enter');
  await expect.poll(() => keptCount(page), { timeout: 15000 }).toBe('1');
  expect(await page.evaluate(() => localStorage.getItem('video-memory-mb'))).toBe('1500');
  await box.fill('0');
  await box.press('Enter');
  await expect.poll(() => keptCount(page)).toBe('0');
});

// CR-5: only the videos the timeline is about to need are copied (before, every video of the script on opening).
const five = `---\ntitle: Five clips\n---\n\n${[1, 2, 3, 4, 5].map((n) => `## ${n} <!-- id: row0${n} -->\nDialogue:\nLine ${n} of the script, long enough to last.\n\nFiles:\n- assets/clip${n}.webm\n`).join('\n')}`;
const fiveFiles = (clip: string) => ({ 'Episode 03/script.md': five, ...Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`Episode 03/assets/clip${n}.webm`, clip])) });

test('only the videos near the playhead are copied, and moving it copies the ones there (CR-5)', async ({ page }) => {
  const clip = await webm(page, 600);
  await setUp(page, '#/Episode%2003', fiveFiles(clip));
  await expect.poll(() => keptCount(page), { timeout: 15000 }).toBe('3');
  await readsDone(page); // nothing more read
  expect(await keptCount(page)).toBe('3'); // clips 4 and 5 wait
  await timeline(page).getByRole('button', { name: /^Row 5 · / }).click();
  await expect.poll(() => keptCount(page), { timeout: 15000 }).toBe('4');
});

test('with the timeline folded no video is copied; unfolding copies the first ones (CR-5)', async ({ page }) => {
  const clip = await webm(page, 600);
  await page.addInitScript(() => sessionStorage.getItem('folded-once') ?? (sessionStorage.setItem('folded-once', '1'), localStorage.setItem('timeline-open', '')));
  await setUp(page, '#/Episode%2003', fiveFiles(clip));
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await readsDone(page); // opening is done; a kept clip would have been read
  expect(await keptCount(page)).toBe('0');
  await timeline(page).getByRole('button', { name: /^Timeline/ }).click();
  await expect.poll(() => keptCount(page), { timeout: 15000 }).toBe('3');
});

// KP-44 (Kiva's report and pick A, 2026-12-14): a copy from this computer takes a few ms, and "Loading videos…" flashed
// in beside View for a frame at each cut, so View jumped left and back. Now it shows only after half a second.
test('a quick copy never flashes "Loading videos" in, so View stays put (KP-44)', async ({ page }) => {
  const clip = await webm(page, 600);
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { seen: string[] }).seen = seen;
    new MutationObserver(() => {
      if (document.querySelector('.keeping')) seen.push('keeping');
    }).observe(document, { childList: true, subtree: true });
  });
  await setUp(page, '#/Episode%2003', fiveFiles(clip));
  await expect.poll(() => keptCount(page), { timeout: 15000 }).toBe('3');
  await timeline(page).getByRole('button', { name: /^Row 5 · / }).click();
  await expect.poll(() => keptCount(page), { timeout: 15000 }).toBe('4');
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(seen).not.toContain('keeping');
});

// KP-44 part B (Kiva: "actually both", 2026-12-14): a slow copy (the shared drive) still says so, on the left beside
// the length, so View, zoom and Fold stay where they are.
test('a slow copy says "Loading videos" beside the length, and View stays put (KP-44 B)', async ({ page }) => {
  const clip = await webm(page, 600);
  // Every file's bytes come 1.5 s late, as from a slow drive.
  await page.addInitScript(() => {
    const stream = Blob.prototype.stream;
    Blob.prototype.stream = function (this: Blob) {
      const real = stream.call(this).getReader();
      let first = true;
      return new ReadableStream({
        async pull(c) {
          if (first) (first = false), await new Promise((r) => setTimeout(r, 1500));
          const { done, value } = await real.read();
          if (done) c.close();
          else c.enqueue(value);
        },
      });
    } as typeof stream;
  });
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': script, 'Episode 03/assets/clip.webm': clip });
  const t = timeline(page);
  const view = t.getByRole('button', { name: /^View/ });
  await expect(view).toBeVisible();
  const status = t.getByRole('status').filter({ hasText: 'Loading videos for smooth playing, 1 of 1' });
  await expect(status).toBeAttached();
  const shown = t.locator('.keeping');
  await expect(shown).toBeVisible();
  const at = (await view.boundingBox())!.x;
  // Beside the length, left of zoom and View.
  const len = (await t.locator('.sum').boundingBox())!;
  const box = (await shown.boundingBox())!;
  expect(box.x).toBeGreaterThan(len.x + len.width);
  expect(box.x + box.width).toBeLessThan((await t.getByRole('group', { name: 'Zoom' }).boundingBox())!.x);
  await expect.poll(() => keptCount(page), { timeout: 15000 }).toBe('1');
  await expect(shown).toHaveCount(0);
  await expect(status).toHaveCount(0);
  expect((await view.boundingBox())!.x).toBe(at);
});
