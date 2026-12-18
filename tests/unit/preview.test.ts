import { describe, expect, it } from 'vitest';
import { takeLines, unzipEntry, wordText } from '../../src/lib/preview';
import { docx, makeZip } from '../zip';

describe('previews (AP-19)', () => {
  it('keeps the first three lines with words on them', () => {
    expect(takeLines('﻿One\r\n\r\nTwo  \n   \nThree\nFour')).toEqual({ lines: ['One', 'Two', 'Three'], more: true });
    expect(takeLines('Only\n')).toEqual({ lines: ['Only'], more: false });
  });

  it('reads a file out of a zip, packed or stored', async () => {
    for (const deflate of [true, false]) {
      const zip = new Uint8Array(makeZip({ 'a.txt': 'first', 'b/c.txt': 'second file' }, deflate));
      expect(new TextDecoder().decode(await unzipEntry(zip, 'b/c.txt'))).toBe('second file');
      await expect(unzipEntry(zip, 'missing.txt')).rejects.toThrow();
    }
    await expect(unzipEntry(new Uint8Array(100), 'a.txt')).rejects.toThrow();
  });

  it("reads a Word file's paragraphs and entities", async () => {
    const text = await wordText(new Uint8Array(docx(['Notes from Dr. Patel', 'Say &quot;carbon dioxide&quot; &amp; not CO2'])));
    expect(takeLines(text).lines).toEqual(['Notes from Dr. Patel', 'Say "carbon dioxide" & not CO2']);
  });
});
