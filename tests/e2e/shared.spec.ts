import { expect, test } from './base';
import { bmp, colourAt, listFiles, readFile, setUp, webm } from './folder';
import { wordFile } from '../zip';

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="#4a4"/></svg>';
const row = (files: string[]) => `## 1 <!-- id: aaaaa -->\nDialogue:\nHello.\n\nOn screen:\n\nFiles:\n${files.map((f) => `- ${f}\n`).join('')}`;
const FILES = {
  'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${row(['assets/leaf.svg'])}`,
  'Trailer/assets/leaf.svg': 'old leaf',
  'Water Cycle/script.md': `---\ntitle: The Water Cycle\nstatus: approved\n---\n\n${row(['assets/leaf.svg', '[Rain sound](https://example.com/rain.mp3)'])}`,
  'Water Cycle/assets/leaf.svg': SVG,
  'Water Cycle/assets/cloud.mp4': 'mp4',
  'Empty/script.md': `---\ntitle: Empty\n---\n\n${row([])}`,
};

async function openBrowser(page: import('@playwright/test').Page, more: Record<string, string> = {}) {
  await setUp(page, '#/Trailer', { ...FILES, ...more });
  return reopen(page);
}

// The row's Add opens its menu, and Reuse a file… the window.
async function reopen(page: import('@playwright/test').Page) {
  const reuse = page.getByRole('menuitem', { name: 'Reuse a file…' });
  if (!(await reuse.isVisible())) {
    await page.getByLabel('Dialogue, row 1').hover();
    await page.getByRole('button', { name: /^Add to row \d+'s files$/ }).click();
  }
  await reuse.click();
  return page.getByRole('dialog', { name: 'Reuse a file' });
}

test('Reuse a file lists this script\'s files first, then every other script with files, and copies a picked file in', async ({ page }) => {
  const box = await openBrowser(page);
  await expect(box.locator('.sum')).toHaveText('4 files in 2 scripts');
  await expect(box.locator('h3')).toHaveText(['In this script', 'The Water Cycle · Approved']); // not one with no files
  await expect(box.locator('.tile .name')).toHaveText(['leaf.svg', 'cloud.mp4', 'leaf.svg', 'Rain sound']);
  await expect(box.locator('.tile .uses')).toHaveText(['Row 1', 'Not in any row', 'In 1 row', 'In 1 row']);
  await expect(box.locator('.tile img:visible')).toHaveCount(1);
  await expect(box.getByRole('button', { name: 'Add to row 1' })).toBeDisabled();
  await box.getByRole('region', { name: 'The Water Cycle' }).getByRole('button', { name: /leaf\.svg/ }).click();
  await expect(box.locator('.foot')).toContainText("leaf.svg will be copied into this script's assets folder.");
  await box.getByRole('button', { name: 'Add to row 1' }).click();
  await expect(box).toHaveCount(0);
  // This script already has a leaf.svg: the copy gets a number, and nothing is overwritten.
  await expect(page.getByRole('button', { name: 'Open leaf 2.svg', exact: true })).toBeVisible();
  await expect(page.getByText('Copied from The Water Cycle')).toBeVisible();
  expect(await readFile(page, 'Trailer/assets/leaf 2.svg')).toBe(SVG);
  expect(await readFile(page, 'Trailer/assets/leaf.svg')).toBe('old leaf');
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toContain('- assets/leaf 2.svg');
});

// PF-21: a picture's tile shows a small copy (never the photo drawn small), kept in this browser, so opening the
// window again, even after a reload, reads no picture; a changed picture gets a new copy.
test('thumbnails are small copies kept in the browser, made again only when the picture changes', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { made: number; createImageBitmap: typeof createImageBitmap };
    w.made = 0;
    const make = w.createImageBitmap;
    w.createImageBitmap = ((...args: Parameters<typeof createImageBitmap>) => (w.made++, make(...args))) as typeof createImageBitmap;
  });
  const photo = 'base64:' + bmp(800, 600).toString('base64');
  const box = await openBrowser(page, { 'Water Cycle/assets/photo.bmp': photo });
  const pic = box.getByRole('button', { name: /photo\.bmp/ }).locator('img');
  const size = () => pic.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight]);
  await expect.poll(size).toEqual([320, 240]);
  const made = () => page.evaluate(() => (window as unknown as { made: number }).made);
  const first = await made();
  expect(first).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await reopen(page);
  await expect.poll(size).toEqual([320, 240]);
  expect(await made()).toBe(first);
  // After a reload the copy comes from the browser's store.
  await page.reload();
  await reopen(page);
  await expect.poll(size).toEqual([320, 240]);
  expect(await made()).toBe(0);
  // Someone replaces the picture: its tile is made from the new one.
  await page.keyboard.press('Escape');
  await page.evaluate(async (bytes) => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Video Scripts');
    const dir = await (await root.getDirectoryHandle('Water Cycle')).getDirectoryHandle('assets');
    const w = await (await dir.getFileHandle('photo.bmp')).createWritable();
    await w.write(Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)));
    await w.close();
  }, bmp(200, 150).toString('base64'));
  await reopen(page);
  await expect.poll(size).toEqual([200, 150]); // small already: shown as itself
});

