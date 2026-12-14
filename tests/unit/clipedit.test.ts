import { describe, expect, it } from 'vitest';
import { apply, badges, inSlot, speedOf, corners, sourceCrop, turnCrop, turned, turnedSize, unturn, type Crop, type Point, sizeName, snapRect, croppedSize, cropTransform, editIn, editedLength, editText, invert, isPlain, readEdit, readTime, sourceTime, squareToQuad, timeText, withEdit, NO_EDIT, type ClipEdit } from '../../src/lib/clipedit';
import { flatten } from '../../src/lib/warp';
import { parseScript, readFileRef, timelineOnly, type Row } from '../../src/lib/script';
import { clipBars, editedClip, layout, turnOf, turnsIn } from '../../src/lib/timeline';
import { copyParts, partsOf } from '../../src/lib/copyedit';
import { EDIT, plan, toXml } from '../../src/lib/editxml';

const full: ClipEdit = { from: 3, to: 12.5, speed: 2, muted: true, reversed: true, crop: { kind: 'rect', x: 0.15, y: 0.09, w: 0.72, h: 0.82 } };

describe('the edit on a Files line (AS-5)', () => {
  it('writes and reads every part', () => {
    expect(editText(full)).toBe('0:03 to 0:12.5, 2×, muted, reversed, crop 15% 9% 72% 82%');
    expect(readEdit(`assets/drone.mp4 (edit: ${editText(full)})`)).toEqual(full);
    const flat: ClipEdit = { ...NO_EDIT, crop: { kind: 'flat', corners: [[0.25, 0.12], [0.78, 0.21], [0.83, 0.89], [0.18, 0.83]] } };
    expect(editText(flat)).toBe('flatten 25% 12% 78% 21% 83% 89% 18% 83%');
    expect(readEdit(withEdit('assets/a.mp4', flat))).toEqual(flat);
  });

  it('reads a cut with one end, a speed typed with x, and leaves out what it does not understand', () => {
    expect(readEdit('assets/a.mp4 (edit: from 1:02.5, 1.5x, sideways)')).toEqual({ ...NO_EDIT, from: 62.5, speed: 1.5 });
    expect(readEdit('assets/a.mp4 (edit: to 0:04)')).toEqual({ ...NO_EDIT, to: 4 });
    expect(readEdit('assets/a.mp4 (edit: 9×)')!.speed).toBe(9); // uncapped (Kiva, 2026-12-14)
    expect(readEdit('assets/a.mp4 (edit: 5000×)')!.speed).toBe(1000); // only guards: never absurd,
    expect(readEdit('assets/a.mp4 (edit: 0.001×)')!.speed).toBe(0.05); // never near standing still,
    expect(readEdit('assets/a.mp4 (edit: 0×)')!.speed).toBe(1); // never zero
    expect(editText({ ...NO_EDIT, speed: 37.456 })).toBe('37.46×'); // two places,
    expect(editText({ ...NO_EDIT, speed: 0.0667 })).toBe('0.067×'); // two figures under 0.1×
    expect(badges({ ...NO_EDIT, speed: 250 })).toEqual(['250×']);
    expect(readEdit('assets/a.mp4')).toBeNull();
  });

  it('goes after the file, before a credit and the timeline mark, and comes out when plain', () => {
    const line = 'assets/a.mp4 [@okafor] (timeline)';
    const edited = withEdit(line, { ...NO_EDIT, muted: true });
    expect(edited).toBe('assets/a.mp4 (edit: muted) [@okafor] (timeline)');
    expect(readFileRef(edited)).toEqual({ kind: 'path', label: 'a.mp4', target: 'assets/a.mp4' });
    expect(timelineOnly(edited)).toBe(true);
    expect(withEdit(edited, NO_EDIT)).toBe(line);
    expect(isPlain(NO_EDIT)).toBe(true);
    expect(editIn(['assets/b.png', edited], 'assets/a.mp4')).toEqual({ ...NO_EDIT, muted: true });
  });

  it('times: typed and shown', () => {
    expect(readTime('0:03')).toBe(3);
    expect(readTime('12.5')).toBe(12.5);
    expect(readTime('a')).toBeNull();
    expect(timeText(62.25)).toBe('1:02.25');
    expect(timeText(3)).toBe('0:03');
    expect(timeText(12.5)).toBe('0:12.5');
  });

  it('the edited length and which of the file’s moments shows', () => {
    expect(editedLength(full, 20)).toBe(4.75);
    expect(editedLength(null, 20)).toBe(20);
    expect(editedLength({ ...NO_EDIT, to: 30 }, 20)).toBe(20); // a cut past the file's end stops at its end
    expect(sourceTime(full, 20, 0)).toBe(12.5);
    expect(sourceTime(full, 20, 1)).toBe(10.5);
    expect(sourceTime(full, 20, 99)).toBe(3);
    expect(sourceTime({ ...NO_EDIT, from: 2, speed: 0.5 }, 20, 2)).toBe(3);
  });

  it('badges for the tile', () => {
    expect(badges(full)).toEqual(['✂ 0:03–0:12.5', '2×', 'muted', 'reversed', 'cropped']);
    expect(badges({ ...NO_EDIT, from: 2 })).toEqual(['✂ 0:02–end']);
  });
});

