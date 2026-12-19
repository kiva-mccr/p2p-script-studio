import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { bmp, listFiles, readFile, readJsonFiles, setUp } from './folder';

// YT-1: Export › Published video. The video's title, description, thumbnail and link are kept beside the script as
// video.md, saved as typed; Publish moves the status to Published by hand and writes History's entry.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8')
  .replace('authors: [Kiva, Sam]', 'authors: [Kiva, Sam]\ncredits: [{"id": "p1", "name": "Ana Lima", "role": "Science reviewer"}]');
const VIDEO = 'Episode 03/video.md';
const LINK = 'https://videos.example/watch/abc';
const picture = 'base64:' + bmp(160, 90).toString('base64');

async function open(page: Page, files: Record<string, string> = {}) {
  await page.addInitScript(() => {
    localStorage.setItem('video-save-after', '200');
    localStorage.setItem('export-subtitles', JSON.stringify({ from: 'timeline' }));
  });
  await setUp(page, '#/Episode%2003', { 'Episode 03/script.md': example, 'Episode 03/assets/leaf-closeup.jpg': picture, ...files });
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Published video' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
}
const video = (page: Page) => readFile(page, VIDEO).catch(() => '');
const versions = (page: Page) => readJsonFiles<{ note: string; series?: string; official?: boolean; link?: string; was?: string }>(page, 'Episode 03/.studio/versions');

test('the fields are saved as typed, without Publish, and come back', async ({ page }) => {
  await open(page);
  await expect(page.getByText('Nothing here is uploaded for you')).toBeVisible();
  await expect(page.getByText('Not published yet')).toBeVisible();
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('How Photosynthesis Works, in 30 Seconds');
  await page.getByRole('textbox', { name: 'Description' }).fill('Plants make their own food.\n\nHere is how.');
  await expect(page.getByText('39 characters')).toBeVisible();
  await expect.poll(() => video(page)).toBe('---\ntitle: How Photosynthesis Works, in 30 Seconds\n---\n\nPlants make their own food.\n\nHere is how.\n');
  await expect(page.getByRole('status').filter({ hasText: 'Saved' })).toBeVisible();
  // The middle shows it as it will read.
  const shown = page.getByLabel('How it will read');
  await expect(shown).toContainText('How Photosynthesis Works, in 30 Seconds');
  await expect(shown).toContainText('Subtitles: ');
  // The status is untouched: only Publish moves it.
  expect(await readFile(page, 'Episode 03/script.md')).toContain('status: in review');

  await page.reload();
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Published video' }).click();
  await expect(page.getByRole('textbox', { name: 'Title', exact: true })).toHaveValue('How Photosynthesis Works, in 30 Seconds');
  await expect(page.getByRole('textbox', { name: 'Description' })).toHaveValue('Plants make their own food.\n\nHere is how.');
});

test('chapters, credits, the thumbnail and the copy icons', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  await page.getByRole('textbox', { name: 'Description' }).fill('How leaves make food.');
  await page.getByRole('button', { name: 'Add chapters from the sections' }).click();
  await expect(page.getByRole('textbox', { name: 'Description' })).toHaveValue(/^How leaves make food\.\n\n0:00 Intro\n\d+:\d\d Inside the leaf\n\d+:\d\d Wrap-up$/);
  await page.getByRole('button', { name: 'Add the credits' }).click();
  await expect(page.getByRole('textbox', { name: 'Description' })).toHaveValue(/Wrap-up\n\nAna Lima, Science reviewer$/);
  await page.getByRole('button', { name: 'Copy the description' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^How leaves make food\.\n\n0:00 Intro/);

  // The thumbnail is one of the script's own pictures.
  await page.getByRole('button', { name: 'Choose…' }).click();
  const pick = page.getByRole('dialog');
  await expect(pick.getByRole('button')).toHaveCount(5); // ×, Upload a picture…, and the script's three pictures (.jpg, .svg, .png): no video, sound or document
  await pick.getByRole('button', { name: 'leaf-closeup.jpg' }).click();
  await expect(page.getByLabel('How it will read').locator('img')).toBeVisible();
  await expect.poll(() => video(page)).toContain('thumbnail: assets/leaf-closeup.jpg');

  // Subtitles, as Export › Subtitles last made them (here: from the timeline).
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByText('Subtitles', { exact: true }).locator('..').getByRole('button', { name: 'Save…' }).click()]);
  expect(file.suggestedFilename()).toBe('How Photosynthesis Works.srt');
});