// EX-32 (Kiva's pick 2026-12-18): a Word file's tile shows its page 1, as in Assets, kept like a picture's small copy.
test('a Word file\'s tile shows its page 1', async ({ page }) => {
  const word = 'base64:' + wordFile([['Rain worksheet', 'Draw a cloud.']]).toString('base64');
  const box = await openBrowser(page, { 'Water Cycle/assets/rain.docx': word });
  const pic = box.getByRole('button', { name: /rain\.docx/ }).locator('img');
  await expect.poll(() => pic.evaluate((img: HTMLImageElement) => img.naturalHeight), { timeout: 20000 }).toBe(240);
});

test('a file of this script is reused as the same file, not copied, and a row that has it gets nothing new (AS-4)', async ({ page }) => {
  const box = await openBrowser(page);
  await box.getByRole('region', { name: 'In this script' }).getByRole('button', { name: /leaf\.svg/ }).click();
  await expect(box.locator('.foot')).toContainText('leaf.svg is already in this script: the row uses the same file.');
  await box.getByRole('button', { name: 'Add to row 1' }).click();
  await expect(box).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Open leaf.svg', exact: true })).toHaveCount(1);
  await expect(page.getByText(/Copied from/)).toHaveCount(0);
  expect((await readFile(page, 'Trailer/script.md')).match(/- assets\/leaf\.svg/g)?.length).toBe(1);
  expect(await listFiles(page, 'Trailer/assets')).toEqual(['leaf.svg']);
});

test('files dropped on a row are copied in; while dragging, every row is outlined and the one under the pointer is solid', async ({ page }) => {
  const two = `## 1 <!-- id: aaaaa -->\nDialogue:\nHello.\n\nOn screen:\n\nFiles:\n\n## 2 <!-- id: bbbbb -->\nDialogue:\nBye.\n\nOn screen:\n\nFiles:\n`;
  await setUp(page, '#/Trailer', { 'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${two}` });
  const first = page.getByRole('group', { name: 'Images and files, row 1' });
  const second = page.getByRole('group', { name: 'Images and files, row 2' });
  await expect(first).not.toHaveClass(/target/);
  // A real drag sends dragover again and again while the pointer is over the cell.
  await first.evaluate((cell) => {
    const data = new DataTransfer();
    data.items.add(new File(['sun'], 'sun.txt', { type: 'text/plain' }));
    const over = () => cell.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: data }));
    over();
    const every = setInterval(over, 50);
    (window as unknown as { dropIt: () => void }).dropIt = () => {
      clearInterval(every);
      cell.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data }));
    };
  });
  await expect(first).toHaveClass(/drop-over/);
  await expect(first.getByText('Drop to add to row 1')).toBeVisible();
  await expect(second).toHaveClass(/target/);
  await expect(second).not.toHaveClass(/drop-over/);
  // HP-3: every other cell says so too, and the row is no taller for it.
  await expect(second.getByText('Drop here', { exact: true })).toBeVisible();
  await expect(first.getByText('Drop here', { exact: true })).toHaveCount(0);
  await page.evaluate(() => (window as unknown as { dropIt: () => void }).dropIt());
  await expect(first.getByRole('button', { name: 'Open sun.txt', exact: true })).toBeVisible();
  await expect(second).not.toHaveClass(/target/);
  await expect(first.getByText('Drop to add to row 1')).toHaveCount(0);
  await expect(page.getByText('Drop here', { exact: true })).toHaveCount(0);
  expect(await readFile(page, 'Trailer/assets/sun.txt')).toBe('sun');
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toContain('- assets/sun.txt');
});

// HP-3: with the "Drop here" helper off nothing invites, but the cell under the pointer still shows and the drop works.
test('with the Drop here helper off, only the cell under the pointer shows while a file is dragged, and the drop still works', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('helpers-off', 'drop-cells'));
  const two = `## 1 <!-- id: aaaaa -->\nDialogue:\nHello.\n\nOn screen:\n\nFiles:\n\n## 2 <!-- id: bbbbb -->\nDialogue:\nBye.\n\nOn screen:\n\nFiles:\n`;
  await setUp(page, '#/Trailer', { 'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${two}` });
  const first = page.getByRole('group', { name: 'Images and files, row 1' });
  const second = page.getByRole('group', { name: 'Images and files, row 2' });
  const tall = (await second.boundingBox())!.height;
  await first.evaluate((cell) => {
    const data = new DataTransfer();
    data.items.add(new File(['sun'], 'sun.txt', { type: 'text/plain' }));
    const over = () => cell.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: data }));
    over();
    const every = setInterval(over, 50);
    (window as unknown as { dropIt: () => void }).dropIt = () => {
      clearInterval(every);
      cell.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: data }));
    };
  });
  await expect(first).toHaveClass(/drop-over/);
  await expect(first.getByText('Drop to add to row 1')).toBeVisible();
  await expect(second).not.toHaveClass(/target/);
  await expect(page.getByText('Drop here', { exact: true })).toHaveCount(0);
  expect((await second.boundingBox())!.height).toBe(tall);
  await page.evaluate(() => (window as unknown as { dropIt: () => void }).dropIt());
  await expect(first.getByRole('button', { name: 'Open sun.txt', exact: true })).toBeVisible();
  expect(await readFile(page, 'Trailer/assets/sun.txt')).toBe('sun');
});