describe('crops (AS-5)', () => {
  it('a rectangle snaps to parts of the picture, and says which', () => {
    // the right edge dragged near half way: half the width
    expect(snapRect({ kind: 'rect', x: 0, y: 0, w: 0.49, h: 1 }, 1)).toEqual({ kind: 'rect', x: 0, y: 0, w: 0.5, h: 1 });
    // a corner dragged so the width is near a third from a left edge at 0.2: the size snaps, not only the lines
    const r = snapRect({ kind: 'rect', x: 0.2, y: 0.2, w: 0.34, h: 0.3 }, 2);
    expect(r.w).toBeCloseTo(1 / 3, 9);
    expect(r.y).toBe(0.2);
    expect(sizeName(r)).toBe('⅓ width');
    // the box moved near the middle: its left edge comes to half
    expect(snapRect({ kind: 'rect', x: 0.51, y: 0.3, w: 0.25, h: 0.25 }, -1)).toMatchObject({ x: 0.5, w: 0.25 });
    // far from any part: left as it is
    expect(snapRect({ kind: 'rect', x: 0.1, y: 0.1, w: 0.4, h: 0.4 }, 2)).toEqual({ kind: 'rect', x: 0.1, y: 0.1, w: 0.4, h: 0.4 });
    expect(sizeName({ kind: 'rect', x: 0, y: 0, w: 0.5, h: 0.5 })).toBe('½ width · ½ height');
  });

  it('maps the unit square onto the corners, and back', () => {
    const q: [number, number][] = [[10, 20], [300, 40], [280, 200], [30, 180]];
    const m = squareToQuad(q as never);
    for (const [[u, v], p] of [[[0, 0], q[0]], [[1, 0], q[1]], [[1, 1], q[2]], [[0, 1], q[3]]] as const) {
      const [x, y] = apply(m, u, v);
      expect(x).toBeCloseTo(p[0], 6);
      expect(y).toBeCloseTo(p[1], 6);
    }
    const [u, v] = apply(invert(m), ...apply(m, 0.3, 0.7));
    expect(u).toBeCloseTo(0.3, 6);
    expect(v).toBeCloseTo(0.7, 6);
  });

  it('sizes: a rectangle its part, a flattened one its edges on average', () => {
    expect(croppedSize({ kind: 'rect', x: 0, y: 0, w: 0.5, h: 0.25 }, 1920, 1080)).toEqual({ width: 960, height: 270 });
    expect(croppedSize({ kind: 'flat', corners: [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]] }, 100, 100)).toEqual({ width: 50, height: 50 });
  });

  it('the CSS transform puts a rectangle crop’s corners on the box’s', () => {
    const t = cropTransform({ kind: 'rect', x: 0.25, y: 0.5, w: 0.5, h: 0.5 }, 200, 100, 100, 50);
    // scale 1, moved left 50 and up 50
    expect(t).toBe('matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -50, -50, 0, 1)');
  });

  it('flattens: a tilted quad of one colour comes out filled with it', () => {
    const sw = 20, sh = 20;
    const from = new Uint8ClampedArray(sw * sh * 4);
    // white outside, red inside the square from (5,5) to (15,15)
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const inside = x >= 5 && x < 15 && y >= 5 && y < 15;
      from.set(inside ? [255, 0, 0, 255] : [255, 255, 255, 255], (y * sw + x) * 4);
    }
    const to = new Uint8ClampedArray(8 * 8 * 4);
    flatten(from, sw, sh, [[6, 6], [14, 6], [14, 14], [6, 14]], to, 8, 8);
    for (let i = 0; i < to.length; i += 4) expect([to[i], to[i + 1], to[i + 2]]).toEqual([255, 0, 0]);
  });
});

