// A video's or picture's edit (AS-5): cut, speed, mute, reverse and crop, kept on its Files line in script.md as
// `- assets/drone.mp4 (edit: 0:03 to 0:12.5, 2×, muted, reversed, crop 15% 9% 72% 82%)`. The file itself is never
// changed: everything that shows or exports the file follows the edit. Plain TypeScript (e2e specs import it).

import { fileOption, readFileRef, setFileOption } from './fileline';
import { readUpright, readView, uprightText, viewText, type SplatView, type Vec3 } from './splatview';

export type Point = [number, number]; // a place in the picture, as fractions of its width and height
export type Crop =
  | { kind: 'rect'; x: number; y: number; w: number; h: number } // left, top, width, height
  | { kind: 'flat'; corners: [Point, Point, Point, Point] }; // top left, top right, bottom right, bottom left
// A picture's turn (AS-6): quarter turns to the right. A crop is placed on the picture as turned.
export type Turn = 1 | 2 | 3;
// `view` (GS-1): a Gaussian splat's camera, `view turn 34° tilt 18° away 5.2 at 0 1 0` (lib/splatview.ts); `end`
// (GS-2): where it moves to over the splat's turn in the row, `moving to turn 70° …`, written only with a `view`.
// `fit` (AS-20): the speed fits the clip to its turn on the timeline (`fit row` on the line); `slot` is that turn's
// seconds, handed in by whoever knows it (`inSlot`), never written. `speedOf` gives the speed it plays at.
// `fitTurn` (unification step 4, Kiva's pick 2026-12-16): a clip on top fitted to its turn in its place, to the next
// clip there or its row's end (`fit turn`; the length is lib/timeline.ts `insetsOf`'s). `fit` is set with it.
// `repeats` (AS-21): a video shorter than its turn plays its cut again and again till the turn ends (`looped`), in
// place of holding its last frame; the turn's length is the timeline's, as ever, never this.
export type ClipEdit = { from?: number; to?: number; speed: number; fit?: boolean; fitTurn?: boolean; slot?: number; repeats?: boolean; muted: boolean; reversed: boolean; crop?: Crop; turn?: Turn; view?: SplatView; end?: SplatView };
const TURNS: Record<Turn, string> = { 1: 'turned right', 2: 'turned upside down', 3: 'turned left' };

export const NO_EDIT: ClipEdit = { speed: 1, muted: false, reversed: false };
// A clip's speeds (Kiva, 2026-12-14: "uncap the speed"; was 0.25× to 4×): only guards, so a speed is never zero,
// negative or absurd. Past what a browser plays (lib/media.ts `playable`), the players step the picture instead.
export const SPEEDS = { min: 0.05, max: 1000 };
// A speed as written: two places, or two figures under 0.1× (0.05×, 0.067×), so a slow one isn't rounded far off.
export const roundSpeed = (s: number): number => (s < 0.1 ? Number(s.toPrecision(2)) : Math.round(s * 100) / 100);
const FIT = 'fit row', FIT_TURN = 'fit turn', REPEATS = 'repeats';

export const isPlain = (e: ClipEdit): boolean =>
  e.from === undefined && e.to === undefined && e.speed === 1 && !e.fit && !e.repeats && !e.muted && !e.reversed && !e.crop && !e.turn && !e.view && !e.end;

// The cut's length in the file (`raw` seconds long).
export function cutLength(e: ClipEdit | null, raw: number): number {
  return Math.max(0, Math.min(e?.to ?? raw, raw) - Math.min(e?.from ?? 0, raw));
}

// The speed that plays the cut in `seconds`, kept to the speeds a clip can have (AS-20: past them it plays at the
// nearest, and the row's run-on rule or its last frame covers the rest).
export function speedFor(cut: number, seconds: number): number {
  return Math.min(SPEEDS.max, Math.max(SPEEDS.min, cut / seconds));
}

// The speed the clip plays at: a fitted one's worked out from its turn (AS-20), else the one written. The file's
// length (`raw`) is needed only for a cut with an open end.
export function speedOf(e: ClipEdit | null, raw: number | undefined): number {
  if (!e) return 1;
  if (!e.fit || !e.slot) return e.speed;
  const known = raw !== undefined && Number.isFinite(raw) && raw > 0;
  const cut = known ? cutLength(e, raw) : e.from !== undefined && e.to !== undefined ? e.to - e.from : 0;
  return cut > 0 ? speedFor(cut, e.slot) : e.speed;
}

