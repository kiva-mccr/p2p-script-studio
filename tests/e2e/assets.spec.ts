import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { listFiles, readFile, setUp, writeFile } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="#4a4"/></svg>';
// All but two of the example's files are in the folder: storyboard-p4.pdf and glucose-model.png are missing.
const OTHERS = ['leaf-push-in.mp4', 'music-bed.mp3', 'cell-micrograph.tif', 'glucose-notes.docx', 'park-shot-list.txt', 'lesson-slides.pptx'];
const FILES = { 'Episode 03/script.md': example, 'Episode 03/assets/leaf-closeup.jpg': 'jpg', 'Episode 03/assets/icons-ingredients.svg': SVG,
  ...Object.fromEntries(OTHERS.map((f) => [`Episode 03/assets/${f}`, 'x'])) };

const TILE_NAMES = '.files .tile .name';

async function openAssets(page: Page) {
  await setUp(page, '#/Episode%2003', FILES);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Assets/ }).click();
  return page.getByRole('region', { name: 'Assets' });
}

// AS-37b (Kiva's picks, 2026-12-19): the tab is an asset browser: what needs doing in a band on top, the rest as tiles.
test('the Assets tab counts what is missing and shows it first in a band, then what to find, then the rest as tiles', async ({ page }) => {
  await setUp(page, '#/Episode%2003', FILES);
  await expect(page.getByRole('button', { name: /^Assets/ })).toContainText('2');
  await expect(page.getByLabel('2 missing')).toBeVisible();
  await page.getByRole('button', { name: /^Assets/ }).click();
  const assets = page.getByRole('region', { name: 'Assets' });
  await expect(assets.locator('.sum')).toHaveText('12 in 5 rows · 2 missing · 1 to find');
  await expect(assets.locator('h2')).toHaveText(['Needs doing · 3', 'In the folder or linked']);
  const band = assets.getByRole('region', { name: 'Needs doing' });
  await expect(band.locator('li.lost .name')).toHaveText(['storyboard-p4.pdf', 'glucose-model.png']);
  await expect(band.locator('li.lost .pic')).toHaveText(['Missing', 'Missing']);
  await expect(band.locator('li.find')).toContainText('Still to find Park b-roll of a deep breath (to film)');
  await expect(assets.locator(TILE_NAMES)).toHaveText(['leaf-closeup.jpg', 'leaf-push-in.mp4', 'icons-ingredients.svg', 'music-bed.mp3',
    'Chloroplast zoom animation', 'cell-micrograph.tif', 'glucose-notes.docx', 'park-shot-list.txt', 'lesson-slides.pptx']);
  await expect(assets.locator('.files .tile img:visible')).toHaveCount(1); // the svg; the fake files aren't pictures, so no thumbnail is drawn
  await expect(assets.locator('.files .tile').nth(1)).toContainText('MP4'); // a file with no picture shows its kind
  // The band sits above the tiles.
  const [top, tiles] = await Promise.all([band.boundingBox(), assets.locator('.files').boundingBox()]);
  expect(top!.y + top!.height).toBeLessThanOrEqual(tiles!.y);
});

test('List shows each file on a line with its facts, the words of its row and its row numbers; the choice is remembered', async ({ page }) => {
  const assets = await openAssets(page);
  await assets.getByRole('button', { name: 'List', exact: true }).click();
  await expect(assets.locator('thead th')).toHaveText(['Name', 'Kind', 'Length', 'Pixels', 'File', 'Rows']);
  const svg = assets.locator('tbody tr').filter({ hasText: 'icons-ingredients.svg' });
  await expect(svg.locator('.uses')).toHaveText('It needs three simple ingredients: sunlight, water, and carbon dioxide.');
  await expect(svg.locator('td')).toContainText(['SVG', '40 × 20']);
  await expect(assets.getByRole('region', { name: 'Needs doing' })).toBeVisible(); // the band stays on top
  await svg.getByRole('button', { name: 'Row 2' }).click();
  await expect(page.getByLabel('Dialogue, row 2')).toBeFocused();
  await page.reload();
  await page.getByRole('button', { name: /^Assets/ }).click();
  await expect(page.getByRole('region', { name: 'Assets' }).locator('tbody tr')).toHaveCount(9);
  await page.getByRole('region', { name: 'Assets' }).getByRole('button', { name: 'Tiles' }).click();
  await expect(page.getByRole('region', { name: 'Assets' }).locator(TILE_NAMES)).toHaveCount(9);
});

