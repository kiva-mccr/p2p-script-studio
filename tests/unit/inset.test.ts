// AS-22: the inset track (Kiva, 2026-12-14: "inset essentially another timeline worth of clips"): its part in a row's
// Timeline line, its clips laid out across rows, its box, and the export showing what the preview shows.
import { describe, expect, it } from 'vitest';
import { insetBox } from '../../src/lib/collage';
import { EDIT, plan } from '../../src/lib/editxml';
import { heldOver, insetKey, insetsAt, insetsSoon } from '../../src/lib/onscreen';
import { parseScript, rows } from '../../src/lib/script';
import { freeBox, insetEdit, insetsOf, layout, picks, placeKey, placeOrder, readChoices, snapTo, writeChoices, writeInset } from '../../src/lib/timeline';
import { isVideo } from '../../src/lib/filekinds';
import { changeInset, dropInset, placeInset, withInsetEdit } from '../../src/lib/insetedit';
import { NO_EDIT } from '../../src/lib/clipedit';
import { placeFrom, readLayers, withLayers } from '../../src/lib/layers';
import { itemAt } from '../../src/lib/video';

const raw = `## 1 <!-- id: aaaaa -->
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
`;
const script = parseScript(raw);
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
    expect(insetsAt(all, byId, 5.5).at(-1)?.clip.path).toBe('assets/face.png');
    expect(insetsAt(all, byId, 3)[0]?.at).toBeCloseTo(1.5);
    expect(insetsAt(all, byId, 1)).toEqual([]);
  });

  it('ends a clip at the script’s end', () => {
    const laid = layout(script, len, () => 60);
    const all = insetsOf(laid.blocks, new Map(rows(script).map((r) => [r.id, r])), () => 60, laid.total);
    expect(all[0].start + all[0].seconds).toBeCloseTo(laid.total);
  });

  it('changes or removes one inset of a row', () => {
    const row = rows(script)[0];
    expect(changeInset(row, 0, { path: 'assets/my presenter.mp4', from: 2, for: null, corner: 'bottom left', size: 'large' })).toBe('place on bottom left large: assets/my presenter.mp4 from 2 s'); // step 6: the place words
    expect(changeInset(row, 0, null)).toBe('');
  });

  it('puts its box in the corner, the same fraction across and down', () => {
    expect(insetBox('bottom right', 'medium')).toEqual({ x: 1 - 0.04 - 0.34, y: 1 - 0.04 - 0.34, w: 0.34, h: 0.34 });
    expect(insetBox('top left', 'small')).toEqual({ x: 0.04, y: 0.04, w: 0.24, h: 0.24 });
  });

  it('exports an inset track for each place on top, showing what the preview shows every quarter second', () => {
    const laid = layout(script, len, clip);
    const byId = new Map(rows(script).map((r) => [r.id, r]));
    const p = plan(script, laid, { ...EDIT, stacked: false, markers: false, captions: false }, undefined, clip);
    expect(p.video.slice(-2)).toEqual(p.insets);
    const all = insetsOf(laid.blocks, byId, clip, laid.total);
    for (let t = 0.1; t < laid.total; t += 0.25) {
      const now = insetsAt(all, byId, t).map((n) => ({ path: n.clip.path, at: Math.round(n.at * 100) / 100 }));
      const seen = p.insets.flatMap((track) => {
        const i = itemAt(track, t), source = i >= 0 ? p.media.get(track[i].name) : undefined;
        return source && 'path' in source ? [{ path: source.path, at: Math.round(((track[i].into?.[0] ?? 0) + t - track[i].start) * 100) / 100 }] : [];
      });
      expect([t, seen]).toEqual([t, now]);
    }
    expect(p.insets[0][0].box).toEqual(insetBox('top left', 'small'));
  });
});

describe('places for inset clips (AS-25)', () => {
  const at = (line: string) => readChoices(line).insets[0];
  it('reads and writes a place set by hand, kept inside the frame', () => {
    const line = 'inset assets/a.mp4 from 1 s for 2 s at 12% 8% size 30% over run-on';
    expect(at(line)).toMatchObject({ from: 1, for: 2, box: { x: 12, y: 8, w: 30 }, over: true });
    expect(writeChoices(readChoices(line))).toBe(line);
    expect(at('inset assets/a.mp4 at 90% 95% size 30%').box).toEqual({ x: 70, y: 70, w: 30 });
    expect(freeBox(-4, 3.4, 2)).toEqual({ x: 0, y: 3, w: 5 });
    expect(insetBox('bottom right', 'medium', { x: 10, y: 20, w: 50 })).toEqual({ x: 0.1, y: 0.2, w: 0.5, h: 0.5 });
    // A corner and size are not written beside a place set by hand.
    expect(writeInset({ ...at('inset assets/a.mp4 top left small'), box: { x: 1, y: 2, w: 30 } })).toBe('inset assets/a.mp4 at 1% 2% size 30%');
  });
  it('shows clips in different places together, and the later of two in one place', () => {
    const laid = layout(script, len, clip);
    const byId = new Map(rows(script).map((r) => [r.id, r]));
    const all = insetsOf(laid.blocks, byId, clip, laid.total);
    expect(placeOrder(all)).toEqual(['top left small', 'bottom right medium']);
    expect(insetsAt(all, byId, 5.5).map((n) => n.clip.path)).toEqual(['assets/my presenter.mp4', 'assets/face.png']);
    const same = all.map((c) => ({ ...c, corner: 'top left' as const, size: 'small' as const }));
    expect(insetsAt(same, byId, 5.5).map((n) => n.clip.path)).toEqual(['assets/face.png']);
    expect(placeKey({ corner: 'top left', size: 'small', box: { x: 1, y: 2, w: 30 } })).toBe('at 1% 2% size 30%');
  });
});