// The edit with its turn's seconds, when it fits the clip to them (AS-20); any other is handed back as it is.
export function inSlot<T extends ClipEdit | null | undefined>(e: T, seconds: number | undefined): T {
  return (e?.fit || e?.end) && seconds && seconds > 0 ? { ...e, slot: seconds } : e; // a splat's move (GS-2) glides over its turn
}

// "0:03", "1:02.5", "12.5" (seconds) → seconds; null if it isn't a time.
export function readTime(text: string): number | null {
  const m = text.trim().match(/^(?:(\d+):)?(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const s = Number(m[1] ?? 0) * 60 + Number(m[2]);
  return Number.isFinite(s) ? s : null;
}

// Seconds → "0:03", "0:12.5", "1:02.25": to the hundredth, without trailing zeros.
export function timeText(seconds: number): string {
  const r = Math.round(Math.max(0, seconds) * 100) / 100;
  const m = Math.floor(r / 60);
  const s = Math.round((r - m * 60) * 100) / 100;
  const whole = Math.floor(s);
  const frac = Math.round((s - whole) * 100);
  const tail = frac ? `.${String(frac).padStart(2, '0').replace(/0$/, '')}` : '';
  return `${m}:${String(whole).padStart(2, '0')}${tail}`;
}

const pct = (n: number) => `${Math.round(n * 1000) / 10}%`;
const unpct = (s: string) => {
  const m = s.match(/^(-?\d+(?:\.\d+)?)%$/);
  return m ? Math.min(1, Math.max(0, Number(m[1]) / 100)) : null;
};

// The edit's words, as they go in the line's brackets ("" for no edit).
export function editText(e: ClipEdit): string {
  const parts: string[] = [];
  if (e.from !== undefined && e.to !== undefined) parts.push(`${timeText(e.from)} to ${timeText(e.to)}`);
  else if (e.from !== undefined) parts.push(`from ${timeText(e.from)}`);
  else if (e.to !== undefined) parts.push(`to ${timeText(e.to)}`);
  if (e.fit) parts.push(e.fitTurn ? FIT_TURN : FIT);
  else if (e.speed !== 1) parts.push(`${roundSpeed(e.speed)}×`);
  if (e.repeats) parts.push(REPEATS);
  if (e.muted) parts.push('muted');
  if (e.reversed) parts.push('reversed');
  if (e.turn) parts.push(TURNS[e.turn]);
  if (e.crop?.kind === 'rect') parts.push(`crop ${[e.crop.x, e.crop.y, e.crop.w, e.crop.h].map(pct).join(' ')}`);
  if (e.crop?.kind === 'flat') parts.push(`flatten ${e.crop.corners.flat().map(pct).join(' ')}`);
  if (e.view) parts.push(`view ${viewText(e.view)}`);
  if (e.view && e.end) parts.push(`moving to ${viewText(e.end)}`);
  if (e.view?.upright) parts.push(`upright ${uprightText(e.view.upright)}`);
  return parts.join(', ');
}

// The edit on a Files line, or null. A part the app doesn't understand is left out of what it reads.
export function readEdit(line: string): ClipEdit | null {
  const text = fileOption(line, 'edit');
  if (text === null) return null;
  const e: ClipEdit = { ...NO_EDIT };
  let up: Vec3 | null = null; // GS-4: one frame for the start and end views
  for (const raw of text.split(',')) {
    const part = raw.trim();
    let g: RegExpMatchArray | null;
    if ((g = part.match(/^(\S+) to (\S+)$/))) {
      const [a, b] = [readTime(g[1]), readTime(g[2])];
      if (a !== null && b !== null && b > a) [e.from, e.to] = [a, b];
    } else if ((g = part.match(/^from (\S+)$/))) e.from = readTime(g[1]) ?? undefined;
    else if ((g = part.match(/^to (\S+)$/))) e.to = readTime(g[1]) ?? undefined;
    else if ((g = part.match(/^(\d+(?:\.\d+)?)\s*[×x]$/i))) e.speed = Math.min(SPEEDS.max, Math.max(SPEEDS.min, Number(g[1]) || 1));
    else if (part === FIT) e.fit = true;
    else if (part === FIT_TURN) [e.fit, e.fitTurn] = [true, true];
    else if (part === REPEATS) e.repeats = true;
    else if (part === 'muted') e.muted = true;
    else if (part === 'reversed') e.reversed = true;
    else if ((g = part.match(/^view (.+)$/))) e.view = readView(g[1]) ?? undefined;
    else if ((g = part.match(/^moving to (.+)$/))) e.end = readView(g[1]) ?? undefined;
    else if ((g = part.match(/^upright (.+)$/))) up = readUpright(g[1]);
    else if (Object.values(TURNS).includes(part)) e.turn = Number(Object.entries(TURNS).find(([, t]) => t === part)![0]) as Turn;
    else if ((g = part.match(/^crop (.+)$/))) {
      const n = g[1].split(/\s+/).map(unpct);
      if (n.length === 4 && n.every((v) => v !== null) && n[2]! > 0 && n[3]! > 0) e.crop = { kind: 'rect', x: n[0]!, y: n[1]!, w: Math.min(n[2]!, 1 - n[0]!), h: Math.min(n[3]!, 1 - n[1]!) };
    } else if ((g = part.match(/^flatten (.+)$/))) {
      const n = g[1].split(/\s+/).map(unpct);
      if (n.length === 8 && n.every((v) => v !== null)) {
        const p = (i: number): Point => [n[i * 2]!, n[i * 2 + 1]!];
        e.crop = { kind: 'flat', corners: [p(0), p(1), p(2), p(3)] };
      }
    }
  }
  if (up && e.view) {
    e.view.upright = up;
    if (e.end) e.end.upright = up;
  }
  return e;
}

// The line with this edit (none: its brackets taken out). The edit goes right after the file, before a credit
// (AP-8) and " (timeline)" (SB-1).
export function withEdit(line: string, e: ClipEdit | null): string {
  return setFileOption(line, 'edit', (e && !isPlain(e) && editText(e)) || null);
}

// How long the edited clip plays, from the file's own length.
export function editedLength(e: ClipEdit | null, raw: number): number {
  return e ? cutLength(e, raw) / speedOf(e, raw) : raw;
}

export const MIN_LOOP = 0.04; // a cut shorter than this (about a frame) never repeats: it would only flicker
// AS-21: `t` seconds into a clip's turn, how far into its cut it is: the same for a clip that plays once (past its
// end it holds the last frame); taken round the cut again and again for one that `repeats`.
export function looped(e: ClipEdit | null | undefined, raw: number, t: number): number {
  const once = e?.repeats ? editedLength(e, raw) : 0;
  return once > MIN_LOOP && t >= once ? t % once : t;
}

// The time in the file shown `t` seconds into the edited clip (at 1×): forwards from the cut's start, or
// backwards from its end.
export function sourceTime(e: ClipEdit | null, raw: number, t: number): number {
  if (!e) return Math.min(Math.max(0, t), raw);
  const from = Math.min(e.from ?? 0, raw);
  const to = Math.min(e.to ?? raw, raw);
  const at = Math.min(Math.max(0, t * speedOf(e, raw)), to - from);
  return e.reversed ? to - at : from + at;
}

// The edit of the file `path` among a row's Files lines (the first line naming it), or null.
export function editIn(files: string[], path: string): ClipEdit | null {
  for (const line of files) if (readFileRef(line).target === path) return readEdit(line);
  return null;
}

// The few words a tile shows once a file is edited: "✂ 0:03–0:12.5", "2×", "muted", "reversed", "cropped".
export function badges(e: ClipEdit | null): string[] {
  if (!e) return [];
  const out: string[] = [];
  if (e.from !== undefined || e.to !== undefined) out.push(`✂ ${timeText(e.from ?? 0)}–${e.to === undefined ? 'end' : timeText(e.to)}`);
  if (e.fit) out.push(e.fitTurn ? 'fits its turn' : 'fits row');
  else if (e.speed !== 1) out.push(`${roundSpeed(e.speed)}×`);
  if (e.repeats) out.push(REPEATS);
  if (e.muted) out.push('muted');
  if (e.reversed) out.push('reversed');
  if (e.turn) out.push(TURNS[e.turn]);
  if (e.crop) out.push(e.crop.kind === 'flat' ? 'flattened' : 'cropped');
  return out;
}

// The crop's corners (top left, top right, bottom right, bottom left), as fractions.
export function corners(c: Crop): [Point, Point, Point, Point] {
  if (c.kind === 'flat') return c.corners;
  return [[c.x, c.y], [c.x + c.w, c.y], [c.x + c.w, c.y + c.h], [c.x, c.y + c.h]];
}

// Turning a picture (AS-6). `unturn`: a place in the turned picture (fractions) → the same place in the file's own.
export function unturn(turn: Turn | undefined, [u, v]: Point): Point {
  if (turn === 1) return [v, 1 - u];
  if (turn === 2) return [1 - u, 1 - v];
  if (turn === 3) return [1 - v, u];
  return [u, v];
}
// The picture's size once turned.
export const turnedSize = (turn: Turn | undefined, width: number, height: number) =>
  turn === 1 || turn === 3 ? { width: height, height: width } : { width, height };
// The crop on the file's own picture, the turn taken in: unturned, a turn is a crop whose corners have moved round, so
// everything that draws a crop (the tile, the preview, the exports) draws a turn with it. Undefined: the whole picture.
export function sourceCrop(e: Pick<ClipEdit, 'crop' | 'turn'> | null | undefined): Crop | undefined {
  if (!e?.turn) return e?.crop;
  const q = corners(e.crop ?? { kind: 'rect', x: 0, y: 0, w: 1, h: 1 }).map((p) => unturn(e.turn, p));
  return { kind: 'flat', corners: q as [Point, Point, Point, Point] };
}
// The crop kept on the same part of the picture when it is turned a quarter to the right (1) or left (-1).
export function turnCrop(c: Crop, d: 1 | -1): Crop {
  if (c.kind === 'rect') return d > 0 ? { kind: 'rect', x: 1 - (c.y + c.h), y: c.x, w: c.h, h: c.w } : { kind: 'rect', x: c.y, y: 1 - (c.x + c.w), w: c.h, h: c.w };
  const m = ([u, v]: Point): Point => (d > 0 ? [1 - v, u] : [v, 1 - u]);
  const [a, b, cc, e] = c.corners.map(m);
  return { kind: 'flat', corners: d > 0 ? [e, a, b, cc] : [b, cc, e, a] };
}
// The turn after one more quarter to the right (1) or left (-1).
export const turned = (t: Turn | undefined, d: 1 | -1): Turn | undefined => (((((t ?? 0) + d) % 4) + 4) % 4 || undefined) as Turn | undefined;

// The cropped picture's size in pixels, from the whole picture's: a flattened one is as wide as its top and bottom
// edges on average, and as tall as its sides.
export function croppedSize(c: Crop | undefined, width: number, height: number): { width: number; height: number } {
  if (!c) return { width, height };
  if (c.kind === 'rect') return { width: Math.max(1, c.w * width), height: Math.max(1, c.h * height) };
  const [a, b, d, e] = c.corners.map(([x, y]) => [x * width, y * height]);
  const len = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  return { width: Math.max(1, (len(a, b) + len(e, d)) / 2), height: Math.max(1, (len(a, e) + len(b, d)) / 2) };
}

// A 3 × 3 projective map, row by row.
type Matrix = [number, number, number, number, number, number, number, number, number];

// The map from the unit square ((0,0) (1,0) (1,1) (0,1)) onto the four points, in order (Heckbert's square to quad).
export function squareToQuad(q: [Point, Point, Point, Point]): Matrix {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let g = 0, h = 0;
  if (Math.abs(dx3) > 1e-12 || Math.abs(dy3) > 1e-12) {
    const den = dx1 * dy2 - dx2 * dy1 || 1e-12;
    g = (dx3 * dy2 - dx2 * dy3) / den;
    h = (dx1 * dy3 - dx3 * dy1) / den;
  }
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}

export function apply(m: Matrix, x: number, y: number): Point {
  const w = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w];
}

export function invert(m: Matrix): Matrix {
  const [a, b, c, d, e, f, g, h, i] = m;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C || 1e-12;
  return [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, B / det, (a * i - c * g) / det, -(a * f - c * d) / det, C / det, -(a * h - b * g) / det, (a * e - b * d) / det];
}

// The CSS transform that puts a picture drawn `width` × `height` px (transform-origin 0 0) so its crop fills a box of
// `boxW` × `boxH` px: the crop's corners land on the box's corners.
export function cropTransform(c: Crop, width: number, height: number, boxW: number, boxH: number): string {
  const quad = corners(c).map(([x, y]) => [x * width, y * height]) as [Point, Point, Point, Point];
  const toBox = invert(squareToQuad(quad)); // picture px → unit square
  const [a, b, cc, d, e, f, g, h, i] = toBox;
  const m: Matrix = [a * boxW, b * boxW, cc * boxW, d * boxH, e * boxH, f * boxH, g, h, i];
  const n = (v: number) => Number(v.toPrecision(10));
  return `matrix3d(${[m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, m[8]].map(n).join(', ')})`;
}

// Snapping a rectangle crop (the user, 2026-12-07: "snap to sizes of the image like 1/2 width or 1/2 height to help
// make better collages"): a dragged edge comes to a quarter, third or half of the picture, and a dragged corner's
// width and height to a quarter, third, half, two thirds or three quarters of the picture's, within `near`.
export const PARTS: [number, string][] = [[1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'], [1, 'full']];
const LINES = [0, ...PARTS.map(([f]) => f)];
type Rect = Extract<Crop, { kind: 'rect' }>;

// The nearest of `candidates` to `v` within `near`, or v.
function nearest(v: number, candidates: number[], near: number): number {
  let best = v, gap = near;
  for (const c of candidates) if (Math.abs(c - v) < gap) [best, gap] = [c, Math.abs(c - v)];
  return best;
}

// One axis: the moved edge (`lo` or `hi`; both when the box moves) snapped, the other kept.
function snapAxis(lo: number, hi: number, moved: 'lo' | 'hi' | 'both', near: number): [number, number] {
  const size = hi - lo;
  if (moved === 'both') {
    const a = nearest(lo, LINES, near), b = nearest(hi, LINES, near);
    if (a !== lo && (b === hi || Math.abs(a - lo) <= Math.abs(b - hi))) return [a, a + size];
    if (b !== hi) return [b - size, b];
    return [lo, hi];
  }
  const edge = moved === 'lo' ? lo : hi;
  const fixed = moved === 'lo' ? hi : lo;
  const sizes = PARTS.map(([f]) => (moved === 'lo' ? fixed - f : fixed + f)).filter((e) => e >= -1e-9 && e <= 1 + 1e-9);
  const snapped = nearest(edge, [...LINES, ...sizes], near);
  return moved === 'lo' ? [snapped, hi] : [lo, snapped];
}

// The rectangle snapped after corner `corner` (0 top left, clockwise; -1: the whole box) was dragged.
export function snapRect(r: Rect, corner: number, near = 0.015): Rect {
  const h: 'lo' | 'hi' | 'both' = corner < 0 ? 'both' : corner === 0 || corner === 3 ? 'lo' : 'hi';
  const v: 'lo' | 'hi' | 'both' = corner < 0 ? 'both' : corner === 0 || corner === 1 ? 'lo' : 'hi';
  const [l, rr] = snapAxis(r.x, r.x + r.w, h, near);
  const [t, b] = snapAxis(r.y, r.y + r.h, v, near);
  return { kind: 'rect', x: l, y: t, w: rr - l, h: b - t };
}

// "½ width · ⅓ height": the parts of the picture a rectangle's size matches, for the stage's label.
export function sizeName(r: Rect): string {
  const name = (n: number) => PARTS.find(([f]) => Math.abs(f - n) < 1e-6)?.[1];
  const w = name(r.w), h = name(r.h);
  return [w && `${w} width`, h && `${h} height`].filter(Boolean).join(' · ');
}