test('the arrow keys move across the tiles, and Space shows the one they are on big', async ({ page }) => {
  const assets = await openAssets(page);
  const tiles = assets.locator('.files .tile');
  await tiles.first().focus();
  await expect(assets.locator('.files')).toHaveAttribute('data-tabster', /mover/); // Tabster is fetched the first time
  await page.keyboard.press('ArrowRight'); // onto the tile's own row number
  await page.keyboard.press('ArrowRight');
  await expect(tiles.nth(1)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('dialog', { name: 'leaf-push-in.mp4 shown big' })).toBeVisible();
});

test('a tile shows its file\'s name and its row numbers on its last line, inside the tile', async ({ page }) => {
  const assets = await openAssets(page);
  const leaf = assets.locator('.files .cell').filter({ hasText: 'leaf-closeup.jpg' });
  const [tile, name, rows] = await Promise.all(['.tile', '.name', '.rows'].map((s) => leaf.locator(s).boundingBox()));
  expect(name!.y + name!.height).toBeLessThanOrEqual(rows!.y + 1);
  expect(rows!.y + rows!.height).toBeLessThanOrEqual(tile!.y + tile!.height);
  await expect(leaf.locator('.rows button')).toHaveText(['Row 1']);
});

test('a file put in the folder stops being missing', async ({ page }) => {
  const assets = await openAssets(page);
  await expect(assets.locator('li.lost')).toHaveCount(2);
  await expect(assets.locator(TILE_NAMES)).toHaveCount(9);
  await writeFile(page, 'Episode 03/assets/glucose-model.png', 'png');
  await expect(assets.locator('li.lost')).toHaveCount(1, { timeout: 10000 }); // the 5 s check
  await expect(assets.locator(TILE_NAMES)).toHaveCount(10); // a tile now
  await expect(page.getByLabel('1 missing')).toBeVisible();
});

test('Order by row puts each row\'s tiles under its section, the band still on top, and is remembered', async ({ page }) => {
  const assets = await openAssets(page);
  await assets.getByRole('button', { name: 'Order: by what needs doing' }).click();
  await expect(assets.locator('h2')).toHaveText(['Needs doing · 3', 'Intro', 'Inside the leaf', 'Wrap-up']);
  await expect(assets.locator('.by-row > .jump')).toHaveText(['Row 1', 'Row 2', 'Row 3', 'Row 4', 'Row 5']);
  await expect(assets.locator('.by-row').nth(3).locator('.name')).toHaveText(['glucose-notes.docx']); // the missing glucose-model.png is in the band
  await page.reload();
  await page.getByRole('button', { name: /^Assets/ }).click();
  await expect(page.getByRole('button', { name: 'Order: by row' })).toBeVisible();
});

test('a row number goes to that row in Write', async ({ page }) => {
  const assets = await openAssets(page);
  await assets.locator('li.find').getByRole('button', { name: 'Row 5' }).click();
  await expect(page.getByLabel('Dialogue, row 5')).toBeFocused();
});

test('the script list says how many files are missing', async ({ page }) => {
  await setUp(page, '', { ...FILES, 'Trailer/script.md': '---\ntitle: Trailer\n---\n' });
  await expect(page.getByRole('link', { name: /How Photosynthesis Works/ }).locator('.missing')).toHaveText('2 missing');
  await expect(page.getByRole('link', { name: /Trailer/ }).locator('.missing')).toHaveCount(0);
});

