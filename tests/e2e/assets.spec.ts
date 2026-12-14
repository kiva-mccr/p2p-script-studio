import { expect, test, type Page } from './base';
import { readFileSync } from 'node:fs';
import { listFiles, readFile, setUp, writeFile } from './folder';

const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"><rect width="40" height="20" fill="#4a4"/></svg>';
// All but two of the example's files are in the folder: storyboard-p4.pdf and glucose-model.png are missing.
const OTHERS = ['leaf-push-in.mp4', 'music-bed.mp3', 'cell-micrograph.tif', 'glucose-notes.docx', 'park-shot-list.txt', 'lesson-slides.pptx'];
const FILES = { 'Episode 03/script.md': example, 'Episode 03/assets/leaf-closeup.jpg': 'jpg', 'Episode 03/assets/icons-ingredients.svg': SVG,
  ...Object.fromEntries(OTHERS.map((f) => [`Episode 03/assets/${f}`, 'x'])) };

async function openAssets(page: Page) {
  await setUp(page, '#/Episode%2003', FILES);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Assets/ }).click();
  return page.getByRole('region', { name: 'Assets' });
}

test('the Assets tab counts what is missing and lists it first, then what to find, then the rest', async ({ page }) => {
  await setUp(page, '#/Episode%2003', FILES);
  await expect(page.getByRole('button', { name: /^Assets/ })).toContainText('2');
  await expect(page.getByLabel('2 missing')).toBeVisible();
  await page.getByRole('button', { name: /^Assets/ }).click();
  const assets = page.getByRole('region', { name: 'Assets' });
  await expect(assets.locator('.sum')).toHaveText('12 in 5 rows · 2 missing · 1 to find');
  await expect(assets.locator('h2')).toHaveText(['Missing from the folder', 'Still to find or film', 'In the folder or linked']);
  await expect(assets.locator('li.lost .open')).toHaveText(['storyboard-p4.pdf', 'glucose-model.png']);
  await expect(assets.locator('li.find')).toContainText('Park b-roll of a deep breath (to film)');
  await expect(assets.locator('li.here .open')).toHaveText(['leaf-closeup.jpg', 'leaf-push-in.mp4', 'icons-ingredients.svg', 'music-bed.mp3',
    'Chloroplast zoom animation', 'cell-micrograph.tif', 'glucose-notes.docx', 'park-shot-list.txt', 'lesson-slides.pptx']);
  await expect(assets.locator('li.here img:visible')).toHaveCount(1); // the svg; the fake files aren't pictures, so no thumbnail is drawn
});

test('each file in the folder or linked shows the words of its row, between its name and its row number', async ({ page }) => {
  const assets = await openAssets(page);
  const leaf = assets.locator('li.here').filter({ hasText: 'leaf-closeup.jpg' });
  await expect(leaf.locator('.excerpt')).toHaveText('Every leaf you have ever seen is running a tiny factory.');
  const [name, words, rows] = await Promise.all(['.name', '.excerpt', '.rows'].map((s) => leaf.locator(s).boundingBox()));
  expect(name!.x + name!.width).toBeLessThanOrEqual(words!.x);
  expect(words!.x + words!.width).toBeLessThanOrEqual(rows!.x);
  await expect(assets.locator('li.lost .excerpt, li.find .excerpt')).toHaveCount(0);
});

test('a file put in the folder stops being missing', async ({ page }) => {
  const assets = await openAssets(page);
  await expect(assets.locator('li.lost')).toHaveCount(2);
  await writeFile(page, 'Episode 03/assets/glucose-model.png', 'png');
  await expect(assets.locator('li.lost')).toHaveCount(1, { timeout: 10000 }); // the 5 s check
  await expect(page.getByLabel('1 missing')).toBeVisible();
});

test('Order by row lists each row under its section, and is remembered', async ({ page }) => {
  const assets = await openAssets(page);
  await assets.getByRole('button', { name: 'Order: by what needs doing' }).click();
  await expect(assets.locator('h2')).toHaveText(['Intro', 'Inside the leaf', 'Wrap-up']);
  await expect(assets.locator('.by-row').nth(3)).toContainText('glucose-model.png · missing');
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
  await expect(shot.locator('.person')).toHaveText(['Jo×', 'Lee×']);
  await expect.poll(() => readFile(page, 'Episode 03/script.md'), { timeout: 10000 }).toContain('- Park b-roll of a deep breath (to film: Jo, Lee)\n');

  await shot.getByRole('button', { name: 'Take Jo off Park b-roll of a deep breath (to film)' }).click();
  await expect(shot.locator('.person')).toHaveText(['Lee×']);
  await expect.poll(() => readFile(page, 'Episode 03/script.md'), { timeout: 10000 }).toContain('- Park b-roll of a deep breath (to film: Lee)\n');
  await page.getByRole('button', { name: 'Order: by what needs doing' }).click();
  await expect(page.locator('.by-row li.find')).toHaveText('To find: Park b-roll of a deep breath (to film) · Lee');
});

