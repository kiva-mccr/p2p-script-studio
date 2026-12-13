import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addAsset, assetFile } from '../../src/lib/folder';
import { memFolder } from '../../src/lib/memfolder';
import { converted, usable } from '../../src/lib/usable';

// FT-1: a file on its way into the folder is itself whenever the browser shows it. (The conversion of a HEIC needs a
// browser: tests/e2e/usable.spec.ts.)
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

describe('a file as every browser shows it', () => {
  it('a picture, a text and an empty file are themselves: the same object, nothing re-saved', async () => {
    for (const file of [new File([PNG], 'dot.png'), new File(['hello'], 'notes.heic'), new File([], 'empty.jpg'), new File([PNG], 'named wrongly.heic')]) {
      expect(await usable(file), file.name).toBe(file);
      expect(converted(file, file)).toBe('');
    }
  });
  it('a HEIC that can’t be converted here goes in as it is, never an error', async () => {
    const heic = new File([readFileSync('tests/e2e/fixtures/made-up.heic')], 'IMG_0042.HEIC');
    expect(await usable(heic)).toBe(heic); // no canvas outside a browser
  });
  it('the words for a converted file name both', () => {
    expect(converted(new File([], 'IMG_0042.HEIC'), new File([], 'IMG_0042.jpg'))).toBe("IMG_0042.HEIC is a HEIC photo, which browsers can't show, so it was saved as a JPEG (IMG_0042.jpg).");
  });
  it('a file copied into a script keeps its name and every byte', async () => {
    const dir = await memFolder('usable-asset');
    const path = await addAsset(dir, new File([PNG], 'dot.png', { type: 'image/png' }));
    expect(path).toBe('assets/dot.png');
    expect(Buffer.from(await (await assetFile(dir, path))!.arrayBuffer()).equals(PNG)).toBe(true);
  });
});
