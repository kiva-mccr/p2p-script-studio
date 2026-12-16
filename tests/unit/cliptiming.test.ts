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
  it('a clip on top lasts until the next clip in its place starts, else its row’s end (fresh-eyes review: never a slot to the script’s end)', () => {
    const md = '# T\n\n## 1 <!-- id: a -->\nDialogue: x\nFiles:\n- assets/s.png\n- assets/f.png (edit: fit turn) (timeline)\n- assets/m.png (edit: fit turn) (timeline)\n- assets/o.png (edit: fit turn) (timeline)\n\nTimeline: inset assets/f.png from 1 s, inset assets/m.png from 3 s, inset assets/o.png from 2 s top left\n';
    const s = parseScript(md), { blocks, total } = layout(s, () => ({ seconds: 6, take: false }));
    const byId = new Map(s.blocks.filter((b) => b.type === 'row').map((r) => [r.id, r] as [string, typeof r]));
    const got = insetsOf(blocks, byId as never, () => undefined, total).map((c) => [c.path, c.start, c.seconds, c.turnBy]);
    expect(got).toEqual([['assets/f.png', 1, 2, 'next'], ['assets/o.png', 2, 4, 'row'], ['assets/m.png', 3, 3, 'row']]);
  });
  it('fills the gap to the next clip in its place across rows (Kiva 18:42Z); `stops` keeps it to its row; its own `for` wins', () => {
    const md = (stops: string) => '# T\n\n## 1 <!-- id: a -->\nDialogue: x\nFiles:\n- assets/s.png\n- assets/f.png (edit: fit turn) (timeline)\n\nTimeline: inset assets/f.png from 1 s' + stops + ', inset assets/f.png from 4 s for 1 s top left\n\n## 2 <!-- id: b -->\nDialogue: y\nFiles:\n- assets/t.png\n- assets/g.png (timeline)\n\nTimeline: inset assets/g.png from 2 s\n';
    const run = (text: string) => {
      const s = parseScript(text), { blocks, total } = layout(s, () => ({ seconds: 6, take: false }));
      const byId = new Map(s.blocks.filter((b) => b.type === 'row').map((r) => [r.id, r] as [string, typeof r]));
      return insetsOf(blocks, byId as never, () => undefined, total).map((c) => [c.path, c.start, c.seconds, c.turnBy ?? null]);
    };
    expect(run(md(''))).toEqual([['assets/f.png', 1, 7, 'next'], ['assets/f.png', 4, 1, null], ['assets/g.png', 8, 3, null]]);
    expect(run(md(' stops'))).toEqual([['assets/f.png', 1, 5, 'row'], ['assets/f.png', 4, 1, null], ['assets/g.png', 8, 3, null]]);
  });
});
