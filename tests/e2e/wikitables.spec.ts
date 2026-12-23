import { expect, test, type Page } from './base';
import type { Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { readFile, setUp } from './folder';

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
