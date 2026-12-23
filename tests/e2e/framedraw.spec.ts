import { expect, test, type Page } from './base';
import { listFiles, readFile } from './folder';

// DR-2 (Kiva's picks 2026-12-18): the preview's pencil hands the picture of the moment to a drawing plugin, and what
// the plugin saves goes into a new comment's box in Review, the moment typed first; the comment then shows that
// moment again. The comment's file and the locked box are as they were.

// A drawing tool from somewhere else: it takes a dropped picture, says its size and its middle's colour, and its
// Save downloads the picture with a blue square drawn on it.
const MARKER = `<!doctype html><html><head><title>Marker</title></head><body style="margin:0">
<div id="zone" style="height:100vh"><button id="save">Save</button><p id="got"></p></div>
<script>
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
  const zone = document.getElementById('zone');
  zone.addEventListener('dragover', (e) => e.preventDefault());
  zone.addEventListener('drop', async (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0], picture = await createImageBitmap(file);
    canvas.width = picture.width; canvas.height = picture.height;
    pen.drawImage(picture, 0, 0);
    const [r, g, b, a] = pen.getImageData(picture.width / 2, picture.height / 2, 1, 1).data;
    document.getElementById('got').textContent = file.name + ' ' + picture.width + 'x' + picture.height + ' ' + (r > 200 && g < 60 && b < 60 ? 'red' : r + ',' + g + ',' + b) + (a === 255 ? '' : ' see-through');
  });
  document.getElementById('save').addEventListener('click', () => {
    pen.fillStyle = '#00f'; pen.fillRect(0, 0, 40, 40);
    canvas.toBlob((blob) => { const a = document.createElement('a'); a.download = 'marked.png'; a.href = URL.createObjectURL(blob); a.click(); });
  });
</script></body></html>`;
const about = (name: string) => JSON.stringify({ name, licence: 'MIT', show: 'window' });
const RED = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#ff0000"/></svg>';
const words = (n: number) => Array.from({ length: n }, (_, i) => `word${i}`).join(' ');
const SCRIPT = `# Draw\n\n## 1 <!-- id: d1 -->\nDialogue:\n${words(30)}\n\n## 2 <!-- id: d2 -->\nDialogue:\n${words(30)}\n\nFiles:\n- assets/red.svg\n`;
const FILES = { 'Episode 03/script.md': SCRIPT, 'Episode 03/assets/red.svg': RED, 'plugins/marker/index.html': MARKER, 'plugins/marker/plugin.json': about('Marker') };

