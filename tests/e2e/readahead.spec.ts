import { readFileSync } from 'node:fs';
import { expect, test } from './base';
import { readsDone, setUp } from './folder';

// Resting the pointer on a script in the list reads it ahead (TS-3, lib/readahead.md); passing over it reads nothing.
const example = readFileSync('docs/example/Episode 03 - How Photosynthesis Works/script.md', 'utf8');
const version = JSON.stringify({ v: 1, id: 'aa11bb22', parents: [], who: 'Ana', when: '2026-11-09T14:41:00Z', kind: 'edit', note: '', text: example });
type Win = { looked: string[] };

test('a script the pointer rests on is read ahead, one passed over is not', async ({ page }) => {
  // Every folder looked up by name, as the drive would be asked.
  await page.addInitScript(() => {
    const w = window as unknown as Win;
    w.looked = [];
    const look = FileSystemDirectoryHandle.prototype.getDirectoryHandle;
    FileSystemDirectoryHandle.prototype.getDirectoryHandle = function (name: string, options?: FileSystemGetDirectoryOptions) {
      w.looked.push(name);
      return look.call(this, name, options);
    };
  });
  await setUp(page, '', { 'Episode 03/script.md': example, 'Episode 03/.studio/versions/20261109T144100Z_aa11bb22.json': version, 'Trailer/script.md': '---\ntitle: Trailer\n---\n' });
  const row = page.getByRole('link', { name: /How Photosynthesis Works/ });
  await expect(row).toBeVisible();
  await readsDone(page); // the list's own reads done
  const read = () => page.evaluate(() => (window as unknown as Win).looked.filter((n) => n === 'comments' || n === 'editing').length);
  const before = await read();
  // Passing over: under the rest, nothing is read.
  await row.hover();
  await page.mouse.move(5, 5);
  await page.waitForTimeout(400); // a window: under the rest, nothing is read
  expect(await read()).toBe(before);
  // Resting: its folders (and History, when not read yet) are read ahead.
  await row.hover();
  await expect.poll(read).toBeGreaterThan(before);
  // And it opens as usual.
  await row.click();
  await expect(page.getByLabel('Dialogue, row 1', { exact: true })).toBeVisible();
});