describe('places as layers (AS-29b)', () => {
  it('reads and writes the layers line, front first, leaving out words that are no place', () => {
    const front = withLayers('title: A', ['at 40% 50% size 30%', 'top left small']);
    expect(front).toBe('title: A\nlayers: [at 40% 50% size 30%, top left small]');
    expect(readLayers(front)).toEqual(['at 40% 50% size 30%', 'top left small']);
    expect(readLayers('layers: [Top Left Small, nowhere, top left small, at 90% 95% size 30%]')).toEqual(['top left small', 'at 70% 70% size 30%']);
    expect(withLayers(front, [])).toBe('title: A');
    expect(withLayers('layers: [top left small]', [])).toBeNull();
    expect(placeFrom('bottom right large')).toEqual({ corner: 'bottom right', size: 'large' });
    expect(placeFrom('at 1% 2% size 30%')).toMatchObject({ box: { x: 1, y: 2, w: 30 } });
    expect(placeFrom('middle')).toBeNull();
  });
  it('stacks the listed places at the back, front first, and the rest in front of them; the preview and the export agree', () => {
    const laid = layout(script, len, clip);
    const byId = new Map(rows(script).map((r) => [r.id, r]));
    const all = insetsOf(laid.blocks, byId, clip, laid.total);
    // Without layers: first used at the back. Listed the other way round, the presenter is in front.
    expect(placeOrder(all, ['top left small', 'bottom right medium'])).toEqual(['bottom right medium', 'top left small']);
    expect(placeOrder(all, ['top left small'])).toEqual(['top left small', 'bottom right medium']); // unlisted in front
    expect(placeOrder(all, ['bottom left large', 'bottom right medium'])).toEqual(['bottom right medium', 'top left small']);
    expect(insetsAt(all, byId, 5.5, ['top left small']).map((n) => n.clip.path)).toEqual(['assets/my presenter.mp4', 'assets/face.png']);
    expect(insetsAt(all, byId, 5.5, ['top left small', 'bottom right medium']).map((n) => n.clip.path)).toEqual(['assets/face.png', 'assets/my presenter.mp4']);
    const layered = { ...script, front: withLayers(script.front, ['top left small', 'bottom right medium']) };
    const p = plan(layered, laid, { ...EDIT, stacked: false, markers: false, captions: false }, undefined, clip);
    expect(p.insets.map((track) => track[0].box)).toEqual([insetBox('bottom right', 'medium'), insetBox('top left', 'small')]);
  });
});

