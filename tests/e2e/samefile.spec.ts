import { crc32, deflateSync } from 'node:zlib';
import { expect, test, type Page } from './base';
import { listFiles, readFile, setUp } from './folder';

// AS-4: a file already in assets/ is never copied again; the row gets the file that's there.
const SCRIPT = '---\ntitle: Leaves\n---\n\n## 1 <!-- id: a1 -->\nDialogue:\nOne.\n\nFiles:\n- assets/notes.txt\n\n## 2 <!-- id: a2 -->\nDialogue:\nTwo.\n';

// A 1 × 1 PNG with a text chunk, so two of them can differ only in their metadata.
function png(comment: string): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(1, 0);
  head.writeUInt32BE(1, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head),
    chunk('tEXt', Buffer.from(`Comment\0${comment}`)), chunk('IDAT', deflateSync(Buffer.from([0, 40, 160, 60]))), chunk('IEND', Buffer.alloc(0))]);
}

async function choose(page: Page, row: number, file: { name: string; mimeType: string; buffer: Buffer }) {
  await page.getByLabel(`Dialogue, row ${row}`).hover();
  await page.getByRole('button', { name: /^Add to row \d+'s files$/ }).nth(row - 1).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Choose a file…' }).click();
  await (await chooser).setFiles([file]);
}

test.beforeEach(async ({ page }) => {
  await setUp(page, '#/Leaves', { 'Leaves/script.md': SCRIPT, 'Leaves/assets/notes.txt': 'the same words' });
  await expect(page.getByLabel('Dialogue, row 1')).toBeVisible();
});

test('the same bytes under another name use the file already there, and a row that has it gets nothing new', async ({ page }) => {
  await choose(page, 2, { name: 'notes copy.txt', mimeType: 'text/plain', buffer: Buffer.from('the same words') });
  await expect.poll(() => readFile(page, 'Leaves/script.md'), { timeout: 10000 }).toMatch(/Two\.\n\nOn screen:\n\nFiles:\n- assets\/notes\.txt\n$/);
  await choose(page, 1, { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('the same words') });
  await choose(page, 1, { name: 'other.txt', mimeType: 'text/plain', buffer: Buffer.from('other words') });
  await expect.poll(() => readFile(page, 'Leaves/script.md'), { timeout: 10000 }).toContain('One.\n\nOn screen:\n\nFiles:\n- assets/notes.txt\n- assets/other.txt\n\n');
  expect(await listFiles(page, 'Leaves/assets')).toEqual(['notes.txt', 'other.txt']);
});

test('the same picture with other metadata is not added again', async ({ page }) => {
  await choose(page, 1, { name: 'leaf.png', mimeType: 'image/png', buffer: png('from the camera') });
  await expect.poll(() => listFiles(page, 'Leaves/assets')).toEqual(['leaf.png', 'notes.txt']);
  await choose(page, 2, { name: 'leaf edited.png', mimeType: 'image/png', buffer: png('tagged in Lightroom, 2026') });
  await expect.poll(() => readFile(page, 'Leaves/script.md'), { timeout: 10000 }).toMatch(/Two\.\n\nOn screen:\n\nFiles:\n- assets\/leaf\.png\n$/);
  expect(await listFiles(page, 'Leaves/assets')).toEqual(['leaf.png', 'notes.txt']);
});
