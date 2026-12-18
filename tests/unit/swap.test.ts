// Swapping a clip between the row's pictures and the clips on top (Kiva 2026-12-16, picks: Use as and drag, "stays
// where it was"): what each swap writes, and that the picture stays where it showed.
import { describe, expect, it } from 'vitest';
import { parseScript, rows, type Row } from '../../src/lib/script';
import { swapped, swapWays, type Swapping, type SwapTo } from '../../src/lib/swap';
import { layout, picks, readChoices, rowPlaces, type TimeBlock } from '../../src/lib/timeline';

const row = (files: string[], timeline: string) => `## 1 <!-- id: aaaaa -->
Dialogue:
One two three four five six.

Files:
${files.map((f) => `- ${f}`).join('\n')}

Timeline: ${timeline}
`;
const clip = () => 6;
// The row after a swap, and its block (6 s long) before it.
function block(text: string, take = true) {
  const script = parseScript(text);
  return { r: rows(script)[0], b: layout(script, () => ({ seconds: 6, take }), clip).blocks[0] as TimeBlock & { kind: 'row' } };
}
function swap(text: string, who: Swapping, to: SwapTo, take = true) {
  const { r, b } = block(text, take);
  const out = swapped(r, b, who, to) as { files: string[]; line: string; said?: string };
  const after: Row = { ...r, files: out.files, timeline: out.line };
  const c = readChoices(after.timeline);
  return { out, after, c, places: c.collage ? rowPlaces(after, c, picks(after)) : [picks(after)] };
}
const COLLAGE = row(['assets/river.mp4', 'assets/clouds.mp4', 'assets/map.png', 'assets/sun.mp4 (timeline)'],
  'collage, same place assets/clouds.mp4, inset assets/sun.mp4 from 1.5 s for 3 s at 64% 6% size 30% stops');

