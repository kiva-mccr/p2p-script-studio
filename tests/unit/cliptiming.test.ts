import { describe, expect, it } from 'vitest';
import { insetsOf, layout } from '../../src/lib/timeline';
import { parseScript } from '../../src/lib/script';
import { readEdit, editText } from '../../src/lib/clipedit';

describe('Fit its turn (step 4)', () => {
  it('reads and writes `fit turn`', () => {
    const e = readEdit('- assets/a.mp4 (edit: fit turn)')!;
    expect(e.fit && e.fitTurn).toBe(true);
    expect(editText(e)).toBe('fit turn');
  });
  it('a clip on top lasts until the next clip in its place starts, else its row’s end', () => {
    const md = '# T\n\n## 1 <!-- id: a -->\nDialogue: x\nFiles:\n- assets/s.png\n- assets/f.png (edit: fit turn) (timeline)\n- assets/m.png (edit: fit turn) (timeline)\n- assets/o.png (edit: fit turn) (timeline)\n\nTimeline: inset assets/f.png from 1 s, inset assets/m.png from 3 s, inset assets/o.png from 2 s top left\n';
    const s = parseScript(md), blocks = layout(s, () => ({ seconds: 6, take: false })).blocks;
    const byId = new Map(s.blocks.filter((b) => b.type === 'row').map((r) => [r.id, r] as [string, typeof r]));
    const got = insetsOf(blocks, byId as never, () => undefined).map((c) => [c.path, c.start, c.seconds]);
    expect(got).toEqual([['assets/f.png', 1, 2], ['assets/o.png', 2, 4], ['assets/m.png', 3, 3]]);
  });
  it('stops at its row’s end even when the next clip in its place is rows later; its own `for` wins', () => {
    const md = '# T\n\n## 1 <!-- id: a -->\nDialogue: x\nFiles:\n- assets/s.png\n- assets/f.png (edit: fit turn) (timeline)\n\nTimeline: inset assets/f.png from 1 s, inset assets/f.png from 4 s for 1 s top left\n\n## 2 <!-- id: b -->\nDialogue: y\nFiles:\n- assets/t.png\n- assets/g.png (timeline)\n\nTimeline: inset assets/g.png from 2 s\n';
    const s = parseScript(md), blocks = layout(s, () => ({ seconds: 6, take: false })).blocks;
    const byId = new Map(s.blocks.filter((b) => b.type === 'row').map((r) => [r.id, r] as [string, typeof r]));
    const got = insetsOf(blocks, byId as never, () => undefined).map((c) => [c.path, c.start, c.seconds, c.turnEnd !== undefined]);
    expect(got).toEqual([['assets/f.png', 1, 5, true], ['assets/f.png', 4, 1, false], ['assets/g.png', 8, 3, false]]);
  });
});