test('a file held still over a row keeps the outlines steady, nothing moves, and they go when the drag leaves the window', async ({ page }) => {
  const two = `## 1 <!-- id: aaaaa -->\nDialogue:\nHello.\n\nOn screen:\n\nFiles:\n\n## 2 <!-- id: bbbbb -->\nDialogue:\nBye.\n\nOn screen:\n\nFiles:\n`;
  await setUp(page, '#/Trailer', { 'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${two}` });
  const first = page.getByRole('group', { name: 'Images and files, row 1' });
  const second = page.getByRole('group', { name: 'Images and files, row 2' });
  const before = await second.boundingBox();
  // A real drag held still sends dragenter and one dragover, then nothing (the blinking, 2026-12-04).
  await first.evaluate((cell) => {
    const data = new DataTransfer();
    data.items.add(new File(['sun'], 'sun.txt', { type: 'text/plain' }));
    (window as unknown as { data: DataTransfer }).data = data;
    cell.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: data }));
    cell.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: data }));
  });
  await expect(first).toHaveClass(/drop-over/);
  await page.waitForTimeout(1000); // a window: held while the drag stays
  await expect(first).toHaveClass(/drop-over/);
  await expect(second).toHaveClass(/target/);
  expect(await second.boundingBox()).toEqual(before);
  // The cell under the pointer stays where it is and visible (its class once shared a name with a preview's
  // hidden, absolutely placed name strip, so the whole cell vanished, 2026-12-04).
  expect(await first.evaluate((cell) => [getComputedStyle(cell).position, getComputedStyle(cell).opacity])).toEqual(['relative', '1']);
  await first.evaluate((cell) => {
    const data = (window as unknown as { data: DataTransfer }).data;
    cell.dispatchEvent(new DragEvent('dragleave', { bubbles: true, cancelable: true, dataTransfer: data }));
  });
  await expect(first).not.toHaveClass(/drop-over/);
  await expect(second).not.toHaveClass(/target/);
  // A drop beside the rows, with no dragover first, is refused rather than opened in a tab of its own.
  expect(await page.evaluate(() => {
    const drop = new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: (window as unknown as { data: DataTransfer }).data });
    document.body.dispatchEvent(drop);
    return drop.defaultPrevented;
  })).toBe(true);
});

