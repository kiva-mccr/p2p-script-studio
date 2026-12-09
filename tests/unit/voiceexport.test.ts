import { describe, expect, it } from 'vitest';
import example from '../../docs/example/Episode 03 - How Photosynthesis Works/script.md?raw';
import { mp3Steps, encodeMp3 } from '../../src/lib/mp3';
import { parseScript, rows } from '../../src/lib/script';
import { lineUp, readClips } from '../../src/lib/voiceexport';
import { wav, wavFile } from '../../src/lib/wav';

describe('readClips', () => {
  // A folder whose voice/ holds a take (its bytes: the row's number) for each of `ids`.
  const folder = (ids: string[]) => {
    const voice = {
      name: 'voice', kind: 'directory',
      async getFileHandle(name: string) {
        const id = name.match(/^row-(\w+)\.webm$/)?.[1];
        if (!id || !ids.includes(id)) throw new DOMException('none', 'NotFoundError');
        return { getFile: async () => new File([new Uint8Array([ids.indexOf(id)])], name) };
      },
    };
    return { name: 'script', kind: 'directory', getDirectoryHandle: async () => voice } as unknown as FileSystemDirectoryHandle;
  };
  const script = parseScript(example);
  const ids = rows(script).map((r) => r.id);

  it('decodes four takes at a time and keeps them in row order, leaving rows with no take out', async () => {
    let now = 0, most = 0;
    // The first takes are the slowest to decode, so they finish last.
    const decode = async (data: ArrayBuffer) => {
      most = Math.max(most, ++now);
      const k = new Uint8Array(data)[0];
      await new Promise((r) => setTimeout(r, 40 - k * 8));
      now--;
      return new Float32Array(k + 1);
    };
    const kept: number[] = [];
    const with4 = [ids[0], ids[1], ids[3], ids[4]];
    const got = await readClips(folder(with4), script, 48000, (t) => (kept.push(t.row), [t.row, t.samples.length]), decode);
    expect(got).toEqual([[1, 1], [2, 2], [4, 3], [5, 4]]);
    expect(kept).not.toEqual([1, 2, 4, 5]); // handed over as decoded, not in order
    expect(most).toBe(4);
  });
});

describe('mp3Steps', () => {
  it('makes the same .mp3 as encodeMp3, a few frames a step', async () => {
    const tone = Float32Array.from({ length: 48000 }, (_, i) => Math.sin(i / 9) / 2);
    const steps = mp3Steps([tone, tone], 48000, 0.5);
    let n = 0, step;
    while (!(step = steps.next()).done) n++;
    expect(n).toBeGreaterThan(1);
    expect(new Uint8Array(await step.value.arrayBuffer())).toEqual(new Uint8Array(await encodeMp3([tone, tone], 48000, 0.5).arrayBuffer()));
  });
});

describe('wavFile', () => {
  const clips = [new Float32Array([0.1, 0.2]), new Float32Array([0.3])];
  const samples = async (gap: number) => {
    const view = new DataView(await wavFile(clips, 4, gap).arrayBuffer());
    return Array.from({ length: (view.byteLength - 44) / 2 }, (_, i) => +(view.getInt16(44 + i * 2, true) / 0x7fff).toFixed(1));
  };
  it('puts the clips one after another', async () => {
    expect(await samples(0)).toEqual([0.1, 0.2, 0.3]);
  });
  it('leaves a silence between clips, not after the last', async () => {
    expect(await samples(0.5)).toEqual([0.1, 0.2, 0, 0, 0.3]);
  });
  it('is the same WAV as the takes joined in one array, made in slices', async () => {
    const long = [Float32Array.from({ length: 3_000_000 }, (_, i) => Math.sin(i / 7)), new Float32Array(10).fill(0.5)];
    const all = new Float32Array(3_000_010);
    all.set(long[0]);
    all.set(long[1], 3_000_000);
    expect(new Uint8Array(await wavFile(long, 48000, 0).arrayBuffer())).toEqual(wav(all, 48000));
  });
});

describe('lineUp', () => {
  const clips = [{ row: 2, length: 1, peaks: [1] }];
  it('leaves rows with no take out, unless asked for silence', () => {
    expect(lineUp(clips, [1, 9, 0.5, 0], 2, false)).toBe(clips);
    const lined = lineUp(clips, [1, 9, 0.5, 0], 2, true);
    expect(lined.map((c) => [c.row, c.length, !!c.silent])).toEqual([[1, 2, true], [2, 1, false], [3, 1, true]]);
  });
});

describe('wav', () => {
  it('is a mono 16-bit WAV at the rate, clipped to full scale', () => {
    const bytes = wav(new Float32Array([0, 1, -1, 2]), 48000);
    const view = new DataView(bytes.buffer);
    expect(String.fromCharCode(...bytes.subarray(0, 4), ...bytes.subarray(8, 12))).toBe('RIFFWAVE');
    expect([view.getUint16(22, true), view.getUint32(24, true), view.getUint16(34, true), view.getUint32(40, true)]).toEqual([1, 48000, 16, 8]);
    expect([0, 1, 2, 3].map((i) => view.getInt16(44 + i * 2, true))).toEqual([0, 32767, -32768, 32767]);
  });
});
