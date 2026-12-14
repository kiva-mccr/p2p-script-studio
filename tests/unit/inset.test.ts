// AS-22: the inset track (Kiva, 2026-12-14: "inset essentially another timeline worth of clips"): its part in a row's
// Timeline line, its clips laid out across rows, its box, and the export showing what the preview shows.
import { describe, expect, it } from 'vitest';
import { insetBox } from '../../src/lib/collage';
import { EDIT, plan } from '../../src/lib/editxml';
import { insetAt } from '../../src/lib/onscreen';
import { parseScript, rows } from '../../src/lib/script';
import { changeInset, dropInset, insetEdit, insetsOf, isVideo, layout, picks, placeInset, readChoices, snapTo, withInsetEdit, writeChoices } from '../../src/lib/timeline';
import { NO_EDIT } from '../../src/lib/clipedit';
import { itemAt } from '../../src/lib/video';

const script = parseScript(`## 1 <!-- id: aaaaa -->
Dialogue:
One two three four five six seven eight nine ten.

Files:
- assets/leaf.jpg
- assets/my presenter.mp4 (timeline)

Timeline: inset assets/my presenter.mp4 from 1.5 s top left small

## 2 <!-- id: bbbbb -->
Dialogue:
Eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty.

Files:
- assets/sun.jpg
- assets/face.png (timeline)

Timeline: inset assets/face.png from 1 s for 2 s
`);
const clip = (path: string) => (isVideo(path) ? 6 : undefined);
const len = () => ({ seconds: 4, take: true });

describe('the inset track (AS-22)', () => {
  it('reads and writes its part, defaults unwritten, a path with spaces kept', () => {
    const c = readChoices('collage, inset assets/my clip.mp4 from 2 s for 3.5 s top right large, inset assets/b.png');
    expect(c.insets).toEqual([
      { path: 'assets/my clip.mp4', from: 2, for: 3.5, corner: 'top right', size: 'large' },
      { path: 'assets/b.png', from: 0, for: null, corner: 'bottom right', size: 'medium' },
    ]);
    expect(writeChoices(c)).toBe('collage, inset assets/my clip.mp4 from 2 s for 3.5 s top right large, inset assets/b.png');
  });

  it("keeps an inset clip out of its row's pictures", () => {
    expect(picks(rows(script)[0])).toEqual(['assets/leaf.jpg']);
    expect(picks(rows(script)[1])).toEqual(['assets/sun.jpg']);
  });

  it('lays the clips out from their rows, a video its own length, across the row cut', () => {
    const laid = layout(script, len, clip);
    const byId = new Map(rows(script).map((r) => [r.id, r]));
    const all = insetsOf(laid.blocks, byId, clip, laid.total);
    expect(all.map((c) => [c.path, c.start, c.seconds, c.corner, c.size])).toEqual([
      ['assets/my presenter.mp4', 1.5, 6, 'top left', 'small'],
      ['assets/face.png', 5, 2, 'bottom right', 'medium'],
    ]);
    // Where they overlap, the later one is on show; the earlier comes back after it, as far in as it has played.
    expect(insetAt(all, byId, 5.5)?.clip.path).toBe('assets/face.png');
    expect(insetAt(all, byId, 3)?.at).toBeCloseTo(1.5);
    expect(insetAt(all, byId, 1)).toBeNull();
  });

  it('ends a clip at the script’s end', () => {
    const laid = layout(script, len, () => 60);
    const all = insetsOf(laid.blocks, new Map(rows(script).map((r) => [r.id, r])), () => 60, laid.total);
    expect(all[0].start + all[0].seconds).toBeCloseTo(laid.total);
  });

  it('changes or removes one inset of a row', () => {
    const row = rows(script)[0];
    expect(changeInset(row, 0, { path: 'assets/my presenter.mp4', from: 2, for: null, corner: 'bottom left', size: 'large' })).toBe('inset assets/my presenter.mp4 from 2 s bottom left large');
    expect(changeInset(row, 0, null)).toBe('');
  });

  it('puts its box in the corner, the same fraction across and down', () => {
    expect(insetBox('bottom right', 'medium')).toEqual({ x: 1 - 0.04 - 0.34, y: 1 - 0.04 - 0.34, w: 0.34, h: 0.34 });
    expect(insetBox('top left', 'small')).toEqual({ x: 0.04, y: 0.04, w: 0.24, h: 0.24 });
  });

  it('exports the inset track on top, showing what the preview shows every quarter second', () => {
    const laid = layout(script, len, clip);
    const byId = new Map(rows(script).map((r) => [r.id, r]));
    const p = plan(script, laid, { ...EDIT, stacked: false, markers: false, captions: false }, undefined, clip);
    expect(p.video.at(-1)).toBe(p.insets);
    const all = insetsOf(laid.blocks, byId, clip, laid.total);
    for (let t = 0.1; t < laid.total; t += 0.25) {
      const now = insetAt(all, byId, t);
      const i = itemAt(p.insets, t);
      const source = i >= 0 ? p.media.get(p.insets[i].name) : undefined;
      const seen = source && 'path' in source ? { path: source.path, at: Math.round(((p.insets[i].into?.[0] ?? 0) + t - p.insets[i].start) * 100) / 100 } : null;
      expect([t, seen]).toEqual([t, now && { path: now.clip.path, at: Math.round(now.at * 100) / 100 }]);
    }
    expect(p.insets[0].box).toEqual(insetBox('top left', 'small'));
  });
});

