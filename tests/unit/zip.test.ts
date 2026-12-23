import { describe, expect, it, vi } from 'vitest';
import { crc32 as nodeCrc } from 'node:zlib';
import { unzipSync, zipSync } from 'fflate';
import { zip, zipPart } from '../../src/lib/zip';

describe('zip (fflate, AR-15)', () => {
  it('stores each file with its UTF-8 name, size and checksum, and a central directory that finds them', async () => {
    const files = [{ name: 'Léa’s script.xml', data: new TextEncoder().encode('<xmeml/>') }, { name: 'media/a.png', data: new Uint8Array([1, 2, 3, 4]) }];
    const bytes = new Uint8Array(await (await zip(files)).arrayBuffer());
    const v = new DataView(bytes.buffer);
    const end = bytes.length - 22;
    expect(v.getUint32(end, true)).toBe(0x06054b50);
    expect(v.getUint16(end + 10, true)).toBe(2);
    let at = v.getUint32(end + 16, true);
    for (const file of files) {
      expect(v.getUint32(at, true)).toBe(0x02014b50);
      expect(v.getUint16(at + 10, true)).toBe(0); // stored, not compressed
      expect(v.getUint32(at + 16, true)).toBe(nodeCrc(file.data));
      const nameLength = v.getUint16(at + 28, true);
      expect(new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength))).toBe(file.name);
      at += 46 + nameLength + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
    // The accented name is marked UTF-8 (flag bit 11), so Explorer and macOS unpack it right.
    expect(v.getUint16(v.getUint32(end + 16, true) + 8, true) & 0x0800).toBe(0x0800);
    const back = unzipSync(bytes);
    expect(Object.keys(back)).toEqual(files.map((f) => f.name));
    files.forEach((f) => expect([...back[f.name]]).toEqual([...f.data]));
  });
});

// KP-99: a deck's saved picture is read out of the zip in place: its list and that one part, never the whole file.
describe('zipPart', () => {
  it('reads one stored or deflated part, and only the bytes it needs', async () => {
    const big = new Uint8Array(4_000_000).map((_, i) => (i * 7919) % 251);
    const thumb = new TextEncoder().encode('JPEG '.repeat(400));
    const deck = new Blob([zipSync({ 'ppt/media/video.mp4': [big, { level: 0 }], 'docProps/thumbnail.jpeg': [thumb, { level: 6 }] })]);
    const sliced = vi.spyOn(Blob.prototype, 'slice');
    const whole = vi.spyOn(Blob.prototype, 'arrayBuffer');
    expect(new TextDecoder().decode((await zipPart(deck, ['preview.jpg', 'docProps/thumbnail.jpeg']))!)).toBe('JPEG '.repeat(400));
    const read = sliced.mock.results.reduce((n, r) => n + (r.value as Blob).size, 0);
    expect(read).toBeLessThan(80_000);
    expect(whole.mock.contexts).not.toContain(deck);
    expect(await zipPart(deck, ['missing.jpeg'])).toBeNull();
    await expect(zipPart(new Blob(['not a zip']), ['a'])).rejects.toThrow("it isn't a zip");
    sliced.mockRestore();
    whole.mockRestore();
  });
});
