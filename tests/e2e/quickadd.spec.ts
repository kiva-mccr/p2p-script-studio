import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { listFiles, readFile, setUp } from './folder';

// AS-18 (Kiva's picks, 2026-12-14): quick-add from the Assets tab. A note still to find gets Add, a missing file
// Find it…; a file is named after the note, and a drop on the item does the same as Choose a file….
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const FILES = { 'Episode 03/script.md': example, 'Episode 03/assets/leaf-closeup.jpg': 'jpg', 'Episode 03/assets/music-bed.mp3': 'mp3' };
const NOTE = 'Park b-roll of a deep breath (to film)';

async function openAssets(page: Page, files: Record<string, string> = FILES) {
  await setUp(page, '#/Episode%2003', files);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Assets/ }).click();
  return page.getByRole('region', { name: 'Assets' });
}

async function chooseFrom(page: Page, item: ReturnType<Page['locator']>, button: string, file: { name: string; buffer: Buffer }) {
  await item.getByRole('button', { name: new RegExp(`^${button}`) }).click();
  const menu = page.getByRole('menu');
  await expect(menu.getByRole('menuitem')).toHaveText(button === 'Add' ? ['Choose a file…', 'Reuse a file…', 'Paste a link'] : ['Choose a file…', 'Reuse a file…']);
  const chooser = page.waitForEvent('filechooser');
  await menu.getByRole('menuitem', { name: 'Choose a file…' }).click();
  await (await chooser).setFiles([{ ...file, mimeType: 'application/octet-stream' }]);
}

test('Add on a note still to find copies the file in under the note\'s name and puts it in the note\'s place; Undo puts the note back', async ({ page }) => {
  const assets = await openAssets(page);
  const note = assets.locator('li.find').filter({ hasText: 'Park b-roll' });
  await expect(note.locator('.act-head, .add-button')).toHaveText(['Add']);
  await chooseFrom(page, note, 'Add', { name: 'DJI_0042.MP4', buffer: Buffer.from('breath') });
  await expect(assets.locator('li.find')).toHaveCount(0);
  await expect(assets.locator('.files .tile .name')).toContainText(['Park b-roll of a deep breath.mp4']);
  expect(await readFile(page, 'Episode 03/assets/Park b-roll of a deep breath.mp4')).toBe('breath');
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain('- assets/Park b-roll of a deep breath.mp4\n- assets/park-shot-list.txt');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(assets.locator('li.find')).toContainText('Park b-roll of a deep breath (to film)');
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain(`- ${NOTE}\n- assets/park-shot-list.txt`);
});

test('Paste a link fills a note with the link, once; Esc leaves it, anything but http(s) is refused, Undo takes it back', async ({ page }) => {
  const assets = await openAssets(page);
  const note = assets.locator('li.find');
  await note.getByRole('button', { name: /^Add/ }).click();
  await page.getByRole('menuitem', { name: 'Paste a link' }).click();
  const box = note.getByLabel(`Link for ${NOTE}`);
  await expect(box).toBeFocused();
  await box.fill('https://example.org/not-this');
  await box.press('Escape');
  await expect(box).toHaveCount(0);
  await expect(note).toContainText(NOTE);
  await note.getByRole('button', { name: /^Add/ }).click();
  await page.getByRole('menuitem', { name: 'Paste a link' }).click();
  await box.fill('javascript:alert(1)');
  await box.press('Enter');
  await expect(page.getByText('A link starts with http:// or https://.')).toBeVisible();
  await note.getByRole('button', { name: /^Add/ }).click();
  await page.getByRole('menuitem', { name: 'Paste a link' }).click();
  await note.getByLabel(`Link for ${NOTE}`).fill('https://example.org/breath.mp4');
  await page.keyboard.press('Enter');
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain('- https://example.org/breath.mp4\n- assets/park-shot-list.txt');
  expect(await readFile(page, 'Episode 03/script.md')).not.toContain('not-this');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain(`- ${NOTE}\n- assets/park-shot-list.txt`);
});

test('Find it… on a missing file copies a file in under its name, so no row changes', async ({ page }) => {
  const assets = await openAssets(page);
  const lost = assets.locator('li.lost').filter({ hasText: 'glucose-model.png' });
  await chooseFrom(page, lost, 'Find it…', { name: 'IMG_7.PNG', buffer: Buffer.from('png') });
  await expect(page.getByText('glucose-model.png is in the folder now.')).toBeVisible();
  expect(await readFile(page, 'Episode 03/assets/glucose-model.png')).toBe('png');
  await expect(assets.locator('li.lost').filter({ hasText: 'glucose-model.png' })).toHaveCount(0, { timeout: 10000 }); // the 5 s check
});

test('Find it… with another kind of file names the rows after it, with Undo', async ({ page }) => {
  const assets = await openAssets(page);
  const lost = assets.locator('li.lost').filter({ hasText: 'storyboard-p4.pdf' });
  await chooseFrom(page, lost, 'Find it…', { name: 'board.png', buffer: Buffer.from('png') });
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain('- assets/storyboard-p4.png');
  expect(await listFiles(page, 'Episode 03/assets')).toContain('storyboard-p4.png');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain('- assets/storyboard-p4.pdf');
});

test('a file dropped on a note says where it goes, then fills it; the right-click menu has the same ways', async ({ page }) => {
  const assets = await openAssets(page);
  const note = assets.locator('li.find');
  await note.click({ button: 'right' });
  await expect(page.getByRole('menu', { name: 'Actions' }).getByRole('menuitem')).toHaveText(['Add a file…', 'Reuse a file…', 'Paste a link', 'Go to row 5']);
  await page.keyboard.press('Escape');
  await note.evaluate((li) => {
    const data = new DataTransfer();
    data.items.add(new File(['deep'], 'clip.webm', { type: 'video/webm' }));
    const over = () => li.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: data }));
    over();
    const every = setInterval(over, 50);
    (window as unknown as { dropIt: () => void }).dropIt = () => {
      clearInterval(every);
      li.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data }));
    };
  });
  await expect(note).toHaveClass(/drop-over/);
  await expect(note.getByText('Drop to fill row 5')).toBeVisible();
  await page.evaluate(() => (window as unknown as { dropIt: () => void }).dropIt());
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain('- assets/Park b-roll of a deep breath.webm');
  expect(await readFile(page, 'Episode 03/assets/Park b-roll of a deep breath.webm')).toBe('deep');
});

test('Reuse a file fills a note with a file from the folder, under its own name', async ({ page }) => {
  const assets = await openAssets(page);
  await assets.locator('li.find').getByRole('button', { name: /^Add/ }).click();
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  const box = page.getByRole('dialog');
  await box.getByRole('button', { name: /music-bed\.mp3/ }).first().click();
  await box.getByRole('button', { name: 'Add to row 5' }).click();
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain('- assets/music-bed.mp3\n- assets/park-shot-list.txt');
});