const timeline = (page: Page) => page.getByRole('region', { name: 'Timeline' });
async function add(page: Page, plugin: string) {
  await page.getByRole('button', { name: 'More', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Plugins', exact: true }).click();
  const win = page.getByRole('dialog', { name: /Plugins|Add|New plugin/ });
  await win.getByRole('button', { name: `Add ${plugin}` }).click();
  await win.getByRole('button', { name: 'Allow' }).click();
  await page.getByRole('dialog', { name: plugin }).getByRole('button', { name: 'Close' }).click(); // a window plugin opens once added
}

test('a frame of the preview is drawn on in a plugin and becomes a comment’s picture, which shows the moment again', async ({ page, studio }) => {
  await studio.open(FILES);
  const t = timeline(page);
  await t.getByRole('button', { name: 'Unfold', exact: true }).click();
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  // No plugin added: no pencil.
  await expect(t.getByRole('button', { name: 'Pause' }).or(t.getByRole('button', { name: 'Play' })).first()).toBeVisible();
  await expect(t.getByRole('button', { name: 'Draw on this frame' })).toHaveCount(0);
  await add(page, 'Marker');
  await expect(t.locator('.preview canvas.stage')).toBeAttached({ timeout: 15000 });
  const time = (await t.locator('.preview .time').textContent())!.split(' / ')[0]; // row 2's start, on the clock

  await t.getByRole('button', { name: 'Draw on this frame' }).click();
  const box = page.getByRole('dialog', { name: 'Marker' });
  await expect(box.getByText(`Working on the frame at ${time}, from row 2`)).toBeVisible();
  // The plugin got the picture the preview shows (the row's red picture, off the stage's canvas), at the video's size.
  await expect(page.frameLocator('iframe[title="Marker"]').locator('#got')).toHaveText('frame 0 s into row 2.png 1280x720 red', { timeout: 15000 });
  await page.frameLocator('iframe[title="Marker"]').getByRole('button', { name: 'Save' }).click();
  await expect(box.getByRole('status')).toContainText('It made marked.png.');
  await expect(box.getByRole('button', { name: 'Save as a new file on row 2' })).toBeVisible(); // still offered
  expect(await listFiles(page, 'Episode 03/.studio/files')).toEqual([]); // nothing is written yet

  // Its drawing lands in a new comment's box in Review, on row 2, the moment typed first; the window is gone.
  await box.getByRole('button', { name: 'Add to a comment on row 2' }).click();
  await expect(box).toHaveCount(0);
  const form = page.getByRole('form', { name: 'New comment' });
  await expect(form.getByRole('list', { name: 'Attached files' }).getByRole('listitem')).toHaveCount(1);
  await expect(form.getByRole('list', { name: 'Attached files' })).toContainText('frame 0 s into row 2.png');
  await expect(form.getByLabel('Comment', { exact: true })).toHaveText(`At ${time}:`);
  expect(await listFiles(page, 'Episode 03/.studio/files')).toEqual([]);
  await form.getByLabel('Comment', { exact: true }).pressSequentially('too red');
  await form.getByRole('button', { name: 'Add comment' }).click();
  await expect(form).toHaveCount(0);

  // An ordinary comment with an ordinary file: the note names row 2, its words and the picture, and nothing new.
  const card = page.getByRole('article', { name: 'Comment by Sam' });
  await expect(card.getByRole('button', { name: 'Open frame 0 s into row 2.png' }).locator('img')).toBeVisible();
  const [note] = await listFiles(page, 'Episode 03/.studio/comments');
  const kept = JSON.parse(await readFile(page, `Episode 03/.studio/comments/${note}`));
  expect(Object.keys(kept).sort()).toEqual(['field', 'files', 'id', 'kind', 'on', 'quote', 'row', 'text', 'v', 'when', 'who'].sort());
  expect(kept).toMatchObject({ row: 'd2', on: 'timeline', text: `At ${time}: too red`, files: [{ name: 'frame 0 s into row 2.png' }] });

  // Show: the playhead goes back to that moment from anywhere.
  await timeline(page).getByRole('button', { name: /^Row 1 · / }).click();
  await expect(timeline(page).locator('.preview .time')).toHaveText(/^0:00/);
  await page.keyboard.press('Escape'); // the blank comment box that click opened goes: it would move the card under the pointer
  await expect(page.getByRole('form', { name: 'New comment' })).toHaveCount(0);
  await card.getByRole('button', { name: `Show ${time}` }).click();
  await expect(timeline(page).locator('.preview .time')).toHaveText(new RegExp(`^${time}`));
});

test('with two plugins the pencil asks which; a frame with no picture is the row’s card of words', async ({ page, studio }) => {
  await studio.open({ ...FILES, 'plugins/other/index.html': MARKER.replace('Marker', 'Other').replace("a.download = 'marked.png'", "a.download = 'marked.svg'").replace('canvas.toBlob((blob) => {', "canvas.toBlob((png) => { const blob = new Blob(['<svg xmlns=\"http://www.w3.org/2000/svg\"/>'], { type: 'image/svg+xml' }); void png;"), 'plugins/other/plugin.json': about('Other') });
  const t = timeline(page);
  await t.getByRole('button', { name: 'Unfold', exact: true }).click();
  await t.getByRole('button', { name: /^Row 1 · / }).click();
  await add(page, 'Marker');
  await add(page, 'Other');
  await t.getByRole('button', { name: 'Draw on this frame' }).click();
  await page.getByRole('menu', { name: 'Draw on this frame' }).getByRole('menuitem', { name: 'Draw in Other' }).click();
  await expect(page.getByRole('dialog', { name: 'Other' }).getByText('Working on the frame at 0:00, from row 1')).toBeVisible();
  // The card's dark ground, not a see-through or empty picture.
  await expect(page.frameLocator('iframe[title="Other"]').locator('#got')).toHaveText(/^frame 0 s into row 1\.png 1280x720 \d+,\d+,\d+$/, { timeout: 15000 });
  // What it saves is no PNG: a comment's picture goes under the frame's .png name, so it is only offered as a file.
  const other = page.getByRole('dialog', { name: 'Other' });
  await page.frameLocator('iframe[title="Other"]').getByRole('button', { name: 'Save' }).click();
  await expect(other.getByRole('status')).toContainText('It made marked.svg.');
  await expect(other.getByRole('button', { name: 'Save as a new file on row 1' })).toBeVisible();
  await expect(other.getByRole('button', { name: /Add to a comment/ })).toHaveCount(0);
});

// DR-3: the box is told which tab a plugin was opened from, one word on its page's root, there before the app runs
// and set again with each picture handed in. Sketch shows its short Review note menu from Review by it.
const TELLER = `<!doctype html><html><head><title>Teller</title></head><body style="margin:0">
<div id="zone" style="height:100vh"><p id="first"></p><p id="got"></p></div>
<script>
  const tab = () => document.documentElement.dataset.studioTab;
  document.getElementById('first').textContent = 'opened from ' + tab();
  const zone = document.getElementById('zone');
  zone.addEventListener('dragover', (e) => e.preventDefault());
  zone.addEventListener('drop', (e) => { e.preventDefault(); document.getElementById('got').textContent = 'handed from ' + tab(); });
</script></body></html>`;

test('a plugin is told the tab it was opened from, and again with each frame handed in', async ({ page, studio }) => {
  await studio.open({ ...FILES, 'plugins/marker/index.html': TELLER });
  const t = timeline(page);
  await t.getByRole('button', { name: 'Unfold', exact: true }).click();
  await t.getByRole('button', { name: /^Row 2 · / }).click();
  await add(page, 'Marker');
  const inBox = page.frameLocator('iframe[title="Marker"]');
  await t.getByRole('button', { name: 'Draw on this frame' }).click();
  await expect(inBox.locator('#first')).toHaveText('opened from write', { timeout: 15000 });
  await expect(inBox.locator('#got')).toHaveText('handed from write', { timeout: 15000 });
  await page.getByRole('dialog', { name: 'Marker' }).getByRole('button', { name: 'Close' }).click();

  await page.getByRole('button', { name: /^Review/ }).click();
  await timeline(page).getByRole('button', { name: 'Draw on this frame' }).click();
  await expect(inBox.locator('#first')).toHaveText('opened from review', { timeout: 15000 });
  await expect(inBox.locator('#got')).toHaveText('handed from review', { timeout: 15000 });
  // Only that word: the page's root holds nothing else of the site's.
  expect(await inBox.locator('html').evaluate((el) => Object.keys((el as HTMLElement).dataset))).toEqual(['studioTab']);
});