const source = `# Clip

## 1 <!-- id: aaaaa -->
Dialogue:
One two three.

Files:
- assets/drone.mp4 (edit: 0:02 to 0:10, 2×, crop 10% 10% 80% 80%)

## 2 <!-- id: bbbbb -->
Dialogue:
Four five six.

Files:
- assets/leaf.png
`;

describe('a picture turned and cropped (AS-6)', () => {
  it('writes and reads a turn, before the crop, and badges it', () => {
    const e: ClipEdit = { ...NO_EDIT, turn: 1, crop: { kind: 'rect', x: 0.1, y: 0.2, w: 0.5, h: 0.4 } };
    expect(editText(e)).toBe('turned right, crop 10% 20% 50% 40%');
    expect(readEdit(withEdit('assets/board.jpg', e))).toEqual(e);
    for (const [t, words] of [[2, 'turned upside down'], [3, 'turned left']] as const) {
      expect(editText({ ...NO_EDIT, turn: t })).toBe(words);
      expect(readEdit(`assets/a.jpg (edit: ${words})`)).toEqual({ ...NO_EDIT, turn: t });
    }
    expect(isPlain({ ...NO_EDIT, turn: 3 })).toBe(false);
    expect(badges(e)).toEqual(['turned right', 'cropped']);
  });

  it('turns go round in quarters', () => {
    expect(turned(undefined, 1)).toBe(1);
    expect(turned(3, 1)).toBeUndefined();
    expect(turned(undefined, -1)).toBe(3);
    expect(turnedSize(1, 400, 300)).toEqual({ width: 300, height: 400 });
    expect(turnedSize(2, 400, 300)).toEqual({ width: 400, height: 300 });
  });

  it('a place in the turned picture is found again in the file’s own', () => {
    // Turned right, the file's bottom left corner is the top left; turned left, its top right is.
    expect(unturn(1, [0, 0])).toEqual([0, 1]);
    expect(unturn(3, [0, 0])).toEqual([1, 0]);
    expect(unturn(2, [0.25, 0.1])).toEqual([0.75, 0.9]);
    expect(unturn(undefined, [0.3, 0.4])).toEqual([0.3, 0.4]);
  });

  it('the crop on the file’s own picture: the turn is its corners moved round', () => {
    expect(sourceCrop({ crop: { kind: 'rect', x: 0, y: 0, w: 1, h: 0.5 } })).toEqual({ kind: 'rect', x: 0, y: 0, w: 1, h: 0.5 });
    expect(sourceCrop(null)).toBeUndefined();
    // Turned right, the turned picture's top half is the file's left half, its top left corner the file's bottom left.
    const c = sourceCrop({ turn: 1, crop: { kind: 'rect', x: 0, y: 0, w: 1, h: 0.5 } })!;
    expect(c).toEqual({ kind: 'flat', corners: [[0, 1], [0, 0], [0.5, 0], [0.5, 1]] });
    // Its size on a 400 × 300 file: as wide as the file is tall, half as tall as the file is wide.
    expect(croppedSize(c, 400, 300)).toEqual({ width: 300, height: 200 });
  });

  it('turning keeps a crop on the same part of the picture', () => {
    const r: Crop = { kind: 'rect', x: 0.1, y: 0.2, w: 0.3, h: 0.4 };
    // The same four places on the file (turned, the crop's top left is another of them: compared in any order).
    const sorted = (c: Crop) => (corners(c) as Point[]).map(([x, y]) => [Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const same = (a: Crop, b: Crop) => expect(sorted(a)).toEqual(sorted(b));
    // Turned right then the crop turned: the file's own corners are the same ones.
    same(sourceCrop({ turn: 1, crop: turnCrop(r, 1) })!, r);
    same(sourceCrop({ turn: 3, crop: turnCrop(r, -1) })!, r);
    same(turnCrop(turnCrop(r, 1), -1), r);
    const f: Crop = { kind: 'flat', corners: [[0.2, 0.1], [0.8, 0.15], [0.85, 0.9], [0.1, 0.8]] };
    same(sourceCrop({ turn: 1, crop: turnCrop(f, 1) })!, f);
    same(turnCrop(turnCrop(f, -1), 1), f);
  });
});

describe('the edit on the timeline and in the exports (AS-5)', () => {
  const script = parseScript(source.replace('80% 80%)\n', '80% 80%)\n\nTimeline: clip runs\n'));
  const rowsById = new Map(script.blocks.filter((b): b is Row => b.type === 'row').map((r) => [r.id, r]));
  const len = () => ({ seconds: 2, take: true });
  const clip = (path: string) => (path === 'assets/drone.mp4' ? 20 : undefined);

  it('runs on for its edited length, not the file’s', () => {
    expect(editedClip(rowsById.get('aaaaa')!, 'assets/drone.mp4', clip)).toBe(4);
    const laid = layout(script, len, clip);
    expect(laid.blocks[0].kind === 'row' && laid.blocks[0].shots[0].seconds).toBe(4);
    const bars = clipBars(laid.blocks, () => '', (p, id) => editedClip(rowsById.get(id)!, p, clip));
    expect(bars[0]).toMatchObject({ how: 'runs', end: 4 });
  });

  it('Resolve / Premiere get the in point, a time remap and a crop', () => {
    const laid = layout(script, len, clip);
    const p = plan(script, laid, EDIT);
    const item = p.video[0][0];
    expect(item.edit).toMatchObject({ from: 2, to: 10, speed: 2 });
    const xml = toXml(p, 'Clip', EDIT, { 'drone.mp4': { width: 1920, height: 1080, seconds: 20 } });
    expect(xml).toContain('<start>0</start><end>120</end><in>60</in><out>300</out>'); // in at 2 s (30 fps); its 4 s on the timeline at 2× use 8 s of the file
    expect(xml).toContain('<effectid>timeremap</effectid>');
    expect(xml).toMatch(/<parameterid>speed<\/parameterid><name>speed<\/name><valuemin>-100000<\/valuemin><valuemax>100000<\/valuemax><value>200<\/value>/);
    expect(xml).toMatch(/<parameterid>left<\/parameterid><name>left<\/name><valuemin>0<\/valuemin><valuemax>100<\/valuemax><value>10<\/value>/);
  });

  it('a flattened crop leaves a marker with its corners', () => {
    const flat = parseScript(source.replace('crop 10% 10% 80% 80%', 'flatten 10% 10% 90% 5% 95% 95% 5% 90%'));
    const p = plan(flat, layout(flat, len, clip), EDIT);
    expect(p.markers.some((m) => m.name.includes('flatten drone.mp4') && m.comment.includes('90% 5%'))).toBe(true);
  });
});

describe('a clip fitted to its row (AS-20)', () => {
  const fitted = (more = '') => parseScript(source.replace('2×, crop 10% 10% 80% 80%', 'fit row') + more);
  const rowOf = (s: ReturnType<typeof parseScript>) => s.blocks.find((b): b is Row => b.type === 'row')!;
  const clip = (path: string) => (path === 'assets/drone.mp4' ? 20 : undefined);

  it('is written `fit row` in place of a speed, read back, and badged', () => {
    const e: ClipEdit = { ...NO_EDIT, from: 2, to: 10, speed: 3, fit: true };
    expect(editText(e)).toBe('0:02 to 0:10, fit row');
    expect(readEdit(withEdit('assets/a.mp4', e))).toEqual({ ...NO_EDIT, from: 2, to: 10, fit: true });
    expect(isPlain({ ...NO_EDIT, fit: true })).toBe(false);
    expect(badges(e)).toEqual(['✂ 0:02–0:10', 'fits row']);
    expect(editText({ ...e, slot: 4 })).toBe('0:02 to 0:10, fit row'); // the turn is never written
  });

  it('plays its cut in its turn, faster than 4× or slower than 0.25× too (uncapped), within the guards', () => {
    const e: ClipEdit = { ...NO_EDIT, from: 2, to: 10, fit: true }; // an 8 s cut
    expect(speedOf(inSlot(e, 4), 20)).toBe(2);
    expect(editedLength(inSlot(e, 4), 20)).toBe(4);
    expect(speedOf(inSlot(e, 1), 20)).toBe(8); // past the old 4×
    expect(speedOf(inSlot(e, 64), 20)).toBe(0.125); // under the old 0.25×
    expect(speedOf(inSlot(e, 0.001), 20)).toBe(1000); // too long to fit: as fast as a clip goes
    expect(speedOf(inSlot(e, 1000), 20)).toBe(0.05); // too short to fill: as slow as a clip goes
    expect(speedOf(e, 20)).toBe(1); // no turn known: the speed written
    expect(speedOf(inSlot(e, 4), undefined)).toBe(2); // the file's length unknown: a cut with both ends needs none
    expect(speedOf(inSlot({ ...NO_EDIT, fit: true }, 4), undefined)).toBe(1); // an open end does
    expect(speedOf(inSlot({ ...NO_EDIT, speed: 2 }, 4), 20)).toBe(2); // not fitted: its own speed
    expect(sourceTime(inSlot(e, 4), 20, 1)).toBe(4);
  });

  it('fills its row on the timeline, follows a new take, and fits it past the old 4×', () => {
    const s = fitted();
    const at = (seconds: number, script = s) => layout(script, () => ({ seconds, take: true }), clip);
    expect(editedClip(rowOf(s), 'assets/drone.mp4', clip, 2)).toBe(2);
    const two = at(2).blocks[0];
    expect(two.kind === 'row' && two.shots[0].seconds).toBe(2);
    expect(two.seconds).toBe(2);
    const six = at(6).blocks[0]; // a longer take: slowed to fill it
    expect(six.kind === 'row' && six.shots[0].seconds).toBe(6);
    const runs = parseScript(source.replace('2×, crop 10% 10% 80% 80%)\n', 'fit row)\n\nTimeline: clip runs\n'));
    const one = at(1, runs).blocks[0]; // 8 s at 8× is 1 s: fits the 1 s row (it ran on past it when 4× was the most)
    expect(one.kind === 'row' && one.shots[0].seconds).toBe(1);
    expect(turnOf(one, 'assets/drone.mp4')).toBe(1);
    expect(turnsIn(rowOf(s), { seconds: 3, take: true }).get('assets/drone.mp4')).toBe(3);
  });

  it('Resolve / Premiere get the speed worked out for its turn', () => {
    const s = fitted();
    const p = plan(s, layout(s, () => ({ seconds: 2, take: true }), clip), EDIT);
    expect(p.video[0][0].edit).toMatchObject({ fit: true, slot: 2 });
    const xml = toXml(p, 'Clip', EDIT, { 'drone.mp4': { width: 1920, height: 1080, seconds: 20 } });
    expect(xml).toContain('<in>60</in><out>300</out>'); // 2 s on the timeline use the whole 8 s cut
    expect(xml).toMatch(/<parameterid>speed<\/parameterid><name>speed<\/name><valuemin>-100000<\/valuemin><valuemax>100000<\/valuemax><value>400<\/value>/);
  });

  it('is copied to another video as its speed', () => {
    const from: ClipEdit = { ...NO_EDIT, fit: true };
    expect(partsOf(from)).toEqual([{ part: 'speed', label: 'Speed', value: 'fits its row', ticked: true }]);
    expect(copyParts({ ...NO_EDIT, speed: 2 }, from, ['speed']).fit).toBe(true);
    expect(copyParts({ ...NO_EDIT, fit: true }, { ...NO_EDIT, speed: 2 }, ['speed'])).toMatchObject({ speed: 2, fit: undefined });
  });
});

describe('a picture’s turn and crop in the exports (AS-6)', () => {
  const pics = (files: string, timeline = '') => parseScript(`# Clip\n\n## 1 <!-- id: aaaaa -->\nDialogue:\nLook.\n\nFiles:\n${files}\n${timeline}`);
  const len = () => ({ seconds: 2, take: false });
  const none = () => undefined;

  it('goes into Resolve / Premiere drawn so, as name-edited.png, with no crop filter', () => {
    const s = pics('- assets/board.jpg (edit: turned right, crop 10% 10% 80% 80%)\n- assets/plain.jpg');
    const p = plan(s, layout(s, len, none), EDIT);
    expect([...p.media]).toEqual([
      ['board-edited.png', { kind: 'png', path: 'assets/board.jpg', edit: { ...NO_EDIT, turn: 1, crop: { kind: 'rect', x: 0.1, y: 0.1, w: 0.8, h: 0.8 } } }],
      ['plain.jpg', { kind: 'copy', path: 'assets/plain.jpg', video: false }],
    ]);
    expect(p.video[0][0].edit).toBeUndefined(); // the clip itself is a plain still
    expect(toXml(p, 'Clip', EDIT)).not.toContain('<effectid>crop</effectid>');
  });

  it('a collage’s pictures carry their turns and crops', () => {
    const s = pics('- assets/a.jpg (edit: turned left)\n- assets/b.jpg', 'Timeline: collage\n');
    const p = plan(s, layout(s, len, none), EDIT);
    expect([...p.media.values()][0]).toEqual({ kind: 'collage', paths: ['assets/a.jpg', 'assets/b.jpg'], edits: [{ ...NO_EDIT, turn: 3 }, null] });
  });
});