test('Ctrl+V on a row\'s Images and files pastes a screen grab in as a file; pasted text is left alone (#304)', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const two = `## 1 <!-- id: aaaaa -->\nDialogue:\nHello.\n\nOn screen:\n\nFiles:\n\n## 2 <!-- id: bbbbb -->\nDialogue:\nBye.\n\nOn screen:\n\nFiles:\n`;
  await setUp(page, '#/Trailer', { 'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${two}` });
  const second = page.getByRole('group', { name: 'Images and files, row 2' });
  await page.getByLabel('Dialogue, row 2').hover();
  await expect(second.getByText('or drop a file, or paste a picture')).toBeVisible();
  // A screen grab on the clipboard, as Windows' Snipping Tool leaves it: a PNG with no name.
  await page.evaluate(async () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 40, height: 20 });
    canvas.getContext('2d')!.fillRect(0, 0, 40, 20);
    const png = await new Promise<Blob>((done) => canvas.toBlob((b) => done(b!), 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
  });
  // A click on the cell (not on + Add) gives it the focus, and a real Ctrl+V lands there.
  const box = (await second.boundingBox())!;
  await page.mouse.click(box.x + box.width - 4, box.y + box.height / 2);
  await expect(second).toBeFocused();
  await page.keyboard.press('Control+V');
  await expect(second.getByRole('button', { name: /^Open pasted \d{4}-\d\d-\d\d \d\d-\d\d\.png$/ })).toBeVisible(); // its preview
  await expect.poll(async () => (await listFiles(page, 'Trailer/assets')).filter((n) => n.endsWith('.png')).length).toBe(1);
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toMatch(/## 2[^]*- assets\/pasted [\d-]+ [\d-]+\.png/);
  expect(await readFile(page, 'Trailer/script.md')).not.toMatch(/## 1[^#]*pasted/);
  // Text on the clipboard still pastes into the link box as before.
  await page.evaluate(() => navigator.clipboard.writeText('https://example.com/grab'));
  await page.getByLabel('Dialogue, row 1').hover();
  await page.getByRole('button', { name: /^Add to row \d+'s files$/ }).first().click();
  await page.getByRole('menuitem', { name: 'Paste a link' }).click();
  await page.keyboard.press('Control+V');
  await expect(page.getByLabel('Link or description')).toHaveValue('https://example.com/grab');
  await expect(page.getByLabel('Name for the link')).toBeFocused(); // a pasted link opens its name box (AP-23)
  expect((await listFiles(page, 'Trailer/assets')).length).toBe(1);
});

test('a link is added as the same link, and Find narrows by name', async ({ page }) => {
  const box = await openBrowser(page);
  await box.getByLabel('Find').fill('rain');
  await expect(box.locator('.tile .name')).toHaveText(['Rain sound']);
  await box.getByRole('button', { name: /Rain sound/ }).click();
  await expect(box.locator('.foot')).toContainText('Rain sound is a link: it is added as the same link.');
  await box.getByRole('button', { name: 'Add to row 1' }).click();
  await expect(page.getByRole('link', { name: 'Rain sound' })).toBeVisible();
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toContain('- [Rain sound](https://example.com/rain.mp3)');
});

// AS-16a (Kiva's picks, 2026-12-13): kind chips with counts, and a Find that forgives typos and reads the rows' words.
test('the kind chips narrow the files, and Find forgives a typo and finds a file by its rows\' words', async ({ page }) => {
  const box = await openBrowser(page, {
    'Water Cycle/assets/thunder.wav': 'wav',
    'Water Cycle/voice/aaaaa-1.webm': 'a take', // a recorded voice-over take: never in the browser (Kiva, 2026-12-13)
    'Rivers/script.md': `---\ntitle: Rivers\n---\n\n## 1 <!-- id: bbbbb -->\nDialogue:\nThe snowplough clears the road.\n\nOn screen:\n\nFiles:\n- assets/road.jpg\n`,
    'Rivers/assets/road.jpg': 'jpg',
  });
  const chips = box.getByRole('group', { name: 'Kind' });
  await expect(chips.getByRole('button')).toHaveText(['All6', 'Pictures3', 'Videos1', 'Sound1', 'Links1', 'Not in any row2']);
  await chips.getByRole('button', { name: /^Sound/ }).click();
  await expect(box.locator('.tile .name')).toHaveText(['thunder.wav']);
  await chips.getByRole('button', { name: /^Not in any row/ }).click();
  await expect(box.locator('.tile .name')).toHaveText(['cloud.mp4', 'thunder.wav']);
  await chips.getByRole('button', { name: /^All/ }).click();
  await box.getByLabel('Find').fill('thnder');
  await expect(box.locator('.tile .name')).toHaveText(['thunder.wav']);
  await box.getByLabel('Find').fill('snowplow');
  await expect(box.locator('.tile .name')).toHaveText(['road.jpg']); // its row says "snowplough"
  await chips.getByRole('button', { name: /^Videos/ }).click();
  await expect(box).toContainText('Nothing in videos matches "snowplow".');
});

// AS-16b (Kiva's picks, 2026-12-13): arrows move across the tiles (Tabster), Space opens a file big in our own
// previews, ← → go through the files, Esc closes only the look; Ctrl+A ticks every file shown. AS-17: the big view
// only views (Kiva: "view should just view"), so Enter ticks nothing there.
test('the keyboard moves across the tiles, Space looks at a file big, and Ctrl+A ticks every file shown', async ({ page }) => {
  const box = await openBrowser(page);
  const tiles = box.locator('.tile');
  await expect(box.locator('.body[data-tabster]')).toHaveCount(1); // Tabster fetched and on the grid
  await expect(tiles).toHaveCount(4); // the other scripts' files come in as they are read: → before they came went nowhere (3 runs in 12)
  await tiles.first().focus(); // this script's leaf.svg
  await expect(tiles.first()).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(tiles.nth(1)).toBeFocused(); // on to The Water Cycle's cloud.mp4
  await page.keyboard.press('Space');
  await expect(page.getByRole('dialog', { name: 'cloud.mp4 shown big' })).toContainText('MP4'); // a made-up video: its kind
  await expect(tiles.nth(1)).toHaveAttribute('aria-pressed', 'false'); // Space looks, never ticks
  await page.keyboard.press('ArrowRight');
  const big = page.getByRole('dialog', { name: 'leaf.svg shown big' });
  await expect(big.locator('img')).toBeVisible(); // the whole picture
  await expect(big.getByRole('button')).toHaveText(['', '', '', '']); // open in a new tab, close, previous, next: icons, and nothing that ticks or adds
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: /shown big/ })).toHaveCount(0);
  await expect(box).toBeVisible(); // Esc closed only the look
  await expect(tiles.nth(2)).toBeFocused();
  await expect(tiles.nth(2)).toHaveAttribute('aria-pressed', 'false'); // Enter in the big view ticked nothing
  await tiles.nth(2).click();
  await page.keyboard.press('Control+a');
  await expect(box.getByRole('button', { name: 'Add 4 to row 1' })).toBeVisible();
  await expect(box.locator('.tile.on .tick')).toHaveText(['2', '3', '1', '4']); // the one ticked first stays first
});

// AS-17 (Kiva's picks, 2026-12-13: "B: click picks, double shows big", Lucide icons with tooltips): a double-click
// shows a file big and leaves the ticks as they were; the tile's Look word is an icon with a tooltip; the big view
// has arrows, a × and "open in a new tab", and a press beside the file closes it.
test('a double-click shows a file big and ticks nothing; the icons have tooltips; the big view only views', async ({ page }) => {
  const box = await openBrowser(page);
  const tiles = box.locator('.tile');
  await tiles.nth(3).click(); // Rain sound, ticked
  await tiles.nth(2).dblclick(); // The Water Cycle's leaf.svg
  const big = page.getByRole('dialog', { name: 'leaf.svg shown big' });
  await expect(big.locator('img')).toBeVisible();
  await expect(big.locator('.cap')).toHaveText('leaf.svg · In 1 row');
  await expect(big.getByRole('button', { name: /Tick|Add/ })).toHaveCount(0);
  await big.getByRole('button', { name: 'Previous' }).click();
  await expect(page.getByRole('dialog', { name: 'cloud.mp4 shown big' })).toBeVisible();
  await page.getByRole('dialog', { name: /shown big/ }).getByRole('button', { name: 'Previous' }).click();
  await expect(page.getByRole('dialog', { name: 'leaf.svg shown big' })).toBeVisible(); // this script's, the first
  await expect(page.getByRole('dialog', { name: /shown big/ }).getByRole('button', { name: 'Previous' })).toHaveCount(0); // nothing before it
  await page.getByRole('dialog', { name: /shown big/ }).getByRole('button', { name: 'Next' }).hover();
  await expect(page.locator('.tip')).toHaveText('Next · →');
  await expect(page.getByRole('dialog', { name: /shown big/ }).getByRole('button', { name: 'Open in a new tab' })).toBeVisible(); // pressed in the Files test below
  await page.getByRole('dialog', { name: /shown big/ }).click({ position: { x: 5, y: 300 } }); // beside the file
  await expect(page.getByRole('dialog', { name: /shown big/ })).toHaveCount(0);
  await expect(box.locator('.tile.on .name')).toHaveText(['Rain sound']); // the double-click ticked nothing
  // The tile's own icon, on the pointer.
  await tiles.nth(1).hover();
  const see = box.locator('.cell').nth(1).getByRole('button', { name: 'See it big' });
  await see.hover();
  await expect(page.locator('.tip')).toHaveText('See it big · Space');
  await see.click();
  await expect(page.getByRole('dialog', { name: 'cloud.mp4 shown big' })).toBeVisible();
  await page.getByRole('dialog', { name: /shown big/ }).getByRole('button', { name: 'Close' }).click();
  await expect(page.getByRole('dialog', { name: /shown big/ })).toHaveCount(0);
  await expect(box.locator('.tile.on .name')).toHaveText(['Rain sound']);
  await expect(box.getByText('Look', { exact: true })).toHaveCount(0);
});

// AS-16c (Kiva's picks, 2026-12-13): List shows every file's details as columns, read from the files; a heading
// sorts by it, a second click reverses; clicking a line ticks as a tile does; a right-click menu on a file.
test('List view shows each file\'s kind, length, pixels and size, sorts by a heading, and ticks a line', async ({ page }) => {
  const clip = await webm(page, 2000);
  const box = await openBrowser(page, { 'Water Cycle/assets/rain.webm': clip, 'Water Cycle/assets/photo.bmp': 'base64:' + bmp(300, 200).toString('base64') });
  await box.getByRole('group', { name: 'View' }).getByRole('button', { name: 'List' }).click();
  const names = box.locator('tbody .file');
  await expect(names).toHaveText(['leaf.svg', 'cloud.mp4', 'leaf.svg', 'photo.bmp', 'rain.webm', 'Rain sound']); // the grid's order
  const line = (name: string) => box.locator('tbody tr', { has: page.locator('.file', { hasText: name }) });
  await expect(line('photo.bmp')).toContainText('300 × 200');
  await expect(line('photo.bmp')).toContainText('BMP');
  await expect(line('rain.webm')).toContainText('64 × 36');
  await expect(line('rain.webm').locator('td').nth(2)).toHaveText(/^0:0[12]$/);
  await expect(line('Rain sound')).toContainText('Link');
  await expect(line('Rain sound')).toContainText('The Water Cycle · In 1 row');
  const pixels = box.getByRole('button', { name: 'Pixels' });
  await pixels.click();
  await expect(box.locator('th.pixels')).toHaveAttribute('aria-sort', 'ascending');
  await expect(names).toHaveText(['leaf.svg', 'rain.webm', 'photo.bmp', 'leaf.svg', 'cloud.mp4', 'Rain sound']); // none last
  await pixels.click();
  await expect(box.locator('th.pixels')).toHaveAttribute('aria-sort', 'descending');
  await expect(names.first()).toHaveText('photo.bmp');
  await line('rain.webm').locator('.tile').click();
  await expect(line('rain.webm')).toHaveClass(/on/);
  await expect(box.getByRole('button', { name: 'Add to row 1' })).toBeEnabled();
  await box.getByRole('group', { name: 'View' }).getByRole('button', { name: 'Grid' }).click();
  await expect(box.locator('.tile.on .name')).toHaveText(['rain.webm']); // the tick kept
});

test('a file\'s right-click menu looks at it big, ticks it and opens it', async ({ page }) => {
  const box = await openBrowser(page);
  const tile = box.getByRole('region', { name: 'The Water Cycle' }).getByRole('button', { name: /leaf\.svg/ });
  await tile.click({ button: 'right' });
  const menu = page.getByRole('menu', { name: 'Actions' });
  await expect(menu.getByRole('menuitem')).toHaveText(['See it bigSpace', 'Tick', 'Open']);
  await menu.getByRole('menuitem', { name: 'Tick' }).click();
  await expect(tile).toHaveAttribute('aria-pressed', 'true');
  await tile.click({ button: 'right' });
  await expect(menu.getByRole('menuitem', { name: 'Untick' })).toBeVisible();
  await menu.getByRole('menuitem', { name: /^See it big/ }).click();
  await expect(page.getByRole('dialog', { name: 'leaf.svg shown big' })).toBeVisible();
});

test('Find with no match says so, and Esc closes the window', async ({ page }) => {
  const box = await openBrowser(page);
  await box.getByLabel('Find').fill('zebra');
  await expect(box).toContainText('Nothing matches "zebra".');
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
});

test('Files on the script list shows every script\'s files, shows a file big, and a script\'s name opens it', async ({ page }) => {
  await setUp(page, '', FILES);
  await page.getByRole('button', { name: 'Files', exact: true }).click();
  const box = page.getByRole('dialog', { name: 'Files in every script' });
  await expect(box.locator('h3')).toHaveText(['The Water Cycle · Approved', 'Trailer · Draft']);
  await expect(box.getByRole('button', { name: /Add to row/ })).toHaveCount(0);
  await expect(box.locator('.foot')).not.toContainText('Shift+click'); // nothing to tick here
  await box.getByRole('button', { name: /cloud\.mp4/ }).click(); // AS-17: a click shows it big, where it opened a new tab before
  await expect(page.getByRole('dialog', { name: 'cloud.mp4 shown big' })).toBeVisible();
  const popup = page.waitForEvent('popup');
  await page.getByRole('dialog', { name: /shown big/ }).getByRole('button', { name: 'Open in a new tab' }).click();
  expect((await popup).url()).toMatch(/^blob:/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: /shown big/ })).toHaveCount(0);
  await box.getByRole('link', { name: 'Trailer' }).click();
  await expect(box).toHaveCount(0);
  await expect(page.getByLabel('Dialogue, row 1')).toHaveValue('Hello.');
});