test('a shot still to find is given to people from the folder or by name, saved in the script (#211)', async ({ page }) => {
  const jo = { v: 1, id: 'jo000001', name: 'Jo', role: 'Camera', email: '', linkedin: '', who: 'Kiva', when: '2026-11-10T10:00:00.000Z' };
  await setUp(page, '#/Episode%2003', { ...FILES, '.studio/people/20261110T100000Z_jo000001_aaaaaaaa.json': JSON.stringify(jo) });
  await page.getByRole('button', { name: /^Assets/ }).click();
  const shot = page.getByRole('region', { name: 'Assets' }).locator('li.find');
  await shot.getByRole('button', { name: '+ Who' }).click();
  await shot.getByRole('button', { name: /Jo\s*Camera/ }).click();
  await shot.getByRole('button', { name: '+ Who' }).click();
  await shot.getByLabel('Who finds or films it').fill('Lee');
  await shot.getByRole('button', { name: 'Add "Lee"' }).click();
  await expect(shot.locator('.person')).toHaveText(['Jo', 'Lee']);
  await expect.poll(() => readFile(page, 'Episode 03/script.md'), { timeout: 10000 }).toContain('- Park b-roll of a deep breath (to film: Jo, Lee)\n');

  await shot.getByRole('button', { name: 'Take Jo off Park b-roll of a deep breath (to film)' }).click();
  await expect(shot.locator('.person')).toHaveText(['Lee']);
  await expect.poll(() => readFile(page, 'Episode 03/script.md'), { timeout: 10000 }).toContain('- Park b-roll of a deep breath (to film: Lee)\n');
  await page.getByRole('button', { name: 'Order: by what needs doing' }).click();
  await expect(shot.locator('.person')).toHaveText(['Lee']); // the band is the same in both orders
});

// AS-16a (Kiva's picks, 2026-12-13): the kind chips and Find narrow the list; the counts at the top stay whole.
test('the kind chips and Find narrow the Assets list, by name or by the words of the rows using a file', async ({ page }) => {
  const assets = await openAssets(page);
  const chips = assets.getByRole('group', { name: 'Kind' });
  await expect(chips.getByRole('button')).toHaveText(['All12', 'Needs doing3', 'Pictures4', 'Videos1', 'Sound1', 'Documents4', 'Links1']);
  await chips.getByRole('button', { name: /^Sound/ }).click();
  await expect(assets.locator('h2')).toHaveText(['In the folder or linked']);
  await expect(assets.locator(TILE_NAMES)).toHaveText(['music-bed.mp3']);
  await expect(assets.locator('.sum')).toHaveText('12 in 5 rows · 2 missing · 1 to find');
  await chips.getByRole('button', { name: /^All/ }).click();
  await assets.getByRole('textbox', { name: 'Find' }).fill('factry'); // row 1: "… running a tiny factory."
  await expect(assets.locator(TILE_NAMES)).toHaveText(['leaf-closeup.jpg', 'leaf-push-in.mp4']);
  await assets.getByRole('button', { name: /^Order/ }).click();
  await expect(assets.locator('.by-row > .jump')).toHaveText(['Row 1']);
  await expect(assets.locator('.by-row .name')).toHaveText(['leaf-closeup.jpg', 'leaf-push-in.mp4']);
  await assets.getByRole('textbox', { name: 'Find' }).fill('');
  await chips.getByRole('button', { name: /^Needs doing/ }).click(); // only the band
  await expect(assets.locator('.band li')).toHaveCount(3);
  await expect(assets.locator('.files')).toHaveCount(0);
  await chips.getByRole('button', { name: /^All/ }).click();
  await assets.getByRole('textbox', { name: 'Find' }).fill('zebra');
  await expect(assets).toContainText('Nothing matches "zebra".');
});

