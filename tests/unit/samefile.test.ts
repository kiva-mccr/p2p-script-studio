import { describe, expect, it } from 'vitest';
import { jpegPicture, pngPicture } from '../../src/lib/samefile';
import { withLine } from '../../src/lib/script';

const seg = (marker: number, data: number[]) => [0xff, marker, (data.length + 2) >> 8, (data.length + 2) & 255, ...data];
const jpeg = (exif: number[]) => new Uint8Array([0xff, 0xd8, ...seg(0xe0, [1, 2]), ...seg(0xe1, exif), ...seg(0xfe, [9]), ...seg(0xdb, [3, 4]), 0xff, 0xda, 7, 7, 0xff, 0xd9]);

describe('jpegPicture', () => {
  it('drops EXIF, XMP and comments, and keeps the picture', () => {
    const a = jpegPicture(jpeg([1, 1, 1]))!;
    expect(a).toEqual(jpegPicture(jpeg([2, 2, 2, 2, 2])));
    expect(Array.from(a)).toEqual([0xff, 0xd8, ...seg(0xe0, [1, 2]), ...seg(0xdb, [3, 4]), 0xff, 0xda, 7, 7, 0xff, 0xd9]);
  });
  it('is null for something that is not a JPEG', () => expect(jpegPicture(new Uint8Array([1, 2, 3]))).toBeNull());
});

describe('pngPicture', () => {
  const chunk = (type: string, data: number[]) => [0, 0, 0, data.length, ...Array.from(type, (c) => c.charCodeAt(0)), ...data, 0, 0, 0, 0];
  const png = (text: number[]) => new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...chunk('IHDR', [1]), ...chunk('tEXt', text), ...chunk('IDAT', [5]), ...chunk('IEND', [])]);
  it('drops text chunks and keeps the picture', () => {
    expect(pngPicture(png([1]))).toEqual(pngPicture(png([2, 3, 4])));
    expect(pngPicture(png([1]))!.length).toBe(8 + 13 + 13 + 12);
  });
});

describe('withLine', () => {
  it('adds a file the row does not have, and leaves the row alone when it has it, marks and all', () => {
    expect(withLine(['assets/a.png'], 'assets/b.png')).toEqual(['assets/a.png', 'assets/b.png']);
    const files = ['assets/a.png [@okafor] (timeline)'];
    expect(withLine(files, 'assets/a.png')).toBe(files);
  });
});
