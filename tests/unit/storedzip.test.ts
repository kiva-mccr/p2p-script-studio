import { createHash } from 'node:crypto';
import { crc32 as nodeCrc } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { crc32, zip } from '../../scripts/storedzip';

// The speech models' zip (SE-5, AR-15): its SHA-256 is published against a release made once, so the writer must
// make the very same bytes it always has. The hash below was taken from the hand-made lib/zip.ts before fflate.
describe("the speech models' zip writer", () => {
  it('makes the same bytes as before, to the byte', async () => {
    const files = [
      { name: 'org/model/config.json', data: new TextEncoder().encode('{"a":1}') },
      { name: 'org/model/onnx/x.onnx', data: new Uint8Array(300).fill(7) },
    ];
    const bytes = new Uint8Array(await zip(files, new Date(2026, 0, 1)).arrayBuffer());
    expect(createHash('sha256').update(bytes).digest('hex')).toBe('bb465d26f6d41fd48fe78c1f013cd4d1a4599e51a6ef99553f5e10987cbcb5fb');
  });

  it('checksums like zlib', () => {
    const data = new TextEncoder().encode('The quick brown fox');
    expect(crc32(data)).toBe(nodeCrc(data));
  });
});