describe('swapping a clip between the collage and on top', () => {
  it('offers what the clip can become', () => {
    const r = rows(parseScript(COLLAGE))[0];
    expect(swapWays(r, { top: 0 }).map((w) => w.name)).toEqual(['Its own place in the collage', 'Joined to place 1', 'Joined to place 2']);
    expect(swapWays(r, { path: 'assets/river.mp4' }).map((w) => w.name)).toEqual(['Its own place in the collage', 'Joined to place 2', 'A clip on top', 'The whole place 1 on top (2 clips)']);
    expect(swapWays(r, { path: 'assets/map.png' }).map((w) => w.name)).toEqual(['Joined to place 1', 'A clip on top']);
  });

  it('a clip on top becomes its own place where it showed; the others keep theirs', () => {
    const { c, places } = swap(COLLAGE, { top: 0 }, { kind: 'own' });
    expect(c.insets).toEqual([]);
    expect(places).toEqual([['assets/river.mp4', 'assets/clouds.mp4'], ['assets/map.png'], ['assets/sun.mp4']]);
    expect(c.boxes).toEqual({ 'assets/river.mp4': { x: 0, y: 25, w: 50 }, 'assets/map.png': { x: 50, y: 25, w: 50 }, 'assets/sun.mp4': { x: 64, y: 6, w: 30 } });
  });

  it('a clip on top joins a place: it plays last there, nobody moves', () => {
    const { c, places, out } = swap(COLLAGE, { top: 0 }, { kind: 'join', place: 1 });
    expect(places).toEqual([['assets/river.mp4', 'assets/clouds.mp4'], ['assets/map.png', 'assets/sun.mp4']]);
    expect(c.boxes).toBeUndefined();
    expect(out.files.at(-1)).toBe('assets/sun.mp4 (timeline)'); // its line, edit and mark untouched
  });

  it('a picture goes on top at its turn and its box, stopping at the row’s end', () => {
    const { c, places } = swap(COLLAGE, { path: 'assets/clouds.mp4' }, { kind: 'top' });
    expect(places).toEqual([['assets/river.mp4'], ['assets/map.png']]);
    expect(c.insets.at(-1)).toMatchObject({ path: 'assets/clouds.mp4', from: 3, for: 3, box: { x: 0, y: 25, w: 50 }, stops: true });
  });

  it('a whole place goes on top as one line, each in its turn; the place left stays where it was', () => {
    const { c, places } = swap(COLLAGE, { path: 'assets/river.mp4' }, { kind: 'top', whole: true });
    expect(places).toEqual([['assets/map.png']]);
    expect(c.collage).toBe(false); // one place left: a sequence filling the frame
    expect(c.insets.slice(1).map((i) => [i.path, i.from, i.for])).toEqual([['assets/river.mp4', 0, 3], ['assets/clouds.mp4', 3, 3]]);
  });

  it('a picture leaving its place for one of its own: the places are laid out for the new count', () => {
    const { c, places } = swap(COLLAGE, { path: 'assets/river.mp4' }, { kind: 'own' });
    expect(places).toEqual([['assets/clouds.mp4'], ['assets/map.png'], ['assets/river.mp4']]);
    expect(c.boxes).toBeUndefined();
  });

  it('a clip on top coming into a sequence row: the sequence keeps filling the frame, it keeps its box', () => {
    const { c, places } = swap(row(['assets/a.png', 'assets/b.png', 'assets/sun.mp4 (timeline)'], 'inset assets/sun.mp4 top left small'), { top: 0 }, { kind: 'own' });
    expect(places).toEqual([['assets/a.png', 'assets/b.png'], ['assets/sun.mp4']]);
    expect(c.boxes).toEqual({ 'assets/a.png': { x: 0, y: 0, w: 100 }, 'assets/sun.mp4': { x: 4, y: 4, w: 24 } });
  });

  it('a sequence picture going on top goes small to the top right; its cut goes with it', () => {
    const { c, places } = swap(row(['assets/a.png', 'assets/b.png', 'assets/c.png'], 'cuts at "three" 4.5 s'), { path: 'assets/b.png' }, { kind: 'top' });
    expect(places).toEqual([['assets/a.png', 'assets/c.png']]);
    expect(c.cuts).toEqual([]);
    expect(c.at).toEqual([4.5]);
    expect(c.insets[0]).toMatchObject({ path: 'assets/b.png', corner: 'top right', size: 'small', stops: true });
    expect(c.insets[0].box).toBeUndefined();
  });

  it('says when a clip on top that ran on is cut at its row’s end', () => {
    const { out } = swap(row(['assets/a.png', 'assets/sun.mp4 (timeline)'], 'inset assets/sun.mp4 from 2 s for 9 s'), { top: 0 }, { kind: 'own' });
    expect(out.said).toMatch(/ends with the row/);
  });

  it('a silent row keeps its length when its picture goes on top', () => {
    const { c } = swap(row(['assets/a.png'], '').replace('One two three four five six.', ''), { path: 'assets/a.png' }, { kind: 'top' }, false);
    expect(c.lasts).toBeGreaterThan(0);
  });

  it('cuts no place used are dropped when a place starts to turn', () => {
    const { c } = swap(row(['assets/a.png', 'assets/b.png', 'assets/c.png', 'assets/d.png'], 'collage, same place assets/b.png, same place assets/d.png, cuts at "three"'), { path: 'assets/d.png' }, { kind: 'top' });
    expect(c.cuts).toEqual([]);
  });

  it('a clip that ran on stops when another picture becomes the last', () => {
    const { c, out } = swap(row(['assets/a.mp4', 'assets/b.mp4'], 'clip runs'), { path: 'assets/b.mp4' }, { kind: 'top' });
    expect(c.clip).toBe('stops');
    expect(out.said).toMatch(/no longer runs on/);
  });

  it('a clip going on top takes a free corner when its spot is taken then', () => {
    const { c } = swap(row(['assets/a.png', 'assets/b.png', 'assets/x.mp4 (timeline)'], 'inset assets/x.mp4 for 6 s top right small'), { path: 'assets/b.png' }, { kind: 'top' });
    expect(c.insets.at(-1)).toMatchObject({ path: 'assets/b.png', corner: 'top left', size: 'small' });
  });

  it('a clip on top with no Files line can’t be swapped', () => {
    expect(swapWays(rows(parseScript(row(['assets/a.png'], 'inset assets/x.mp4 from 1 s')))[0], { top: 0 })).toEqual([]);
  });
  it('a clip on top Use as wouldn’t move is refused by the swap itself too (a drag in the line, AS-31c), never lost', () => {
    const text = row(['assets/a.png'], 'inset assets/x.mp4 from 1 s');
    const script = parseScript(text), r = rows(script)[0];
    const b = layout(script, () => ({ seconds: 6, take: true }), clip).blocks[0] as TimeBlock & { kind: 'row' };
    expect(swapped(r, b, { top: 0 }, { kind: 'own' })).toBeNull();
    expect(swapped(r, b, { top: 0 }, { kind: 'join', place: 0 })).toBeNull();
  });
});

describe('a turn wholly under a clip running on from an earlier row (KP-61)', () => {
  it('stays in the collage, and the swap says why', () => {
    const { r, b } = block(COLLAGE);
    // clouds.mp4 is place 1's second turn (3 s to 6 s): a run-on covering the whole row hides it.
    expect(swapped(r, { ...b, covered: { seconds: 6, path: 'assets/earlier.mp4', from: 'r0' } }, { path: 'assets/clouds.mp4' }, { kind: 'top' }))
      .toEqual({ refused: expect.stringMatching(/clouds\.mp4 is wholly under a clip running on/) });
  });
  it('of a whole place, only the turns that show go on top; the hidden one keeps its place', () => {
    const { r, b } = block(COLLAGE);
    // Covered for the first 3 s: river.mp4's turn (0 to 3 s) is hidden, clouds.mp4's shows.
    const out = swapped(r, { ...b, covered: { seconds: 3, path: 'assets/earlier.mp4', from: 'r0' } }, { path: 'assets/river.mp4' }, { kind: 'top', whole: true }) as { files: string[]; line: string };
    const after: Row = { ...r, files: out.files, timeline: out.line };
    const c = readChoices(out.line);
    expect(c.insets.map((i) => i.path)).toEqual(['assets/sun.mp4', 'assets/clouds.mp4']);
    expect(c.collage).toBe(true);
    expect(rowPlaces(after, c, picks(after))).toEqual([['assets/river.mp4'], ['assets/map.png']]);
  });
});