describe('moving an inset clip (AS-22)', () => {
  const laid = layout(script, len, clip);
  const byId = new Map(rows(script).map((r) => [r.id, r]));
  const all = insetsOf(laid.blocks, byId, clip, laid.total);

  it('stays in its row when it moves inside it', () => {
    expect(placeInset(laid.blocks, byId, all[0], 2.04)).toEqual([{ id: 'aaaaa', files: rows(script)[0].files, line: 'place on top left small: assets/my presenter.mp4 from 2 s' }]);
  });

  it('goes to the row under it, its Files line with it', () => {
    const [from, to] = placeInset(laid.blocks, byId, all[0], 6.5);
    expect(from).toEqual({ id: 'aaaaa', files: ['assets/leaf.jpg'], line: '' });
    expect(to.id).toBe('bbbbb');
    expect(to.files.at(-1)).toBe('assets/my presenter.mp4 (timeline)');
    expect(to.line).toBe('place on top: assets/face.png from 1 s for 2 s, place on top left small: assets/my presenter.mp4 from 2.5 s');
  });

  it('is added with its Files line, and dropped with it', () => {
    const add = { path: 'assets/new.png', from: 0, for: null, corner: 'bottom right' as const, size: 'medium' as const, id: '', n: -1 };
    expect(placeInset(laid.blocks, byId, add, 4, 'assets/new.png (timeline)')).toEqual([
      { id: 'bbbbb', files: [...rows(script)[1].files, 'assets/new.png (timeline)'], line: 'place on top: assets/face.png from 1 s for 2 s, place on top: assets/new.png' }, // it starts earlier: a part of its own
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
    expect(moved.at(-1)!.line).toBe('place on top: assets/face.png from 2.5 s for 2 s');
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

describe('a clip on top runs on under the next rows, or stops at its row’s end (unification step 1)', () => {
  const rawCut = raw.replace('from 1.5 s top left small', 'from 1.5 s top left small stops');
  it('reads and writes ` stops`, runs on unwritten', () => {
    const c = readChoices('inset assets/a.mp4 from 1 s top left small over run-on stops, inset assets/b.png at 10% 20% size 30% stops');
    expect(c.insets.map((i) => i.stops)).toEqual([true, true]);
    expect(c.insets[0].over).toBe(true);
    expect(writeChoices(c)).toBe('inset assets/a.mp4 from 1 s top left small over run-on stops, inset assets/b.png at 10% 20% size 30% stops');
    expect(readChoices('inset assets/a.mp4').insets[0].stops).toBeUndefined();
  });

  it('cuts at its row’s end when it stops, and the export shows the same', () => {
    const cut = parseScript(rawCut);
    const laid = layout(cut, len, clip);
    const byId = new Map(rows(cut).map((r) => [r.id, r]));
    const [presenter] = insetsOf(laid.blocks, byId, clip, laid.total);
    // Row 1 is 4 s; the 6 s clip starts 1.5 s in: 3.5 s past its row's end, cut there.
    expect([presenter.start, presenter.seconds, presenter.past]).toEqual([1.5, 2.5, 3.5]);
    const p = plan(cut, laid, { ...EDIT, stacked: false, markers: false, captions: false }, undefined, clip);
    const item = p.insets.flat().find((i) => i.start === 1.5);
    expect(item && item.start + item.seconds).toBeCloseTo(4);
    // Running on (the default), its whole length shows, and how far past its row is still known.
    const [whole] = insetsOf(layout(script, len, clip).blocks, new Map(rows(script).map((r) => [r.id, r])), clip, laid.total);
    expect([whole.seconds, whole.past]).toEqual([6, 3.5]);
  });

  it('runs on anyway when it starts at or after its row’s end, so it never vanishes (review)', () => {
    const late = parseScript(raw.replace('from 1.5 s top left small', 'from 5 s top left small stops'));
    const laid = layout(late, len, clip);
    const [presenter] = insetsOf(laid.blocks, new Map(rows(late).map((r) => [r.id, r])), clip, laid.total);
    expect([presenter.start, presenter.seconds, presenter.cut]).toEqual([5, laid.total - 5, 0]); // to the script's end
  });

  it('drops a fitted clip’s end when it stops, never speeds it up (review)', () => {
    const row = rows(parseScript(rawCut))[0];
    const fitted = withInsetEdit(row, 'assets/my presenter.mp4', { ...NO_EDIT, fit: true });
    const cut = parseScript(rawCut.replace('- assets/my presenter.mp4 (timeline)', fitted[1]));
    const laid = layout(cut, len, clip);
    const byId = new Map(rows(cut).map((r) => [r.id, r]));
    const all = insetsOf(laid.blocks, byId, clip, laid.total);
    expect(all[0].cut).toBeCloseTo(3.5);
    expect(insetsAt(all, byId, 2)[0].edit?.slot).toBeCloseTo(6);
    const p = plan(cut, laid, { ...EDIT, stacked: false, markers: false, captions: false }, undefined, clip);
    expect(p.insets.flat().find((i) => i.start === 1.5)?.edit?.slot).toBeCloseTo(6);
  });
});

// Inset cuts (Kiva, 2026-12-17: "the insets don't cut smoothly"): the clips due next are made ready ahead, and a clip
// on show with no frame yet leaves the one before it standing in its place.
describe('inset cuts made ready ahead', () => {
  const laid = layout(script, len, clip);
  const byId = new Map(rows(script).map((r) => [r.id, r]));
  const all = insetsOf(laid.blocks, byId, clip, laid.total);

  it('lists the clips starting within a second and a half, soonest first, each at its start', () => {
    expect(insetsSoon(all, byId, 0).map((n) => n.clip.path)).toEqual(['assets/my presenter.mp4']);
    expect(insetsSoon(all, byId, 0)[0].at).toBe(0);
    expect(insetsSoon(all, byId, 3.6).map((n) => n.clip.path)).toEqual(['assets/face.png']);
    // One already on show is not coming; nothing due within the lead, nothing listed.
    expect(insetsSoon(all, byId, 1.5)).toEqual([]);
    expect(insetsSoon(all, byId, 5)).toEqual([]);
  });

  it('holds the clip before in a place until the one after it there has a frame', () => {
    const [a, b] = all.map((clip) => ({ clip, at: 0, edit: null }));
    const later = { ...b, clip: { ...b.clip, corner: a.clip.corner, size: a.clip.size } }; // b in a's place
    expect(heldOver([a], [later], new Set())).toEqual([a]);
    expect(heldOver([a], [later], new Set([insetKey(later.clip)]))).toEqual([]);
    // In another place, or the same clip still on show: nothing held.
    expect(heldOver([a], [b], new Set())).toEqual([]);
    expect(heldOver([a], [a], new Set())).toEqual([]);
  });
});
