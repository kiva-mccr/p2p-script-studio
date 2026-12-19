import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { setUp } from './folder';

// CC-1 + EX-5: subtitles from the finished video, heard by a stand-in for the speech model (`window.studioHear`), and
// from the script's timeline. tests/e2e/fixtures/finished.webm: 12 s of green with a tone (made with ffmpeg).
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
// A citation's tag (AP-8) is never said.
const lines = [...example.matchAll(/Dialogue:\n([\s\S]*?)\n\n(?:On screen|Files)/g)].map((m) => m[1].replace(/\n+/g, ' ').replace(/ \[@[^\]]+\]/g, ''));
// What the stand-in hears: the dialogue as said, with a contraction, a number as digits, a misspelling, a word left
// out and an ad-lib.
const said = lines.join(' ')
  .replace('you have ever', "you've ever")
  .replace('three simple', '3 simple')
  .replace('chlorophyll,', 'chlorophyl,')
  .replace('tiny parts', 'parts')
  .replace('right now.', 'right now. Pretty neat, right?');
const video = { name: 'finished.webm', mimeType: 'video/webm', buffer: readFileSync('tests/e2e/fixtures/finished.webm') };

test.beforeEach(async ({ page }) => {
  await page.addInitScript((said: string) => {
    const w = window as unknown as { studioHear: () => Promise<[string, number, number][]>; heardTimes: number };
    w.heardTimes = 0;
    w.studioHear = async () => {
      w.heardTimes++;
      await new Promise((r) => setTimeout(r, 300));
      // Each word a quarter second, with a second's pause after each sentence.
      let t = 0.4;
      return said.split(' ').map((word) => {
        const at = t;
        t += /[.?!]$/.test(word) ? 1.2 : 0.25;
        return [word, at, at + 0.2];
      });
    };
  }, said);
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
});

async function openSubtitles(page: Page) {
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Subtitles (.srt, .vtt)' }).click();
}
async function chooseVideo(page: Page, button: RegExp) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', { name: button }).click()]);
  await chooser.setFiles(video);
}
const list = (page: Page) => page.getByRole('list', { name: 'Subtitles' });

test('a dropped video is heard, spelled as the script, its differences shown and saved as .srt', async ({ page }) => {
  await openSubtitles(page);
  await expect(page.getByRole('region', { name: 'Drop the finished video' })).toBeVisible();
  await chooseVideo(page, /^Choose a video/);
  await expect(list(page)).toContainText('It needs three simple ingredients:');
  // The video plays with the site's plain player bar under it (PX-2, Kiva 2026-12-19), not the browser's controls.
  await expect(page.locator('.stage video')).not.toHaveAttribute('controls');
  await expect(page.locator('.film-bar').getByRole('slider', { name: /^Where in / })).toBeVisible();
  await expect(page.locator('.film-bar .wave')).toHaveCount(0);
  // Full screen takes the video, its subtitle and its bar (PX-3).
  await page.locator('.film-bar').getByRole('button', { name: 'Full screen' }).click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement?.className ?? '')).toContain('watch');
  await page.locator('.film-bar').getByRole('button', { name: 'Leave full screen' }).click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement?.className ?? '')).toBe('');
  // The misheard words spelled as the script, the said ones kept, each a chip.
  await expect(list(page)).toContainText('packed with chlorophyll,');
  await expect(list(page)).toContainText("Every leaf you've ever seen");
  await expect(list(page).getByText(/heard “3”, spelled as the script/)).toBeVisible();
  await expect(list(page).getByText(/“tiny” is in the script, not said/)).toBeVisible();
  await expect(list(page).getByText('said, not in the script')).toBeVisible();
  // The script's words instead of what was said, at a click.
  await list(page).locator('.chip', { hasText: 'the script has “you have”' }).getByRole('button', { name: "Use the script's" }).click();
  await expect(list(page)).toContainText('Every leaf you have ever seen');
  // Only the subtitles with changes.
  const all = await list(page).locator('li').count();
  await page.getByLabel(/Only subtitles with changes/).check();
  expect(await list(page).locator('li').count()).toBeLessThan(all);
  await page.getByLabel(/Only subtitles with changes/).uncheck();
  // A start nudged later, and words typed over.
  const first = list(page).locator('li').first();
  await expect(first.getByRole('button', { name: 'Play subtitle 1' })).toHaveText('0:00.4');
  await first.getByRole('button', { name: 'Start later' }).click();
  await expect(first.getByRole('button', { name: 'Play subtitle 1' })).toHaveText('0:00.5');
  await list(page).locator('li').nth(1).locator('button.text').click();
  await list(page).getByRole('textbox', { name: 'Subtitle 2' }).fill('It needs three things:\nsunlight, water and CO₂.');
  await page.getByRole('heading', { name: 'Settings' }).click();
  await expect(list(page).locator('li').nth(1)).toContainText('typed over');

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save .srt' }).click()]);
  expect(download.suggestedFilename()).toBe('How Photosynthesis Works.srt');
  const srt = readFileSync(await download.path(), 'utf8');
  expect(srt).toMatch(/^1\n00:00:00,500 --> 00:00:\d\d,\d{3}\nEvery leaf you have ever seen\nis running a tiny factory\.\n\n2\n/);
  expect(srt).toContain('It needs three things:\nsunlight, water and CO₂.');
  expect(srt).toContain('Pretty neat, right?');

  // Kept in this browser: the same video again isn't heard again, and the changes are still there.
  await page.getByRole('button', { name: 'Back to the script' }).click();
  await openSubtitles(page);
  await chooseVideo(page, /^Choose a video/);
  await expect(list(page)).toContainText('Every leaf you have ever seen');
  await expect(list(page).locator('li').nth(1)).toContainText('typed over');
  expect(await page.evaluate(() => (window as unknown as { heardTimes: number }).heardTimes)).toBe(1);
});

test("with no video yet, the subtitles come from the script's timeline, as .vtt", async ({ page }) => {
  await openSubtitles(page);
  await page.getByLabel("The script's timeline (no video yet)").check();
  await page.getByLabel('.vtt (web players)').check();
  await expect(list(page)).toContainText('Every leaf you have ever seen');
  await expect(page.getByRole('button', { name: /heard/ })).toHaveCount(0);
  // Nothing to play or to credit: no video, and subtitles have no title page.
  await expect(page.getByRole('button', { name: 'Play subtitle 1' })).toHaveCount(0);
  await expect(page.getByLabel('Credits on the title page')).toHaveCount(0);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save .vtt' }).click()]);
  const vtt = readFileSync(await download.path(), 'utf8');
  expect(vtt).toMatch(/^WEBVTT\n\n00:00:00\.000 --> /);
  expect(vtt).toContain('And the leftover? The oxygen');
});

test("a video dropped onto the area that can't be heard says so", async ({ page }) => {
  await page.evaluate(() => ((window as unknown as { studioHear: () => Promise<never> }).studioHear = async () => { throw new Error('no model'); }));
  await openSubtitles(page);
  const drop = await page.evaluateHandle((bytes: number[]) => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array(bytes)], 'finished.webm', { type: 'video/webm' }));
    return data;
  }, [...video.buffer]);
  await page.getByRole('region', { name: 'Drop the finished video' }).dispatchEvent('drop', { dataTransfer: drop });
  await expect(page.getByText('finished.webm')).toBeVisible();
  await expect(page.getByRole('alert')).toContainText("The video couldn't be heard.");
});
