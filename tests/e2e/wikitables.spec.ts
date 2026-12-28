import { expect, test, type Page } from './base';
import type { Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { readFile, setUp, writeFile } from './folder';

// Tables in the wiki's live box are a grid you type into (LM-4, lib/livetables.ts, codemirror-markdown-tables).
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const SCRIPT = 'Episode 03/script.md';
const PAGE = `# Glossary

Words we say on camera.

| Word | Say it |
|---|---|
| chlorophyll | KLOR-uh-fill |
| stomata | **STOH-muh-tuh** |

More text after the table.

Last line.
`;

// A click puts a small editor in the cell a moment later: keys before it are lost.
async function inCell(grid: Locator) {
  await expect(grid.locator('.tbl-cell-editor .cm-content')).toBeFocused();
  await grid.page().evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

async function openPage(page: Page) {
  await setUp(page, '#/Episode%2003', { [SCRIPT]: example, 'wiki/Glossary.md': PAGE });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
  await page.getByRole('button', { name: 'Open the wiki' }).click();
  const wiki = page.getByRole('complementary', { name: 'Wiki' });
  await wiki.getByRole('button', { name: /^Glossary/ }).click();
  return wiki.getByLabel('The page');
}

test('a table in a wiki page is a grid you type into, saved as lined-up Markdown (LM-4)', async ({ page }) => {
  const box = await openPage(page);
  const grid = box.locator('table');
  await expect(grid.getByRole('gridcell', { name: 'KLOR-uh-fill' })).toBeVisible();
  await expect(box.getByText('|---|---|')).toHaveCount(0);
  await expect(box).toContainText('More text after the table.');

  // Typing in a cell changes the page; the file stays plain Markdown, its columns lined up.
  await grid.getByText('KLOR-uh-fill').click();
  await inCell(grid);
  await page.keyboard.press('Control+End');
  await page.keyboard.type('l');
  await expect.poll(() => readFile(page, 'wiki/Glossary.md')).toContain(
    '| Word        | Say it           |\n| ----------- | ---------------- |\n| chlorophyll | KLOR-uh-filll    |\n| stomata     | **STOH-muh-tuh** |\n\nMore text',
  );

  // Tab past the last cell adds a row; Ctrl+Z takes it back.
  for (let i = 0; i < 3; i++) await page.keyboard.press('Tab');
  await page.keyboard.type('glucose');
  await expect.poll(() => readFile(page, 'wiki/Glossary.md')).toContain('| glucose     |                  |');
  await page.keyboard.press('Control+z');
  await expect.poll(() => readFile(page, 'wiki/Glossary.md')).not.toContain('glucose');

  // A column's edge opens its menu: sort, align, add, move, delete.
  await page.keyboard.press('Escape');
  await grid.locator('th').first().hover();
  await grid.locator('.tbl-handle').first().click();
  await page.getByRole('menuitem', { name: 'Sort by column (Z-A)' }).click();
  await expect.poll(() => readFile(page, 'wiki/Glossary.md')).toMatch(/\| stomata .*\n\| chlorophyll /);
});

test('a table is saved only when typed in: someone else\'s save, read on clicking into a cell, stays as written (LM-4)', async ({ page }) => {
  const box = await openPage(page);
  const grid = box.locator('table');
  await expect(grid.getByRole('gridcell', { name: 'KLOR-uh-fill' })).toBeVisible();
  // Someone else saves meanwhile, the table not lined up; clicking straight into a cell reads it first.
  const theirs = PAGE.replace('Words we say on camera.', 'Words we say on camera, by Sam.');
  await writeFile(page, 'wiki/Glossary.md', theirs, { outside: true });
  await grid.getByText('stomata', { exact: true }).click();
  await inCell(grid);
  await expect(box).toContainText('by Sam.');
  // Only the click and their save: the table is lined up on screen, the file left as they wrote it.
  await page.waitForTimeout(2500); // past the page's save wait (1.5 s)
  expect(await readFile(page, 'wiki/Glossary.md')).toBe(theirs);
  // Typing saves, lined up, with their words kept and the table once.
  await page.keyboard.press('Control+End');
  await page.keyboard.type('s');
  await expect.poll(() => readFile(page, 'wiki/Glossary.md')).toContain('| stomatas    |');
  const saved = await readFile(page, 'wiki/Glossary.md');
  expect(saved).toContain('by Sam.');
  expect(saved.match(/chlorophyll/g)).toHaveLength(1);
});

test('a file added under a table goes after the line clicked, though the table was lined up on screen only', async ({ page }) => {
  const box = await openPage(page);
  const grid = box.locator('table');
  await grid.getByText('stomata', { exact: true }).click(); // lined up, nothing typed
  await inCell(grid);
  await page.keyboard.press('Escape');
  await box.getByText('More text after the table.').click();
  const wiki = page.getByRole('complementary', { name: 'Wiki' });
  await wiki.getByRole('button', { name: 'Add to this page' }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Choose a file…' }).click();
  await (await chooser).setFiles({ name: 'leaf.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>') });
  await expect.poll(() => readFile(page, 'wiki/Glossary.md')).toMatch(/More text after the table\.\n\n!\[\[leaf\.svg\]\]\n+Last line\./);

  // With Versions open there is no box to put it in: it goes at the end.
  await wiki.getByRole('button', { name: 'More for this page' }).click();
  await page.getByRole('menuitem', { name: /^Versions/ }).click();
  await expect(box).toHaveCount(0);
  await wiki.getByRole('button', { name: 'Add to this page' }).click();
  const again = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Choose a file…' }).click();
  await (await again).setFiles({ name: 'root.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>') });
  await expect.poll(() => readFile(page, 'wiki/Glossary.md')).toMatch(/Last line\.\n+!\[\[root\.svg\]\]\n$/);
});