// YT-2: a picture from this computer, in no row, is copied into assets/ and chosen; the Assets tab never offers it
// for clearing out. Anything a browser can't show as a picture stays out.
test('a thumbnail uploaded from this computer is copied in, chosen and kept off Not used in any row', async ({ page }) => {
  await open(page, { 'Episode 03/assets/old-unused.png': picture });
  await page.getByRole('button', { name: 'Choose…' }).click();
  const pick = page.getByRole('dialog');
  const upload = pick.getByRole('button', { name: 'Upload a picture…' });
  await expect(upload).toBeVisible();
  // Dropped from Explorer onto the window, as the button would.
  const dropped = await page.evaluateHandle(() => {
    const data = new DataTransfer();
    data.items.add(new File(['x'], 'notes.txt', { type: 'text/plain' }));
    return data;
  });
  await pick.getByRole('group', { name: 'Pictures' }).dispatchEvent('drop', { dataTransfer: dropped });
  await expect(pick.getByRole('status')).toContainText("notes.txt isn't a picture a browser can show.");
  expect(await listFiles(page, 'Episode 03/assets')).not.toContain('notes.txt');
  await pick.locator('input[type=file]').setInputFiles({ name: 'Video Cover.bmp', mimeType: 'image/bmp', buffer: bmp(320, 180) });
  await expect(pick).toHaveCount(0);
  await expect(page.getByLabel('How it will read').locator('img')).toBeVisible();
  await expect.poll(() => video(page)).toContain('thumbnail: assets/Video Cover.bmp');
  expect(await listFiles(page, 'Episode 03/assets')).toContain('Video Cover.bmp');
  // It is in the window next time, first and chosen, though no row has it.
  await page.getByRole('button', { name: 'Choose…' }).click();
  await expect(pick.getByRole('button', { name: 'Video Cover.bmp' })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');

  await page.getByRole('button', { name: 'Back to the script' }).click();
  await page.getByRole('button', { name: /^Assets/ }).click();
  const prune = page.getByRole('region', { name: 'Not used in any row' });
  await expect(prune.getByText('old-unused.png')).toBeVisible();
  await expect(prune.getByText('Video Cover.bmp')).toHaveCount(0);
});

test('Publish waits for a link, moves the status by hand, and Unpublish puts it back', async ({ page }) => {
  await open(page);
  const publish = page.getByRole('button', { name: 'Publish', exact: true });
  await expect(publish).toBeDisabled();
  await page.getByLabel('Link to the video').fill('watch/abc');
  await expect(page.getByText('A link starts with https:// or http://')).toBeVisible();
  await expect(publish).toBeDisabled();
  await page.getByLabel('Link to the video').fill(LINK);
  await publish.click();

  const day = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  await expect(page.getByRole('button', { name: 'Unpublish' })).toBeVisible();
  await expect(page.getByText(`Published · ${day}`)).toHaveCount(2); // the export screen's top bar, and where Publish was
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain('status: published');
  await expect.poll(() => video(page)).toMatch(new RegExp(`^---\\nlink: ${LINK}\\npublished: \\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\dZ\\n---\\n$`));
  const made = (await versions(page)).find((v) => v.note === 'Published');
  expect(made).toMatchObject({ official: true, series: 'p', link: LINK, was: 'in review' });

  // The script's top bar says so, and History shows it the way it shows an approval, with the link.
  await page.getByRole('button', { name: 'Back to the script' }).click();
  await expect(page.locator('header .state')).toHaveText(`Published${day}`); // the dot between is drawn by the style
  await page.getByRole('button', { name: 'History' }).click();
  const entries = page.getByRole('navigation', { name: 'Versions' }).getByRole('button');
  await expect(entries.filter({ hasText: 'p1Published' })).toContainText(LINK);
  await expect(page.getByRole('link', { name: LINK })).toHaveAttribute('target', '_blank');

  // Unpublish: back to what it was, with its own entry.
  await page.getByRole('button', { name: 'Export / Share' }).click();
  await page.getByRole('button', { name: 'Published video' }).click();
  await page.getByRole('button', { name: 'Unpublish' }).click();
  await expect(page.getByText('Not published yet')).toBeVisible();
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain('status: in review');
  await expect.poll(() => video(page)).toBe(`---\nlink: ${LINK}\n---\n`);
  expect((await versions(page)).some((v) => v.note === 'Unpublished' && !v.official)).toBe(true);
  await page.getByRole('button', { name: 'Back to the script' }).click(); // back on History, which reads the new entry
  await expect(entries.filter({ hasText: 'Unpublished' })).toHaveCount(1);
});

test('a link in video.md that is not http(s) is never a link (SE-3)', async ({ page }) => {
  await open(page, { [VIDEO]: '---\ntitle: <img src=x onerror="window.pwned=1">\nlink: javascript:window.pwned=1\n---\n\n<script>window.pwned=1</script>\n' });
  await expect(page.getByLabel('Link to the video')).toHaveValue('javascript:window.pwned=1');
  await expect(page.getByLabel('How it will read')).toContainText('No link yet');
  await expect(page.getByLabel('How it will read').getByRole('link')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Publish', exact: true })).toBeDisabled();
  expect(await page.evaluate(() => (window as unknown as { pwned?: number }).pwned)).toBeUndefined();
});
