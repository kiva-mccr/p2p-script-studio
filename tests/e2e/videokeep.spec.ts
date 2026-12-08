import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { setUp, webm, writeFile } from './folder';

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
  await page.waitForTimeout(1000);
  expect(await keptCount(page)).toBe('0');
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: 'Settings' }).click();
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