// AS-16c (Kiva 2026-12-13: "rename … for sure"): F2 or the right-click menu renames a file in assets/ and on every
// row that names it, as one Undo; Esc leaves the name as it was.
test('a file is renamed from the Assets tab with F2 or the right-click menu, in assets/ and its rows, and Undo takes it back', async ({ page }) => {
  const assets = await openAssets(page);
  const leaf = assets.locator('.files .cell').filter({ hasText: 'leaf-closeup.jpg' });
  await leaf.locator('.tile').focus();
  await page.keyboard.press('F2');
  const box = assets.getByLabel('New name for leaf-closeup.jpg');
  await expect(box).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
  await leaf.locator('.tile').click({ button: 'right' });
  const menu = page.getByRole('menu', { name: 'Actions' });
  await expect(menu.getByRole('menuitem')).toHaveText(['See it bigSpace', 'Open in a new tab', 'RenameF2', 'Go to row 1']);
  await menu.getByRole('menuitem', { name: /^Rename/ }).click();
  await page.keyboard.type('green leaf'); // the name chosen without its .jpg: typing keeps the extension
  await page.keyboard.press('Enter');
  await expect(assets.locator(TILE_NAMES).first()).toHaveText('green leaf.jpg');
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain('- assets/green leaf.jpg');
  await expect.poll(() => listFiles(page, 'Episode 03/assets')).toContain('green leaf.jpg');
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => listFiles(page, 'Episode 03/assets')).toContain('leaf-closeup.jpg');
  await expect.poll(() => readFile(page, 'Episode 03/script.md')).toContain('- assets/leaf-closeup.jpg');
});

test('by row, a file in two rows is renamed from one of them', async ({ page }) => {
  const twice = example.replace('- assets/park-shot-list.txt', '- assets/park-shot-list.txt\n- assets/leaf-closeup.jpg');
  await setUp(page, '#/Episode%2003', { ...FILES, 'Episode 03/script.md': twice });
  await page.getByRole('button', { name: /^Assets/ }).click();
  const assets = page.getByRole('region', { name: 'Assets' });
  await assets.getByRole('button', { name: /^Order/ }).click();
  const leaves = assets.locator('.files .tile').filter({ hasText: 'leaf-closeup.jpg' });
  await expect(leaves).toHaveCount(2);
  await leaves.last().press('F2');
  await expect(assets.getByLabel('New name for leaf-closeup.jpg')).toHaveCount(1); // one box, where F2 was pressed
  await page.keyboard.type('green leaf');
  await page.keyboard.press('Enter');
  await expect(assets.locator('.files .tile').filter({ hasText: 'green leaf.jpg' })).toHaveCount(2);
  await expect.poll(async () => (await readFile(page, 'Episode 03/script.md')).split('- assets/green leaf.jpg').length).toBe(3);
});

