import { expect, test } from './base';
import { bmp, readFile, setUp } from './folder';

// AS-33 (Kiva 2026-12-16, mock-up https://claude.ai/artifact/GqsXUoungJY57un2EccUxG): Replace in a picture's Edit window
// puts a newer version in its place, its turn and crop kept; other rows using the old file are offered, not changed.

const row = (n: number, file: string) => `## ${n} <!-- id: r${n} -->\nDialogue:\nLook.\n\nFiles:\n- ${file}\n`;
const pic = (w: number, h: number) => 'base64:' + bmp(w, h).toString('base64');

async function openEdit(page: import('@playwright/test').Page, n: number, name: string) {
  const tile = page.getByRole('group', { name: `Images and files, row ${n}` });
  // Right-click: a turned picture's tile may be too narrow for ✎ Edit.
  await tile.locator('.shot').first().click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Edit picture' }).click();
  const window = page.getByRole('dialog', { name: new RegExp(`Edit ${name.replace('.', '\\.')}`) });
  await expect(window.locator('.sum')).toBeVisible();
  return window;
}

test('Replace from this computer keeps the turn and crop; the other row is offered, then Undo puts both back', async ({ page }) => {
  const script = `# Clip\n\n${row(1, 'assets/a.bmp (edit: turned right, crop 10% 20% 50% 50%)')}\n${row(2, 'assets/a.bmp')}\n${row(3, 'assets/b.bmp')}`;
  await setUp(page, '#/Clip', { 'Clip/script.md': script, 'Clip/assets/a.bmp': pic(320, 180), 'Clip/assets/b.bmp': pic(200, 200) });

  let window = await openEdit(page, 1, 'a.bmp');
  await window.getByRole('button', { name: 'Replace a.bmp' }).click();
  const menu = page.getByRole('menu', { name: 'Replace' });
  await expect(menu.getByRole('menuitem')).toHaveText(['From this computer…', 'Reuse a file…']);
  const chooser = page.waitForEvent('filechooser');
  await menu.getByRole('menuitem', { name: 'From this computer…' }).click();
  // The newer version, under the same name: it is copied in beside the old one.
  await (await chooser).setFiles([{ name: 'a.bmp', mimeType: 'image/bmp', buffer: bmp(640, 360) }]);

  window = page.getByRole('dialog', { name: /Edit a 2\.bmp/ });
  await expect(window.getByText('Replaced a.bmp with a 2.bmp. Turn and crop kept.')).toBeVisible();
  await expect(window.getByRole('button', { name: 'Rectangle' })).toHaveAttribute('aria-pressed', 'true');
  await expect(window.locator('.sum')).toContainText('Used as: 180 × 320 px'); // half of the bigger picture, turned
  await expect(window.getByText('Row 2 uses the old one too.')).toBeVisible();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 })
    .toContain('- assets/a 2.bmp (edit: turned right, crop 10% 20% 50% 50%)\n\n## 2');
  expect(await readFile(page, 'Clip/script.md')).toContain('Files:\n- assets/a.bmp\n\n## 3');

  await window.getByRole('button', { name: 'Replace it there too' }).click();
  await expect(window.getByText('Replaced a.bmp with a 2.bmp. Turn and crop kept. Also on row 2.')).toBeVisible();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toContain('Files:\n- assets/a 2.bmp\n\n## 3');

  await window.getByRole('button', { name: 'Undo' }).click();
  window = page.getByRole('dialog', { name: /Edit a\.bmp/ });
  await expect(window).toBeVisible();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).not.toContain('a 2.bmp');
  expect(await readFile(page, 'Clip/script.md')).toContain('- assets/a.bmp (edit: turned right, crop 10% 20% 50% 50%)\n\n## 2');
  await window.getByRole('button', { name: 'Done' }).click();
  await expect(window).toBeHidden();
});

test('Replace with Reuse a file takes a picture already in the folder; Done keeps it', async ({ page }) => {
  const script = `# Clip\n\n${row(1, 'assets/a.bmp (edit: crop 0% 0% 50% 50%)')}\n${row(2, 'assets/b.bmp')}`;
  await setUp(page, '#/Clip', { 'Clip/script.md': script, 'Clip/assets/a.bmp': pic(320, 180), 'Clip/assets/b.bmp': pic(200, 200) });

  const window = await openEdit(page, 1, 'a.bmp');
  await window.getByRole('button', { name: 'Replace a.bmp' }).click();
  await page.getByRole('menuitem', { name: 'Reuse a file…' }).click();
  const box = page.getByRole('dialog', { name: /Reuse/ });
  await box.getByRole('button', { name: /b\.bmp/ }).first().click();
  await box.getByRole('button', { name: 'Add to row 1' }).click();
  await expect(box).toBeHidden();

  const after = page.getByRole('dialog', { name: /Edit b\.bmp/ });
  await expect(after.getByText('Replaced a.bmp with b.bmp. Crop kept.')).toBeVisible();
  await expect(after.getByText(/uses? the old one too/)).toHaveCount(0); // no other row has a.bmp
  await after.getByRole('button', { name: 'Done' }).click();
  await expect.poll(() => readFile(page, 'Clip/script.md'), { timeout: 15000 }).toContain('Files:\n- assets/b.bmp (edit: crop 0% 0% 50% 50%)\n\n## 2');
});