test('a preview dragged onto its own row is refused; dragged onto another row it adds the same file, never a copy', async ({ page }) => {
  const two = `## 1 <!-- id: aaaaa -->\nDialogue:\nHello.\n\nOn screen:\n\nFiles:\n- assets/leaf.svg (timeline)\n\n## 2 <!-- id: bbbbb -->\nDialogue:\nBye.\n\nOn screen:\n\nFiles:\n`;
  await setUp(page, '#/Trailer', { 'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${two}`, 'Trailer/assets/leaf.svg': SVG });
  const first = page.getByRole('group', { name: 'Images and files, row 1' });
  const second = page.getByRole('group', { name: 'Images and files, row 2' });
  const leaf = first.getByRole('button', { name: 'Show leaf.svg on the timeline' });
  await expect(leaf.locator('img')).toBeVisible();
  // A real mouse drag: Chrome hands the picture over as a file (the preview), which used to be copied in.
  async function drag(to: import('@playwright/test').Locator) {
    const from = (await leaf.boundingBox())!;
    const box = (await to.boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2 + 10, from.y + from.height / 2 + 10, { steps: 3 });
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 8 });
    await expect(to).toHaveClass(to === first ? /^((?!target).)*$/ : /drop-over/);
    await page.mouse.up();
  }
  await drag(first);
  await page.waitForTimeout(2000); // past the 1.5 s save, in case a copy were on its way
  expect(await listFiles(page, 'Trailer/assets')).toEqual(['leaf.svg']);
  await expect(first.getByRole('button', { name: 'Show leaf.svg on the timeline' })).toHaveCount(1);
  await drag(second);
  await expect(second.getByRole('button', { name: 'Open leaf.svg', exact: true })).toBeVisible();
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toMatch(/## 2[\s\S]*Files:\n- assets\/leaf\.svg\n/);
  expect(await listFiles(page, 'Trailer/assets')).toEqual(['leaf.svg']);
  // Row 1 keeps its own line as it was.
  expect(await readFile(page, 'Trailer/script.md')).toContain('- assets/leaf.svg (timeline)');
});

test('the browser\'s own drag of a row\'s preview is refused, so Chrome never hands the picture over as a .webp file', async ({ page }) => {
  await setUp(page, '#/Trailer', { 'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${row(['assets/leaf.svg'])}`, 'Trailer/assets/leaf.svg': SVG });
  const img = page.getByRole('group', { name: 'Images and files, row 1' }).getByRole('button', { name: 'Open leaf.svg', exact: true }).locator('img');
  await expect(img).toBeVisible();
  // Real Chrome puts the dragged picture in the drag as a file (2026-12-07); the file is carried by Lift instead (AR-7c).
  expect(await img.evaluate((pic) => {
    const start = new DragEvent('dragstart', { bubbles: true, cancelable: true });
    pic.dispatchEvent(start);
    return start.defaultPrevented;
  })).toBe(true);
});

test('a picture made by the app outside a row (the timeline, Assets) can\'t be dragged, so it is never copied in as a .webp', async ({ page }) => {
  await setUp(page, '#/Trailer', { 'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${row(['assets/leaf.svg'])}`, 'Trailer/assets/leaf.svg': SVG });
  await expect(page.getByRole('button', { name: 'Open leaf.svg', exact: true }).locator('img')).toBeVisible();
  expect(await page.evaluate(() => {
    const pic = document.createElement('img');
    pic.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
    document.body.append(pic);
    const start = new DragEvent('dragstart', { bubbles: true, cancelable: true });
    pic.dispatchEvent(start);
    pic.remove();
    return start.defaultPrevented;
  })).toBe(true);
});

test('several files are ticked, numbered in the order picked, and added to the row in that order; Shift+click ticks a run', async ({ page }) => {
  const box = await openBrowser(page);
  const water = box.getByRole('region', { name: 'The Water Cycle' });
  await water.getByRole('button', { name: /Rain sound/ }).click();
  await water.getByRole('button', { name: /leaf\.svg/ }).click();
  await expect(box.locator('.tile.on .tick')).toHaveText(['2', '1']);
  await expect(box.locator('.foot')).toContainText("2 files picked: 1 will be copied into this script's assets folder, 1 is used as it is.");
  // A second click unticks; Clear unticks them all.
  await water.getByRole('button', { name: /Rain sound/ }).click();
  await expect(box.locator('.tile.on')).toHaveCount(1);
  await water.getByRole('button', { name: /cloud\.mp4/ }).click();
  await expect(box.getByRole('button', { name: 'Add 2 to row 1' })).toBeEnabled();
  await box.getByRole('button', { name: 'Clear' }).click();
  await expect(box.locator('.tile.on')).toHaveCount(0);
  // Shift+click: every file shown from the last one clicked to this one.
  await water.getByRole('button', { name: /cloud\.mp4/ }).click();
  await water.getByRole('button', { name: /Rain sound/ }).click({ modifiers: ['Shift'] });
  await expect(box.locator('.tile.on')).toHaveCount(3);
  await box.getByRole('button', { name: 'Add 3 to row 1' }).click();
  await expect(box).toHaveCount(0);
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toContain('- assets/cloud.mp4\n- assets/leaf 2.svg\n- [Rain sound](https://example.com/rain.mp3)\n');
  await expect(page.getByText('Copied from The Water Cycle')).toHaveCount(3); // each says where it came from
});

// KP-13: one ticked file can't be copied part-way through (removed, still syncing): the row gets the ones copied, and
// the window stays open with the failed one and the rest still ticked, saying so.
test('when one of several ticked files can\'t be copied, the row gets the copied ones and the window stays open on the rest', async ({ page }) => {
  const box = await openBrowser(page);
  const water = box.getByRole('region', { name: 'The Water Cycle' });
  await water.getByRole('button', { name: /leaf\.svg/ }).click();
  await water.getByRole('button', { name: /cloud\.mp4/ }).click();
  await water.getByRole('button', { name: /Rain sound/ }).click();
  // The clip goes from the shared folder after it was ticked, before Add.
  await page.evaluate(async () => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Video Scripts');
    await (await (await root.getDirectoryHandle('Water Cycle')).getDirectoryHandle('assets')).removeEntry('cloud.mp4');
  });
  await box.getByRole('button', { name: 'Add 3 to row 1' }).click();
  await expect(box.locator('.foot')).toContainText("cloud.mp4 couldn't be copied.");
  await expect(box).toBeVisible();
  await expect(box.locator('.tile.on .name')).toHaveText(['cloud.mp4', 'Rain sound']);
  await expect(box.locator('.tile.on .tick')).toHaveText(['1', '2']);
  await expect(box.getByRole('button', { name: 'Add 2 to row 1' })).toBeEnabled();
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toContain('- assets/leaf.svg\n- assets/leaf 2.svg\n');
  expect(await readFile(page, 'Trailer/script.md')).not.toContain('cloud.mp4');
  // Untick the lost clip; the rest goes in and the window closes as usual.
  await water.getByRole('button', { name: /cloud\.mp4/ }).click();
  await box.getByRole('button', { name: 'Add to row 1' }).click();
  await expect(box).toHaveCount(0);
  await expect.poll(() => readFile(page, 'Trailer/script.md')).toContain('- assets/leaf 2.svg\n- [Rain sound](https://example.com/rain.mp3)\n');
});

// Kiva, 2026-12-11 (pick B): a video's tile shows its still and length, and the pointer across it skims through the
// clip, with a bar for where it is; off it, the still again.
test('a video shows its still and length, and skims as the pointer moves across it', async ({ page }) => {
  const clip = await webm(page, 2000);
  const box = await openBrowser(page, { 'Water Cycle/assets/rain.webm': clip });
  const tile = box.getByRole('region', { name: 'The Water Cycle' }).getByRole('button', { name: /rain\.webm/ });
  const pic = tile.locator('.pic');
  await expect(pic.locator('img')).toBeVisible();
  await expect(pic.locator('.length')).toHaveText(/^0:0[12]$/);
  const at = async (x: number) => {
    const b = (await pic.boundingBox())!;
    await page.mouse.move(b.x + b.width * x, b.y + b.height / 2);
    await expect(pic.locator('.skim')).toBeVisible();
    await expect.poll(async () => Math.round(parseFloat((await pic.locator('.bar').getAttribute('style'))!.slice(7)))).toBe(Math.round(x * 100));
    return (await colourAt(page, pic, [[0.5, 0.3]]))[0];
  };
  const start = await at(0.05);
  const end = await at(0.95);
  expect(start.some((c, i) => Math.abs(c - end[i]) > 30)).toBe(true); // two different moments of the clip
  await page.mouse.move(0, 0);
  await expect(pic.locator('.skim')).toBeHidden();
  await expect(pic.locator('.bar')).toHaveCount(0);
});

// AS-14b (Kiva's go, 2026-12-12): the moment under the pointer is asked for first and alone, so it shows before the
// other nine are made; the stills are kept, so skimming the same video after the window opens again asks for nothing.
test('a skim asks for the moment under the pointer first, and keeps its stills for the next opening', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { skimAsks: number[][] };
    w.skimAsks = [];
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, message: unknown, ...rest: never[]) {
      const at = (message as { at?: number[] })?.at;
      if (at && (at.length !== 1 || at[0] > 0.1)) w.skimAsks.push(at); // a video's own still is asked at 0.1 s
      return post.call(this, message, ...rest);
    } as typeof post;
  });
  const clip = await webm(page, 2000);
  let box = await openBrowser(page, { 'Water Cycle/assets/rain.webm': clip });
  const pic = () => box.getByRole('region', { name: 'The Water Cycle' }).getByRole('button', { name: /rain\.webm/ }).locator('.pic');
  await expect(pic().locator('.length')).toBeVisible();
  const asks = () => page.evaluate(() => (window as unknown as { skimAsks: number[][] }).skimAsks);
  // Through the locator, which places the pointer once the picture holds still and is what's under it: a bare move to
  // a box measured as the window opened again once missed it (CI, PR 695). (A trial hover moves the pointer too.)
  const skimAt = async (x: number) => {
    const b = (await pic().boundingBox())!;
    await pic().hover({ position: { x: b.width * x, y: b.height / 2 } });
    await expect(pic().locator('.skim')).toBeVisible();
  };
  await skimAt(0.75);
  await expect.poll(asks).toHaveLength(2);
  const [first, rest] = await asks();
  expect(first).toHaveLength(1);
  expect(rest).toHaveLength(9);
  expect(Math.floor((first[0] / Math.max(...rest, first[0])) * 10)).toBeGreaterThanOrEqual(6); // the pointer's moment, 3/4 in
  await page.keyboard.press('Escape');
  box = await reopen(page);
  await skimAt(0.25);
  expect(await asks()).toHaveLength(2);
});