// AS-17 (Kiva's picks, 2026-12-13): a click on a file's picture or name shows it big in the tab, as in Reuse a file
// (a new browser tab before); the arrows go through the files listed, Esc closes it and the name has the focus again.
// A link still opens the link, and a missing file still says it isn't there.
test('a click on a file\'s tile shows it big, with the files before and after, and Esc closes it', async ({ page }) => {
  const assets = await openAssets(page);
  const name = assets.locator('.files .tile').filter({ hasText: 'icons-ingredients.svg' });
  await name.click();
  const big = page.getByRole('dialog', { name: 'icons-ingredients.svg shown big' });
  await expect(big.locator('img')).toBeVisible();
  await expect(big.locator('.cap')).toHaveText('icons-ingredients.svg · Row 2');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('dialog', { name: 'leaf-push-in.mp4 shown big' })).toContainText('MP4'); // a made-up video: its kind
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog', { name: 'music-bed.mp3 shown big' })).toBeVisible();
  const popup = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Open in a new tab' }).click();
  expect((await popup).url()).toMatch(/^blob:/);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog', { name: 'cell-micrograph.tif shown big' })).toBeVisible(); // past the link: a link isn't shown big
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Assets' })).toBeVisible(); // only the big view closed
  await expect(name).toBeFocused();
  await name.press('Enter'); // the tile's own click
  await expect(big).toBeVisible();
  await big.getByRole('button', { name: 'Close' }).click();
  await expect(big).toHaveCount(0);
  await page.evaluate(() => (window.open = (url?: string | URL) => ((document.body.dataset.opened = String(url)), null)));
  await assets.locator('.files .tile').filter({ hasText: 'Chloroplast zoom animation' }).click(); // a link opens the link
  await expect(page.locator('body')).toHaveAttribute('data-opened', /^https:\/\//);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

// AS-37c (Kiva's pick 2026-12-19, "A switch in the tab"): Every script draws every script's files in the tab itself,
// as the script list's Files window does, this script's first; This script goes back to the tab's own browser.
test('Every script shows every script\'s files in the tab, this script\'s first, and This script goes back', async ({ page }) => {
  const trailer = '---\ntitle: Trailer\n---\n';
  await setUp(page, '#/Episode%2003', { ...FILES, 'Trailer/script.md': trailer, 'Trailer/assets/cloud.svg': SVG });
  await page.getByRole('button', { name: /^Assets/ }).click();
  const assets = page.getByRole('region', { name: 'Assets' });
  const scope = assets.getByRole('group', { name: 'Whose files' });
  await expect(scope.getByRole('button', { name: 'This script' })).toHaveAttribute('aria-pressed', 'true');
  await scope.getByRole('button', { name: 'Every script' }).click();
  const every = assets.getByRole('region', { name: 'Files in every script' });
  await expect(every.locator('h3')).toHaveText(['In this script', 'Trailer · Draft']);
  await expect(every.locator('.sum')).toHaveText('10 files in 2 scripts');
  await expect(page.getByRole('dialog')).toHaveCount(0); // in the page, not a window
  await expect(assets.getByRole('region', { name: 'Needs doing' })).toHaveCount(0); // this script's own to-do is under This script
  await every.getByRole('button', { name: /cloud\.svg/ }).click();
  await expect(page.getByRole('dialog', { name: 'cloud.svg shown big' }).locator('img')).toBeVisible();
  await page.keyboard.press('Escape');
  await every.getByRole('group', { name: 'Kind' }).getByRole('button', { name: /^Sound/ }).click();
  await expect(every.locator('.tile .name')).toHaveText(['music-bed.mp3']);
  await scope.getByRole('button', { name: 'This script' }).click();
  await expect(every).toHaveCount(0);
  await expect(assets.locator(TILE_NAMES)).toHaveCount(9);
  await scope.getByRole('button', { name: 'Every script' }).click();
  await every.getByRole('link', { name: 'Trailer' }).click(); // a script's name opens that script
  await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Trailer');
});

// YT-2b (Kiva's yes, 2026-12-19): a published video's thumbnail that no row has (uploaded on Export › Published video)
// gets a tile of its own, marked Thumbnail, which shows it big; a row's picture chosen as the thumbnail doesn't.
test('a thumbnail in no row has its own tile, marked Thumbnail', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { ...FILES, 'Episode 03/assets/video cover.svg': SVG, 'Episode 03/video.md': '---\nthumbnail: assets/video cover.svg\n---\n' });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Assets/ }).click();
  const thumb = page.getByRole('group', { name: 'Thumbnail' });
  await expect(thumb.locator('.tile .name')).toHaveText('video cover.svg');
  await expect(thumb.locator('.tile .uses')).toHaveText('Thumbnail');
  await expect(page.getByRole('region', { name: 'Not used in any row' }).getByText('video cover.svg')).toHaveCount(0);
  await thumb.locator('.tile').first().click();
  await expect(page.getByRole('dialog')).toContainText('Thumbnail');
  await page.keyboard.press('Escape');
  await page.getByRole('region', { name: 'Assets' }).getByRole('textbox', { name: 'Find' }).fill('leaf');
  await expect(thumb).toHaveCount(0);
});

test('a row picture chosen as the thumbnail gets no second tile', async ({ page }) => {
  await setUp(page, '#/Episode%2003', { ...FILES, 'Episode 03/video.md': '---\nthumbnail: assets/leaf-closeup.jpg\n---\n' });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Assets/ }).click();
  await expect(page.locator(TILE_NAMES).first()).toBeVisible();
  await expect(page.getByRole('group', { name: 'Thumbnail' })).toHaveCount(0);
});
