import { describe, expect, it } from 'vitest';
import { bytesText, factsOf } from '../../src/lib/fileinfo';

// AS-16c: the List view's facts, read from a file's start only.
describe('fileinfo', () => {
  it('says a size in bytes, KB, MB and GB', () => {
    expect(bytesText(1)).toBe('1 byte');
    expect(bytesText(999)).toBe('999 bytes');
    expect(bytesText(2400)).toBe('2.4 KB');
    expect(bytesText(830_000)).toBe('830 KB');
    expect(bytesText(12_300_000)).toBe('12 MB');
    expect(bytesText(1_600_000_000)).toBe('1.6 GB');
  });

  it('reads a picture\'s pixels from its header, and a file it can\'t read gives only its size', async () => {
    const svg = new File(['<svg xmlns="http://www.w3.org/2000/svg" width="40" height="20"></svg>'], 'leaf.svg');
    expect(await factsOf(svg)).toEqual({ bytes: svg.size, width: 40, height: 20 });
    const bad = new File(['not a picture'], 'broken.jpg');
    expect(await factsOf(bad)).toEqual({ bytes: 13 });
    const doc = new File(['words'], 'notes.docx');
    expect(await factsOf(doc)).toEqual({ bytes: 5 });
  });

  it('says a photo turned by its EXIF as it shows', async () => {
    // A JPEG 30 wide, 10 high, with orientation 6 (turned a quarter): shown 10 wide, 30 high.
    const exif = [0x45, 0x78, 0x69, 0x66, 0, 0, 0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0];
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0, exif.length + 2, ...exif,
      0xff, 0xc0, 0, 11, 8, 0, 10, 0, 30, 1, 1, 0x11, 0, 0xff, 0xd9]);
    expect(await factsOf(new File([jpeg], 'turned.jpg'))).toEqual({ bytes: jpeg.length, width: 10, height: 30 });
  });
});
