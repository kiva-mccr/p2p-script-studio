import { expect, test, type Page } from './base';
import { listFiles, setUp, writeChange } from './folder';

// AS-3: files in assets/ that no row names, listed at the bottom of Assets and moved out to removed/.
const SCRIPT = '---\ntitle: Leaves\n---\n\n## 1 <!-- id: a1 -->\nDialogue:\nHello.\n\nFiles:\n- assets/used.png\n';
const FILES = { 'Leaves/script.md': SCRIPT, 'Leaves/assets/used.png': 'png', 'Leaves/assets/old.mp4': 'mp4 bytes', 'Leaves/assets/notes.pdf': 'pdf' };

async function openAssets(page: Page) {
  await setUp(page, '#/Leaves', FILES);
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Assets/ }).click();
  return page.getByRole('region', { name: 'Not used in any row' });
}

test('files no row names are listed ticked, and the ticked ones move to removed/ with Undo', async ({ page }) => {
  const prune = await openAssets(page);
  await expect(prune.locator('li .name')).toHaveText(['notes.pdf', 'old.mp4']);
  await expect(prune.locator('li .when')).toHaveText(['never in a row', 'never in a row']);
  await expect(prune.locator('input[type=checkbox]:checked')).toHaveCount(2);
  await prune.getByRole('checkbox').first().uncheck();
  await prune.getByRole('button', { name: /^Move 1 file out/ }).click();
  await expect.poll(() => listFiles(page, 'Leaves/removed')).toEqual(['old.mp4']);
  expect(await listFiles(page, 'Leaves/assets')).toEqual(['notes.pdf', 'used.png']);
  await expect(prune.locator('li .name')).toHaveText(['notes.pdf']);
  const toast = page.locator('[data-undo]');
  await expect(toast).toContainText('1 file moved to removed/.');
  await expect(toast.locator('svg.broom')).toBeVisible();
  await toast.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(() => listFiles(page, 'Leaves/assets')).toEqual(['notes.pdf', 'old.mp4', 'used.png']);
  expect(await listFiles(page, 'Leaves/removed')).toEqual([]);
  await expect(prune.locator('li .name')).toHaveText(['notes.pdf', 'old.mp4']);
});

test('a file moved out comes back on its own when a teammate saves a row that names it', async ({ page }) => {
  const prune = await openAssets(page);
  await prune.getByRole('button', { name: /^Move 2 files out/ }).click();
  await expect.poll(() => listFiles(page, 'Leaves/removed')).toEqual(['notes.pdf', 'old.mp4']);
  await expect(prune).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Removed files' })).toContainText('Every file in assets/ is used by a row. 2 files (1 KB) are in removed/.');
  await writeChange(page, 'Leaves', 'Ana', SCRIPT, SCRIPT.replace('- assets/used.png', '- assets/used.png\n- assets/old.mp4'));
  await expect.poll(() => listFiles(page, 'Leaves/assets'), { timeout: 15000 }).toEqual(['old.mp4', 'used.png']);
  expect(await listFiles(page, 'Leaves/removed')).toEqual(['notes.pdf']);
});

test('the list says which version last named a file', async ({ page }) => {
  const version = { v: 1, id: 'v0', parents: [], who: 'Ana', when: '2026-11-03T10:00:00Z', kind: 'edit', note: '', sha256: '',
    text: SCRIPT.replace('- assets/used.png', '- assets/used.png\n- assets/old.mp4') };
  await setUp(page, '#/Leaves', { ...FILES, 'Leaves/.studio/versions/20261103T100000Z_v0.json': JSON.stringify(version) });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: /^Assets/ }).click();
  const prune = page.getByRole('region', { name: 'Not used in any row' });
  await expect(prune.locator('li').filter({ hasText: 'old.mp4' }).locator('.when')).toHaveText(/^last in a version of (3 Nov|Nov 3)/);
});
