import { describe, expect, it } from 'vitest';
import { bestLoops, differ, firstPass, refine, SIZE, type Frame } from '../../src/lib/findloop';
import { editText, looped, readEdit, sourceTime, withEdit, NO_EDIT } from '../../src/lib/clipedit';
import { parseScript, type Row } from '../../src/lib/script';
import { clipEnds, layout } from '../../src/lib/timeline';
import { EDIT, plan, rounds, toXml } from '../../src/lib/editxml';

// A made-up video: a bar sliding across every `period` seconds, over a sky that slowly brightens (so a longer loop
// joins a little worse), with a bird crossing from 1 s to 4 s (so a loop over its coming or going jumps).
function frame(t: number, period = 2.4): Frame {
  const px = new Uint8ClampedArray(SIZE.width * SIZE.height * 4);
  const bar = Math.floor(((t % period) / period) * SIZE.width);
  for (let y = 0; y < SIZE.height; y++)
    for (let x = 0; x < SIZE.width; x++) {
      const i = (y * SIZE.width + x) * 4, on = Math.abs(x - bar) < 4, bird = t > 1 && t < 4 && y < 8 && Math.abs(x - Math.floor(((t - 1) / 3) * SIZE.width)) < 5;
      px[i] = on ? 250 : bird ? 20 : 60 + t * 12;
      px[i + 1] = on ? 200 : bird ? 20 : 120;
      px[i + 2] = on ? 40 : bird ? 20 : 200;
      px[i + 3] = 255;
    }
  return px;
}

describe('finding a loop (AS-21)', () => {
  it('counts the pixels that differ, as a share', () => {
    expect(differ(frame(0.5), frame(0.5))).toBe(0);
    expect(differ(frame(0.5), frame(1.7))).toBeGreaterThan(0.05);
  });

  it('reads a long video at most 300 times on the first pass, and at most 15 a second', () => {
    expect(firstPass(7)).toHaveLength(105);
    expect(firstPass(600)).toHaveLength(300);
  });

  it('finds the in and out where the picture comes back, best first, none overlapping', async () => {
    const times = firstPass(7), frames = times.map((t) => frame(t));
    const loops = await bestLoops(frames, times);
    expect(loops).toHaveLength(3);
    const best = loops[0];
    expect(best.to - best.from).toBeCloseTo(2.4, 1); // one turn of the bar
    expect(best.from >= 4 || best.to <= 1).toBe(true); // and no bird coming or going at the join
    expect(best.differ).toBeLessThan(0.02);
    for (const l of loops) expect(l.to - l.from).toBeGreaterThanOrEqual(1);
    expect(new Set(loops.map((l) => l.from)).size).toBe(3);
  });

  it('makes a find exact frame by frame', () => {
    const rough = { from: 4.2, to: 6.5, differ: differ(frame(6.5), frame(4.2)) };
    const fine = refine(rough, 0.2, (t) => frame(t));
    expect(fine.differ).toBeLessThanOrEqual(rough.differ);
    expect(fine.to - fine.from).toBeCloseTo(2.4, 1);
  });
});

describe('a clip that repeats (AS-21)', () => {
  it('is one word in the edit, read and written', () => {
    const e = { ...NO_EDIT, from: 4.2, to: 6.6, repeats: true };
    expect(editText(e)).toBe('0:04.2 to 0:06.6, repeats');
    expect(readEdit(withEdit('- assets/sea.mp4', e))).toEqual(e);
    expect(withEdit('- assets/sea.mp4', { ...NO_EDIT, repeats: true })).toBe('- assets/sea.mp4 (edit: repeats)');
  });

  it('goes round its cut again; one that plays once holds where it ends', () => {
    const e = { ...NO_EDIT, from: 1, to: 3, repeats: true };
    expect(looped(e, 10, 1.5)).toBe(1.5);
    expect(looped(e, 10, 5)).toBeCloseTo(1);
    expect(sourceTime(e, 10, looped(e, 10, 4.5))).toBeCloseTo(1.5);
    expect(looped({ ...e, repeats: false }, 10, 5)).toBe(5);
    expect(looped({ ...e, speed: 2 }, 10, 2.5)).toBeCloseTo(0.5); // at 2× a round is 1 s
  });

  const script = (line: string) => parseScript(`## 1 <!-- id: aaaaa -->
Dialogue:
The sea comes and goes.

Files:
${line}
`);
  const len = () => ({ seconds: 6, take: true });

  it('is marked on the timeline as repeating where it would have held', () => {
    const s = script('- assets/sea.mp4 (edit: 0:01 to 0:03, repeats)');
    const row = s.blocks.find((b) => b.type !== 'section') as Row;
    const clip = () => 2;
    const ends = clipEnds(layout(s, len, clip).blocks, clip, (path) => !!readEdit(row.files.find((l) => l.includes(path)) ?? '')?.repeats);
    expect(ends).toEqual([{ id: 'aaaaa', path: 'assets/sea.mp4', from: 0, at: 2, end: 6, early: 4, repeats: true, once: 2 }]);
    expect(clipEnds(layout(s, len, clip).blocks, clip)[0].repeats).toBe(false);
  });

  it('is placed again after itself in the Resolve / Premiere timeline, a plain cut each time', () => {
    const s = script('- assets/sea.mp4 (edit: 0:01 to 0:03, repeats)');
    const p = plan(s, layout(s, len), EDIT);
    const xml = toXml(p, 'x', EDIT, { 'sea.mp4': { width: 1920, height: 1080, seconds: 10 } });
    const items = [...xml.matchAll(/<name>sea\.mp4<\/name>.*?<start>(\d+)<\/start><end>(\d+)<\/end><in>(\d+)<\/in><out>(\d+)<\/out>/g)].map((m) => m.slice(1).map(Number));
    expect(items).toEqual([[0, 60, 30, 90], [60, 120, 30, 90], [120, 180, 30, 90]]);
    const once = script('- assets/sea.mp4 (edit: 0:01 to 0:03)');
    expect(toXml(plan(once, layout(once, len), EDIT), 'x', EDIT, { 'sea.mp4': { seconds: 10 } }).match(/<name>sea\.mp4<\/name><enabled>/g)).toHaveLength(1);
  });

  it('starts its first round where it is already, then whole rounds', () => {
    const item = { name: 'sea.mp4', start: 10, seconds: 5, edit: { ...NO_EDIT, repeats: true } };
    expect(rounds(item, 2, 3.5, 30).map((x) => [x.start, x.seconds, x.into?.[0] ?? 0])).toEqual([[10, 0.5, 1.5], [10.5, 2, 0], [12.5, 2, 0], [14.5, 0.5, 0]]);
    // A round that isn't whole frames (60.4 at 30 fps): each meets the next on a whole frame, and none is under a frame.
    const parts = rounds({ ...item, start: 0, seconds: 6.01 }, 60.4 / 30, 0, 30);
    for (const [k, x] of parts.entries()) {
      expect(Math.abs(x.start * 30 - Math.round(x.start * 30))).toBeLessThan(1e-6);
      expect(x.seconds * 30).toBeGreaterThan(0.5);
      if (k) expect(x.start).toBeCloseTo(parts[k - 1].start + parts[k - 1].seconds, 9);
    }
    expect(parts.at(-1)!.start + parts.at(-1)!.seconds).toBeCloseTo(6, 9);
  });
});