// AS-16a (Kiva's picks, 2026-12-13): the kind chips and Find narrow the list; the counts at the top stay whole.
test('the kind chips and Find narrow the Assets list, by name or by the words of the rows using a file', async ({ page }) => {
  const assets = await openAssets(page);
  const chips = assets.getByRole('group', { name: 'Kind' });
  await expect(chips.getByRole('button')).toHaveText(['All12', 'Pictures4', 'Videos1', 'Sound1', 'Documents4', 'Links1']);
  await chips.getByRole('button', { name: /^Sound/ }).click();
  await expect(assets.locator('h2')).toHaveText(['In the folder or linked']);
  await expect(assets.locator('li .open')).toHaveText(['music-bed.mp3']);
  await expect(assets.locator('.sum')).toHaveText('12 in 5 rows · 2 missing · 1 to find');
  await chips.getByRole('button', { name: /^All/ }).click();
  await assets.getByRole('textbox', { name: 'Find' }).fill('factry'); // row 1: "… running a tiny factory."
  await expect(assets.locator('li .open')).toHaveText(['leaf-closeup.jpg', 'leaf-push-in.mp4']);
  await assets.getByRole('button', { name: /^Order/ }).click();
  await expect(assets.locator('.by-row .jump')).toHaveText(['Row 1']);
  await expect(assets.locator('.by-row li')).toHaveText(['leaf-closeup.jpg', 'leaf-push-in.mp4']);
  await assets.getByRole('textbox', { name: 'Find' }).fill('zebra');
  await expect(assets).toContainText('Nothing matches "zebra".');
});

// AS-16c (Kiva 2026-12-13: "rename … for sure"): F2 or the right-click menu renames a file in assets/ and on every
// row that names it, as one Undo; Esc leaves the name as it was.
test('a file is renamed from the Assets tab with F2 or the right-click menu, in assets/ and its rows, and Undo takes it back', async ({ page }) => {
  const assets = await openAssets(page);
  const leaf = assets.locator('li.here').filter({ hasText: 'leaf-closeup.jpg' });
  await leaf.getByRole('button', { name: 'leaf-closeup.jpg' }).focus();
  await page.keyboard.press('F2');
  const box = assets.getByLabel('New name for leaf-closeup.jpg');
  await expect(box).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(box).toHaveCount(0);
  await leaf.click({ button: 'right' });
  const menu = page.getByRole('menu', { name: 'Actions' });
  await expect(menu.getByRole('menuitem')).toHaveText(['See it big', 'Open in a new tab', 'RenameF2', 'Go to row 1']);
  await menu.getByRole('menuitem', { name: /^Rename/ }).click();
  await page.keyboard.type('green leaf'); // the name chosen without its .jpg: typing keeps the extension
  await page.keyboard.press('Enter');
  await expect(assets.locator('li.here .open').first()).toHaveText('green leaf.jpg');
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
  await expect(assets.getByRole('button', { name: 'leaf-closeup.jpg' })).toHaveCount(2);
  await assets.getByRole('button', { name: 'leaf-closeup.jpg' }).last().press('F2');
  await expect(assets.getByLabel('New name for leaf-closeup.jpg')).toHaveCount(1); // one box, where F2 was pressed
  await page.keyboard.type('green leaf');
  await page.keyboard.press('Enter');
  await expect(assets.getByRole('button', { name: 'green leaf.jpg' })).toHaveCount(2);
  await expect.poll(async () => (await readFile(page, 'Episode 03/script.md')).split('- assets/green leaf.jpg').length).toBe(3);
});

// AS-17 (Kiva's picks, 2026-12-13): a click on a file's picture or name shows it big in the tab, as in Reuse a file
// (a new browser tab before); the arrows go through the files listed, Esc closes it and the name has the focus again.
// A link still opens the link, and a missing file still says it isn't there.
test('a click on a file\'s name or picture shows it big, with the files before and after, and Esc closes it', async ({ page }) => {
  const assets = await openAssets(page);
  const name = assets.getByRole('button', { name: 'icons-ingredients.svg' });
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
  await assets.locator('li.here button.thumb').click(); // the svg's picture
  await expect(big).toBeVisible();
  await big.getByRole('button', { name: 'Close' }).click();
  await expect(big).toHaveCount(0);
  await assets.getByRole('button', { name: 'glucose-model.png', exact: true }).click(); // missing
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('body')).toContainText("assets/glucose-model.png isn't in the script's folder");
});
