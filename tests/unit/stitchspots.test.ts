// SW-1b: the spots an end can hold on to, what a stitch is called, and a clip's line with an end stitched or let go.
import { describe, expect, it } from 'vitest';
import { parseScript, rows } from '../../src/lib/script';
import { insetsOf, layout, readChoices } from '../../src/lib/timeline';
import { isVideo } from '../../src/lib/filekinds';
import { anchorText, fitsLine, gapLine, roomy, spotsOf, stitchLine } from '../../src/lib/stitchspots';
import { placeInset } from '../../src/lib/insetedit';

const raw = `## 1 <!-- id: aaaaa -->
Dialogue:
Water rises as vapour, rises again.

Files:
- assets/leaf.jpg
- assets/sun.mp4 (timeline)

Timeline: inset assets/sun.mp4 from 1 s

## 2 <!-- id: bbbbb -->
Dialogue:
Clouds gather and rain falls.

Files:
- assets/sky.jpg
- assets/arrow.png (timeline)

Timeline: inset assets/arrow.png from 1 s for 2 s
`;
const clip = (path: string) => (isVideo(path) ? 6 : undefined);
const len = () => ({ seconds: 4, take: true });
const at = (text: string) => {
  const script = parseScript(text), laid = layout(script, len, clip), byId = new Map(rows(script).map((r) => [r.id, r]));
  return { script, laid, byId, insets: insetsOf(laid.blocks, byId, clip, laid.total), numbers: new Map(rows(script).map((r, i) => [r.id, i + 1])) };
};

describe('stitch spots (SW-1b)', () => {
  const { laid, numbers } = at(raw);
  const spots = spotsOf(laid.blocks, numbers);
  it('lists each row’s start, the script’s end, and every word, a repeated one by its turn', () => {
    expect(spots.filter((s) => s.kind === 'row').map((s) => [s.text, s.t])).toEqual([['Row 1 starts', 0], ['Row 2 starts', 4], ['Row 2 ends', 8]]);
    const rises = spots.filter((s) => s.text === 'rises');
    expect(rises.map((s) => s.anchor('aaaaa'))).toEqual([{ kind: 'word', word: 'rises' }, { kind: 'word', word: 'rises', nth: 2 }]);
    expect(spots.find((s) => s.text === 'vapour')!.anchor('aaaaa')).toEqual({ kind: 'word', word: 'vapour' });
    expect(spots.find((s) => s.text === 'rain')!.anchor('aaaaa')).toEqual({ kind: 'word', word: 'rain', row: 'bbbbb' });
    expect(spots[0].anchor('bbbbb')).toEqual({ kind: 'row', edge: 'start', row: 'aaaaa' });
  });
  it('keeps only the words with room at this zoom', () => {
    expect(roomy(spots, 1000).length).toBe(spots.length);
    expect(roomy(spots, 2).filter((s) => s.kind === 'word').length).toBeLessThan(3);
  });
  it('says a stitch in plain words', () => {
    expect(anchorText({ kind: 'word', word: 'rain', row: 'bbbbb' }, numbers)).toBe('“rain” (row 2)');
    expect(anchorText({ kind: 'row', edge: 'end' }, numbers)).toBe('its row’s end');
    expect(anchorText({ kind: 'clip', edge: 'end', path: 'assets/sun.mp4' }, numbers)).toBe('sun.mp4’s end');
  });
});