test('in a sorted List, Ctrl+A numbers the ticks in the order the lines show', async ({ page }) => {
  const box = await openBrowser(page, { 'Water Cycle/assets/photo.bmp': 'base64:' + bmp(300, 200).toString('base64') });
  await box.getByRole('group', { name: 'View' }).getByRole('button', { name: 'List' }).click();
  await expect(box.locator('tbody tr').filter({ hasText: 'photo.bmp' })).toContainText('300 × 200');
  await box.getByRole('button', { name: 'Name' }).click();
  await expect(box.locator('tbody .file')).toHaveText(['cloud.mp4', 'leaf.svg', 'leaf.svg', 'photo.bmp', 'Rain sound']);
  await box.locator('tbody .tile').first().focus();
  await page.keyboard.press('Control+a');
  await expect(box.locator('tbody .tick')).toHaveText(['1', '2', '3', '4', '5']);
});

// AS-16d (Kiva 2026-12-13: "sound waveforms for sure"): a sound's tile shows its waveform (wavesurfer.js) and length;
// the pointer resting on it plays from there through the one player, and leaving stops it.
test('a sound shows its waveform and length, plays while the pointer rests on it, and stops when it leaves', async ({ page }) => {
  const rate = 8000, n = rate * 2, buf = Buffer.alloc(44 + n * 2); // 2 s: quiet, then a tone
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(i > rate ? Math.round(12000 * Math.sin(i / 3)) : 0, 44 + i * 2);
  const box = await openBrowser(page, { 'Water Cycle/assets/thunder.wav': 'base64:' + buf.toString('base64') });
  const pic = box.getByRole('button', { name: /thunder\.wav/ }).locator('.pic');
  await expect(pic.locator('.wave.drawn')).toHaveCount(1);
  await expect(pic.locator('.length')).toHaveText('0:02');
  expect(await pic.locator('.wave').evaluate((el) => el.querySelector('div')?.shadowRoot?.querySelectorAll('canvas').length ?? 0)).toBeGreaterThan(0);
  const playing = () => pic.locator('audio').evaluate((a: HTMLAudioElement) => !a.paused);
  const b = (await pic.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.6, b.y + b.height / 2);
  await expect.poll(playing).toBe(true);
  expect(await pic.locator('audio').evaluate((a: HTMLAudioElement) => a.currentTime)).toBeGreaterThan(1); // from the pointer, not the start
  await page.mouse.move(0, 0);
  await expect.poll(playing).toBe(false);
});