describe('moving an inset clip (AS-22)', () => {
  const laid = layout(script, len, clip);
  const byId = new Map(rows(script).map((r) => [r.id, r]));
  const all = insetsOf(laid.blocks, byId, clip, laid.total);

  it('stays in its row when it moves inside it', () => {
    expect(placeInset(laid.blocks, byId, all[0], 2.04)).toEqual([{ id: 'aaaaa', files: rows(script)[0].files, line: 'inset assets/my presenter.mp4 from 2 s top left small' }]);
  });

  it('goes to the row under it, its Files line with it', () => {
    const [from, to] = placeInset(laid.blocks, byId, all[0], 6.5);
    expect(from).toEqual({ id: 'aaaaa', files: ['assets/leaf.jpg'], line: '' });
    expect(to.id).toBe('bbbbb');
    expect(to.files.at(-1)).toBe('assets/my presenter.mp4 (timeline)');
    expect(to.line).toBe('inset assets/face.png from 1 s for 2 s, inset assets/my presenter.mp4 from 2.5 s top left small');
  });

  it('is added with its Files line, and dropped with it', () => {
    const add = { path: 'assets/new.png', from: 0, for: null, corner: 'bottom right' as const, size: 'medium' as const, id: '', n: -1 };
    expect(placeInset(laid.blocks, byId, add, 4, 'assets/new.png (timeline)')).toEqual([
      { id: 'bbbbb', files: [...rows(script)[1].files, 'assets/new.png (timeline)'], line: 'inset assets/face.png from 1 s for 2 s, inset assets/new.png' },
    ]);
    expect(dropInset(rows(script)[1], 0)).toEqual({ id: 'bbbbb', files: ['assets/sun.jpg'], line: '' });
  });
});

describe('the inset fixes from the fresh-eyes review (AS-22)', () => {
  it('quotes a path with a comma, and reads it back whole', () => {
    const line = writeChoices({ ...readChoices(''), insets: [{ path: 'assets/Clip 1, final.mp4', from: 2, for: null, corner: 'top left', size: 'medium' }] });
    expect(line).toBe('inset "assets/Clip 1, final.mp4" from 2 s top left');
    expect(readChoices(`collage, ${line}`).insets[0].path).toBe('assets/Clip 1, final.mp4');
    expect(readChoices(`${line}, then hold 1 s`).after).toEqual({ kind: 'hold', seconds: 1 });
  });

  it("won't take a file a row already shows as a picture, so dropping it can't take the row's line", () => {
    const laid = layout(script, len, clip);
    const byId = new Map(rows(script).map((r) => [r.id, r]));
    const sun = { path: 'assets/sun.jpg', from: 0, for: null, corner: 'bottom right' as const, size: 'medium' as const, id: '', n: -1 };
    expect(placeInset(laid.blocks, byId, sun, 5, 'assets/sun.jpg')).toEqual([]);
  });
});

// Kiva, 2026-12-14 (quick fixes before Wednesday's rework): an inset waits for a clip running on under its row, unless
// `over run-on`; snapping; Edit… writes the clip's own Files line.
describe('the inset quick fixes', () => {
  const runOn = parseScript(`## 1 <!-- id: aaaaa -->
Dialogue:
One two three.

Files:
- assets/long.mp4

Timeline: clip runs

## 2 <!-- id: bbbbb -->
Dialogue:
Four five six seven eight nine ten eleven twelve thirteen.

Files:
- assets/sun.jpg
- assets/face.png (timeline)

Timeline: inset assets/face.png from 1 s for 2 s
`);
  const long = (path: string) => (path.endsWith('long.mp4') ? 10 : undefined);
  it('waits for a clip running on under its row, unless over run-on', () => {
    const laid = layout(runOn, len, long);
    const b2 = laid.blocks.find((b) => b.id === 'bbbbb')!;
    const covered = b2.covered?.seconds ?? 0;
    expect(covered).toBeGreaterThan(0);
    const byId = new Map(rows(runOn).map((r) => [r.id, r]));
    expect(insetsOf(laid.blocks, byId, long, laid.total)[0].start).toBeCloseTo(b2.start + covered + 1);
    const row2 = byId.get('bbbbb')!;
    const over = { ...row2, timeline: 'inset assets/face.png from 1 s for 2 s over run-on' };
    expect(readChoices(over.timeline).insets[0].over).toBe(true);
    expect(writeChoices(readChoices(over.timeline))).toBe('inset assets/face.png from 1 s for 2 s over run-on');
    expect(insetsOf(laid.blocks, new Map([...byId, ['bbbbb', over]]), long, laid.total)[0].start).toBeCloseTo(b2.start + 1);
    // Placed by time, `from` counts from where the run-on ends.
    const moved = placeInset(laid.blocks, byId, { ...readChoices(row2.timeline).insets[0], id: 'bbbbb', n: 0 }, b2.start + covered + 2.5);
    expect(moved.at(-1)!.line).toBe('inset assets/face.png from 2.5 s for 2 s');
  });
  it('snaps to the nearest point within reach', () => {
    expect(snapTo(4.1, [0, 4, 4.3], 0.2)).toBe(4);
    expect(snapTo(4.25, [0, 4, 4.3], 0.2)).toBe(4.3);
    expect(snapTo(5, [0, 4], 0.2)).toBeNull();
  });
  it('reads and writes the edit on the inset file’s own line', () => {
    const row = rows(script)[0];
    expect(insetEdit(row, 'assets/my presenter.mp4')).toBeNull();
    const files = withInsetEdit(row, 'assets/my presenter.mp4', { ...NO_EDIT, speed: 2 });
    expect(files[0]).toBe(row.files[0]);
    expect(files[1]).toMatch(/^assets\/my presenter\.mp4 \(edit: .*2×\) \(timeline\)$/);
  });
});