describe('a clip’s line with a stitch made or let go (SW-1b)', () => {
  const { script, laid, insets } = at(raw);
  const row = rows(script)[1], b = laid.blocks[1], arrow = insets.find((c) => c.path === 'assets/arrow.png')!;
  it('stitches an end, its numbers written fresh beside it, and refuses a loop', () => {
    const line = stitchLine(row, b, insets, arrow, 'start', { kind: 'clip', edge: 'end', path: 'assets/sun.mp4' })!;
    expect(line).toBe('place on top: assets/arrow.png from 1 s for 2 s from end of assets/sun.mp4');
    const tied = at(raw.replace('Timeline: inset assets/sun.mp4 from 1 s', 'Timeline: inset assets/sun.mp4 from 1 s from end of assets/arrow.png'));
    const a2 = tied.insets.find((c) => c.path === 'assets/arrow.png')!;
    expect(stitchLine(rows(tied.script)[1], tied.laid.blocks[1], tied.insets, a2, 'start', { kind: 'clip', edge: 'end', path: 'assets/sun.mp4' })).toBeNull();
  });
  it('names the same use of a file used twice as the timing does: line order, not start order (KP-70)', () => {
    // sun.mp4 twice: row 1's starts late (5 s, after row 2's at 4 s) but comes first in line order, so "end of
    // sun.mp4" means row 1's, which already follows the arrow: stitching the arrow to it would loop.
    const two = at(raw.replace('Timeline: inset assets/sun.mp4 from 1 s', 'Timeline: inset assets/sun.mp4 from 5 s from end of assets/arrow.png')
      .replace('Timeline: inset assets/arrow.png from 1 s for 2 s', 'Timeline: inset assets/sun.mp4 from 0 s for 1 s, inset assets/arrow.png from 1 s for 2 s'));
    const arrow2 = two.insets.find((c) => c.path === 'assets/arrow.png')!;
    expect(two.insets.filter((c) => c.path === 'assets/sun.mp4').map((c) => c.id)).toEqual(['bbbbb', 'aaaaa']); // by start
    const order = two.laid.blocks.map((x) => x.id);
    expect(stitchLine(rows(two.script)[1], two.laid.blocks[1], two.insets, arrow2, 'start', { kind: 'clip', edge: 'end', path: 'assets/sun.mp4' }, undefined, order)).toBeNull();
  });
  it('lets go: a start stays where it plays, an end plays its own length, a dragged end keeps its length', () => {
    const sewn = at(raw.replace('inset assets/arrow.png from 1 s for 2 s', 'inset assets/arrow.png from 1 s for 2 s from "gather" to "falls" fits'));
    const c = sewn.insets.find((x) => x.path === 'assets/arrow.png')!, r = rows(sewn.script)[1], blk = sewn.laid.blocks[1];
    expect(readChoices(stitchLine(r, blk, sewn.insets, c, 'start', null)!).insets[0]).toMatchObject({ from: Math.round((c.start - 4) * 10) / 10, stitch: { to: { kind: 'word', word: 'falls' }, fits: true } });
    expect(readChoices(stitchLine(r, blk, sewn.insets, c, 'end', null)!).insets[0]).toMatchObject({ for: null, stitch: { from: { kind: 'word', word: 'gather' } } });
    expect(readChoices(stitchLine(r, blk, sewn.insets, c, 'end', null, 1.5)!).insets[0].for).toBe(1.5);
    expect(readChoices(fitsLine(r, c, false)).insets[0].stitch).toEqual({ from: { kind: 'word', word: 'gather' }, to: { kind: 'word', word: 'falls' } });
  });
  it('takes its stitch along when moved to another row, naming the row it meant', () => {
    const sewn = at(raw.replace('inset assets/arrow.png from 1 s for 2 s', 'inset assets/arrow.png from 1 s for 2 s from "gather"'));
    const c = sewn.insets.find((x) => x.path === 'assets/arrow.png')!;
    const moved = placeInset(sewn.laid.blocks, sewn.byId, c, 1);
    expect(readChoices(moved.at(-1)!.line).insets.at(-1)!.stitch).toEqual({ from: { kind: 'word', word: 'gather', row: 'bbbbb' } });
  });
});

// SW-4: halfway through a row where nothing is said, and a gap typed in the panel.
describe('a share of a silent row and a gap (SW-4)', () => {
  const silent = raw.replace('Dialogue:\nClouds gather and rain falls.\n', '');
  const { script, laid, insets, numbers } = at(silent);
  it('offers halfway through a row only where nothing is said', () => {
    expect(spotsOf(laid.blocks, numbers).filter((s) => s.kind === 'part').map((s) => [s.text, s.t])).toEqual([['Halfway through row 2', 4 + laid.blocks[1].seconds / 2]]);
    const half = spotsOf(laid.blocks, numbers).find((s) => s.kind === 'part')!;
    expect(half.anchor('bbbbb')).toEqual({ kind: 'part', share: 0.5 });
    expect(half.anchor('aaaaa')).toEqual({ kind: 'part', share: 0.5, row: 'bbbbb' });
    expect(spotsOf(at(raw).laid.blocks, numbers).some((s) => s.kind === 'part')).toBe(false);
    expect(anchorText({ kind: 'part', share: 0.5 }, numbers)).toBe('halfway through its row');
    expect(anchorText({ kind: 'part', share: 0.25, row: 'bbbbb', by: -1 }, numbers)).toBe('25% through row 2');
  });
  it('writes a gap on a stitched end, and takes it off at 0', () => {
    const row = rows(script)[1], arrow = insets.find((c) => c.path === 'assets/arrow.png')!;
    const sewn = { ...arrow, stitch: { from: { kind: 'part', share: 0.5 } as const } };
    expect(gapLine(row, sewn, 'start', -0.3)).toBe('place on top: assets/arrow.png from 1 s for 2 s from 0.3 s before halfway through its row');
    expect(gapLine(row, { ...sewn, stitch: { from: { kind: 'part', share: 0.5, by: -0.3 } } }, 'start', 0)).toBe('place on top: assets/arrow.png from 1 s for 2 s from halfway through its row');
  });
});
