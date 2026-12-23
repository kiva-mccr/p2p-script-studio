import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { setUp } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');

async function openExport(page: Page, item: string) {
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: item }).click();
}

test('the export screen opens on the picked format, in place of the script, and goes back', async ({ page }) => {
  await openExport(page, 'Final Draft (.fdx)');
  await expect(page.getByRole('navigation', { name: 'Export as' }).getByRole('button')).toHaveText(
    ['Print / PDF', 'Storyboard (print, PDF)', 'Fountain (.fountain)', 'Final Draft (.fdx)', 'Voice-over (.mp3, .wav)', 'Resolve / Premiere (.zip)', 'Video (.mp4)', 'Subtitles (.srt, .vtt)', 'Published video']);
  await expect(page.getByRole('button', { name: 'Final Draft (.fdx)' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Dialogue, row 1')).toHaveCount(0);
  const preview = page.getByLabel('Preview');
  await expect(preview.locator('.scene').first()).toHaveText('INTRO');
  await expect(preview.locator('.general').first()).toHaveText('Row 1 · Files: assets/leaf-closeup.jpg, assets/leaf-push-in.mp4');
  await page.getByRole('button', { name: 'Print / PDF' }).click();
  await expect(preview.getByRole('heading', { name: 'How Photosynthesis Works' })).toBeVisible(); // the print page, on screen
  await expect(page.getByRole('button', { name: 'Print…' })).toBeVisible();
  await page.getByRole('button', { name: 'Back to the script' }).click();
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
});

test('Fountain\'s two previews are as tall as each other (issue #236)', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 911 });
  await openExport(page, 'Fountain (.fountain)');
  const preview = page.getByLabel('Preview');
  const file = await preview.locator('pre.file').boundingBox();
  const look = await preview.locator('.screenplay').boundingBox();
  expect(file!.y).toBe(look!.y); // side by side
  expect(file!.height).toBe(look!.height);
});

test('Fountain\'s two previews scroll together, row by row (Kiva 2026-12-19)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 560 }); // short boxes, so each can reach row 4
  await openExport(page, 'Fountain (.fountain)');
  const preview = page.getByLabel('Preview');
  const file = preview.locator('pre.file');
  const look = preview.locator('.screenplay');
  // How far below its box's top a place starts (negative: scrolled past it).
  const from = (box: typeof file, at: number) => box.evaluate((el, at) => el.querySelector(`[data-at="${at}"]`)!.getBoundingClientRect().top - el.getBoundingClientRect().top - el.clientTop, at);
  // The file and the look are different lengths, so the same distance down would be different rows.
  expect(await file.evaluate((el) => el.scrollHeight)).not.toBe(await look.evaluate((el) => el.scrollHeight));
  // Places: 1 is the Intro heading with row 1, 3 is row 2, 4 the next heading with row 3 (a heading and its first row are one).
  for (const [moved, other, at] of [[file, look, 4], [look, file, 1], [file, look, 3]] as const) {
    await moved.evaluate((el, at) => (el.scrollTop += el.querySelector(`[data-at="${at}"]`)!.getBoundingClientRect().top - el.getBoundingClientRect().top - el.clientTop), at);
    await expect.poll(() => from(other, at)).toBeCloseTo(0, -0.5); // the other box's top is at the same row, to a pixel or so
    expect(await from(moved, at)).toBeCloseTo(0, -0.5); // and the box scrolled stayed where it was put
  }
  // Half-way through a row on one side is half-way through it on the other.
  await file.evaluate((el) => {
    const a = el.querySelector('[data-at="3"]')!.getBoundingClientRect().top, b = el.querySelector('[data-at="4"]')!.getBoundingClientRect().top;
    el.scrollTop += (a + b) / 2 - el.getBoundingClientRect().top - el.clientTop;
  });
  await expect.poll(async () => {
    const [a, b] = [await from(look, 3), await from(look, 4)];
    return -a / (b - a);
  }).toBeCloseTo(0.5, 1);
});

test('Fountain settings change the preview and the file, and are remembered', async ({ page }) => {
  await openExport(page, 'Fountain (.fountain)');
  const file = page.getByLabel('Preview').locator('pre');
  await expect(file).toContainText('.INTRO');
  await page.getByLabel('Speaker name').fill('Host');
  await page.getByLabel('Sections as scene headings').uncheck();
  await page.getByLabel('Row numbers as notes').uncheck();
  await page.getByLabel('Files as notes').uncheck();
  await expect(file).toContainText('# Intro\n\nSlow push-in on a sunlit leaf.\n\nHOST\nEvery leaf');
  await expect(page.getByLabel('Preview').locator('.speaker').first()).toHaveText('HOST');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save .fountain' }).click()]);
  const text = readFileSync(await download.path(), 'utf8');
  expect(text).toContain('\nHOST\n');
  expect(text).not.toContain('[[Row');
  // Final Draft keeps its own settings; Fountain's are back after a reload.
  await page.getByRole('button', { name: 'Final Draft (.fdx)' }).click();
  await expect(page.getByLabel('Speaker name')).toHaveValue('NARRATOR');
  await page.reload();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Fountain (.fountain)' }).click();
  await expect(page.getByLabel('Speaker name')).toHaveValue('Host');
  await expect(page.getByLabel('Row numbers as notes')).not.toBeChecked();
});

test('Final Draft: row numbers and files off take the row line out', async ({ page }) => {
  await openExport(page, 'Final Draft (.fdx)');
  await page.getByLabel('Row numbers and files').uncheck();
  await expect(page.getByLabel('Preview').locator('.general')).toHaveCount(0);
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save .fdx' }).click()]);
  expect(readFileSync(await download.path(), 'utf8')).not.toContain('Row 1');
});

test('Esc goes back to the script, but not from the speaker name', async ({ page }) => {
  await openExport(page, 'Fountain (.fountain)');
  await page.getByLabel('Speaker name').press('Escape');
  await expect(page.getByLabel('Speaker name')).toBeVisible();
  await page.getByRole('button', { name: 'Fountain (.fountain)' }).press('Escape');
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
});

test('with the sensors on, each format says how long it took to show and to build', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.evaluate(() => (window as unknown as { sensors: { on(): void } }).sensors.on());
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Final Draft (.fdx)' }).click();
  for (const format of ['Fountain (.fountain)', 'Voice-over (.mp3, .wav)', 'Resolve / Premiere (.zip)', 'Video (.mp4)', 'Subtitles (.srt, .vtt)', 'Print / PDF']) {
    await page.getByRole('button', { name: format }).click();
  }
  const names = () => page.evaluate(() => (window as unknown as { sensors: { readings(): { name: string }[] } }).sensors.readings().map((r) => r.name));
  for (const name of ['window: Export', 'export: fdx', 'export: fountain', 'export: Voice-over', 'export: Resolve / Premiere', 'export: Video',
    'export: Subtitles', 'export: Print', 'export: Print preview', 'readTakes']) {
    await expect.poll(async () => (await names()).includes(name), name).toBe(true);
  }
});

test('on a short window Export / Share stays inside it and scrolls to its last export (KP-110)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 }); // the example's own bar makes 800 px as short as this
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  const menu = page.getByRole('dialog', { name: 'Export and share' });
  const box = (await menu.boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(700);
  expect(await menu.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
  const last = menu.getByRole('button', { name: 'Published video' });
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await last.click();
  await expect(page.getByRole('button', { name: 'Published video' })).toHaveAttribute('aria-pressed', 'true');
});
