import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addAsset, assetFile } from '../../src/lib/folder';
import { memFolder } from '../../src/lib/memfolder';
import { usable } from '../../src/lib/usable';

// FT-2: a file on its way into the folder is itself whenever the browser shows it. (The conversion of a HEIC needs a
// browser: tests/e2e/usable.spec.ts.)
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

describe('a file as every browser shows it', () => {
  it('a picture, a text and an empty file are themselves: the same object, nothing re-saved, nothing said', async () => {
    for (const file of [new File([PNG], 'dot.png'), new File(['hello'], 'notes.heic'), new File([], 'empty.jpg'), new File([PNG], 'named wrongly.heic')]) {
      expect(await usable(file), file.name).toEqual({ file, said: '' });
      expect((await usable(file)).file).toBe(file);
    }
  });
  it('a HEIC that can’t be converted goes in as it is, and the person is told', async () => {
    const heic = new File([readFileSync('tests/e2e/fixtures/made-up.heic')], 'IMG_0042.HEIC');
    const { file, said } = await usable(heic); // no canvas outside a browser
    expect(file).toBe(heic);
    expect(said).toContain("IMG_0042.HEIC is a HEIC photo, which browsers can't show, and it couldn't be converted just now");
  });
  it('a file copied into a script keeps its name and every byte, a HEIC too: copies of the folder’s own files stay as they are', async () => {
    const dir = await memFolder('usable-asset');
    for (const [name, bytes] of [['dot.png', PNG], ['IMG_0042.heic', readFileSync('tests/e2e/fixtures/made-up.heic')]] as const) {
      const path = await addAsset(dir, new File([bytes], name));
      expect(path).toBe(`assets/${name}`);
      expect(Buffer.from(await (await assetFile(dir, path))!.arrayBuffer()).equals(bytes)).toBe(true);
    }
  });
  // rules/folder.md: every place a person's own file enters the folder asks `usable`.
  it('each place a person’s file comes in calls usable', () => {
    for (const place of ['src/screens/FilesCell.svelte', 'src/screens/ThumbnailPick.svelte', 'src/screens/TimelinePanel.svelte', 'src/screens/WikiPage.svelte', 'src/lib/comments.ts', 'src/lib/sources.svelte.ts'])
      expect(readFileSync(place, 'utf8'), place).toMatch(/await usable\(/);
    expect(readFileSync('src/lib/portrait.ts', 'utf8')).toMatch(/await shown\(/);
    for (const copier of ['src/lib/folder.ts', 'src/lib/wiki.ts']) expect(readFileSync(copier, 'utf8'), copier).not.toMatch(/usable/);
  });
});