// KP-28: the window kept its own copy of each skim, so once more videos were skimmed than are kept (24; 1 here) the
// first one's stills were closed and skimming it again drew nothing over its plain still.
test('skimming back to a video whose stills were dropped for newer ones makes them again (KP-28)', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('skims-keep', '1'));
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const [rain, snow] = [await webm(page, 2000), await webm(page, 2000)];
  const box = await openBrowser(page, { 'Water Cycle/assets/rain.webm': rain, 'Water Cycle/assets/snow.webm': snow });
  const pic = (name: RegExp) => box.getByRole('region', { name: 'The Water Cycle' }).getByRole('button', { name }).locator('.pic');
  const skim = async (name: RegExp) => {
    await expect(pic(name).locator('.length')).toBeVisible();
    const b = (await pic(name).boundingBox())!;
    await pic(name).hover({ position: { x: b.width * 0.5, y: b.height / 2 } });
    await expect(pic(name).locator('.skim')).toBeVisible();
    await pic(name).hover({ position: { x: b.width * 0.9, y: b.height / 2 } });
  };
  await skim(/rain\.webm/);
  await skim(/snow\.webm/); // rain's stills are dropped and closed
  await page.mouse.move(0, 0);
  await expect(pic(/rain\.webm/).locator('.skim')).toBeHidden();
  await skim(/rain\.webm/);
  // Its skim draws a picture again: before, the closed stills drew nothing over the plain still.
  const drawn = () => pic(/rain\.webm/).locator('canvas.skim').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    return d.some((v, i) => i % 4 === 3 && v > 0);
  });
  await expect.poll(drawn).toBe(true);
  expect(errors.filter((e) => /InvalidState|detached/i.test(e))).toEqual([]);
});

// TL-4: the timeline's own files stay on one line however many there are: as many as fit, then "+N", which opens Full.
test('many files only for the timeline keep to one line, the rest as +N', async ({ page }) => {
  const names = Array.from({ length: 20 }, (_, i) => `assets/p${i}.svg`);
  await setUp(page, '#/Trailer', { 'Trailer/script.md': `---\ntitle: Trailer\n---\n\n${row(names.map((n) => `${n} (timeline)`))}`, ...Object.fromEntries(names.map((n) => [`Trailer/${n}`, SVG])) });
  const strip = page.getByRole('list', { name: 'Only on the timeline, row 1' });
  await expect.poll(() => strip.getByRole('listitem').count()).toBeGreaterThan(1); // once the strip's width is measured
  const shown = await strip.getByRole('listitem').count();
  expect(shown).toBeLessThan(20);
  await expect(strip.getByRole('button', { name: `${20 - shown} more only on the timeline` })).toHaveText(`+${20 - shown}`);
  expect(Math.round((await strip.boundingBox())!.height)).toBe(22);
});
