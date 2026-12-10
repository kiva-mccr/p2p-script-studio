import { expect, test, type Page } from './base';
import { bmp, listFiles, readFile, setUp } from './folder';

// AS-10: the files with a camera's name, named one by one; a rename changes the file and every row, as one Undo.
const SCRIPT = '---\ntitle: Sea\n---\n\n## 1 <!-- id: a1 -->\nDialogue:\nSunlight on the sea.\n\nFiles:\n- assets/IMG_1.bmp\n- assets/title.png\n\n'
  + '## 2 <!-- id: a2 -->\nDialogue:\nWaves again.\n\nFiles:\n- assets/IMG_1.bmp\n- assets/PXL_2.png\n\nTimeline: without assets/IMG_1.bmp\n';
const photo = 'base64:' + bmp(60, 40).toString('base64');
const FILES = { 'Sea/script.md': SCRIPT, 'Sea/assets/IMG_1.bmp': photo, 'Sea/assets/PXL_2.png': 'png', 'Sea/assets/title.png': 'png' };

async function openAssets(page: Page) {
  await setUp(page, '#/Sea', FILES);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Assets/ }).click();
}

const saved = (page: Page) => readFile(page, 'Sea/script.md');

test('the files with camera names are named one by one, in assets/ and every row, and Undo takes a rename back', async ({ page }) => {
  await openAssets(page);
  await page.getByRole('button', { name: 'Name files one by one · 2' }).click();
  const win = page.getByRole('dialog', { name: 'Name the files' });
  await expect(win).toContainText('1 of 2');
  await expect(win).toContainText('Now IMG_1.bmp · Row 1: Sunlight on the sea.');
  await expect(win.locator('.picture img')).toBeVisible();
  const box = win.getByLabel('New name');
  await expect(box).toBeFocused();
  await expect(win.getByRole('button', { name: 'Rename and next ›' })).toBeDisabled();
  await box.fill('sunlit waves');
  await box.press('Enter');
  await expect(win).toContainText('2 of 2');
  await expect.poll(() => listFiles(page, 'Sea/assets')).toEqual(['PXL_2.png', 'sunlit waves.bmp', 'title.png']);
  await expect.poll(() => saved(page)).toContain('- assets/sunlit waves.bmp\n- assets/PXL_2.png\n\nTimeline: without assets/sunlit waves.bmp');
  expect((await saved(page)).match(/assets\/sunlit waves\.bmp/g)).toHaveLength(3);
  // Back shows the file renamed; Skip moves on without renaming.
  await win.getByRole('button', { name: '‹ Back' }).click();
  await expect(win).toContainText('Now sunlit waves.bmp');
  await win.getByRole('button', { name: 'Skip' }).click();
  await win.getByLabel('New name').fill('sea');
  await win.getByRole('button', { name: 'Rename and next ›' }).click();
  await expect(win).toHaveCount(0);
  await expect.poll(() => listFiles(page, 'Sea/assets')).toEqual(['sea.png', 'sunlit waves.bmp', 'title.png']);
  await expect(page.getByRole('button', { name: /^Name files one by one/ })).toHaveCount(0);
  const toast = page.locator('[data-undo]');
  await expect(toast).toContainText('sea.png is the new name, in assets/ and its rows.');
  await toast.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => listFiles(page, 'Sea/assets')).toEqual(['PXL_2.png', 'sunlit waves.bmp', 'title.png']);
  await expect.poll(() => saved(page)).toContain('- assets/PXL_2.png');
  await expect(page.getByRole('button', { name: 'Name files one by one · 1' })).toBeVisible();
});

test('Ctrl+Z in Write takes back a rename, file and rows together, and Ctrl+Y does it again', async ({ page }) => {
  await openAssets(page);
  await page.getByRole('button', { name: 'Name files one by one · 2' }).click();
  const win = page.getByRole('dialog', { name: 'Name the files' });
  await win.getByLabel('New name').fill('waves');
  await win.getByLabel('New name').press('Enter');
  await expect.poll(() => listFiles(page, 'Sea/assets')).toContain('waves.bmp');
  await page.keyboard.press('Escape');
  await expect(win).toHaveCount(0);
  await page.getByRole('button', { name: /^Write/ }).click();
  await page.getByLabel('Dialogue, row 1').click();
  await page.keyboard.press('Control+z');
  await expect.poll(() => listFiles(page, 'Sea/assets')).toEqual(['IMG_1.bmp', 'PXL_2.png', 'title.png']);
  await expect.poll(() => saved(page)).toBe(SCRIPT);
  await page.keyboard.press('Control+y');
  await expect.poll(() => listFiles(page, 'Sea/assets')).toEqual(['PXL_2.png', 'title.png', 'waves.bmp']);
  await expect.poll(() => saved(page)).toContain('Timeline: without assets/waves.bmp');
});
