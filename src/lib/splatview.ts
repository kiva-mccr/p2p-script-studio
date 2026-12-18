// Where the camera looks at a Gaussian splat from (GS-1): turned round it and tilted over it, so far away, looking
// at one point. Kept in a splat's edit on its Files line (lib/clipedit.ts): `view turn 34° tilt 18° away 5.2 at 0 1 0`.
// Plain TypeScript, no three.js: the line's reader and the tests need none of it.

export type Vec3 = [number, number, number];
// `upright` (GS-4): the splat's own frame, quarter turns about x, y and z in that order (a capture on its side or upside
// down in its file): the camera turns, tilts and stands up in that frame. None: the file's own. One frame for a
// splat's start and end views: written once on the line (`upright x 180°`, lib/clipedit.ts), never in a view's words.
export type SplatView = { turn: number; tilt: number; away: number; at: Vec3; upright?: Vec3 };

// The steepest tilt: straight over the top the camera's up is lost.
const TILT = 89;
// The camera's field of view, up and down, in degrees (as the mock-up's stage).
export const FOV = 50;

const round = (n: number, places: number) => {
  const k = 10 ** places;
  return Math.round(n * k) / k + 0; // + 0: never -0
};
// A distance as written: three places, or four figures for a tiny splat.
const len = (n: number) => (Math.abs(n) < 0.1 && n !== 0 ? Number(n.toPrecision(4)) : round(n, 3));
// A turn kept over -180° and up to 180° (half a turn either way is written 180°).
export const wrap = (deg: number) => 180 - ((((180 - deg) % 360) + 360) % 360);

/** The view tidied: turn wrapped, tilt kept off the poles, distance above 0, numbers rounded as written. */
function tidyView(v: SplatView): SplatView {
  return {
    turn: round(wrap(v.turn), 1),
    tilt: round(Math.max(-TILT, Math.min(TILT, v.tilt)), 1),
    away: len(Math.max(1e-4, v.away)),
    at: v.at.map((n) => round(n, 3)) as Vec3,
    ...(v.upright && v.upright.some(Boolean) ? { upright: v.upright } : {}),
  };
}

// GS-4: a frame made of quarter turns, as a 3 × 3 matrix of whole numbers (exact: no drift after many turns).
type M = number[][];
const quarter = (axis: number, deg: number): M => {
  const n = ((Math.round(deg / 90) % 4) + 4) % 4, c = [1, 0, -1, 0][n], s = [0, 1, 0, -1][n];
  const [i, j] = [[1, 2], [2, 0], [0, 1]][axis]; // the plane it turns
  const m = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  [m[i][i], m[i][j], m[j][i], m[j][j]] = [c, -s, s, c];
  return m;
};
const times = (a: M, b: M): M => a.map((r) => [0, 1, 2].map((j) => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
const frameOf = (u: Vec3 | undefined): M => (u ? times(quarter(2, u[2]), times(quarter(1, u[1]), quarter(0, u[0]))) : quarter(0, 0));
const turned = (m: M, v: Vec3): Vec3 => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as Vec3;
const QUARTERS = [0, 90, 180, 270].flatMap((x) => [0, 90, 180, 270].flatMap((y) => [0, 90, 180, 270].map((z) => [x, y, z] as Vec3)))
  .sort((a, b) => a.filter(Boolean).length - b.filter(Boolean).length); // the fewest turns first

/** GS-4: the frame turned a further quarter turn (`deg` -90 or 90) about the file's `axis` (0 x, 1 y, 2 z), in its
 * fewest words. */
export function turnedOver(u: Vec3 | undefined, axis: 0 | 1 | 2, deg = 90): Vec3 | undefined {
  const m = times(quarter(axis, deg), frameOf(u)), key = JSON.stringify(m);
  const best = QUARTERS.find((q) => JSON.stringify(frameOf(q)) === key)!;
  return best.some(Boolean) ? best : undefined;
}

/** GS-4: the view's frame turned as the screen shows it: `tip` about the screen's side-to-side line (the top comes
 * toward you), `roll` about the line from you into the screen, `spin` about the screen's up. Each is the file's axis
 * nearest that line, so the button does what it says however the camera stands (review). */
export function overOnScreen(v: SplatView, how: 'tip' | 'roll' | 'spin'): Vec3 | undefined {
  const e = eye(v), up = upOf(v);
  const f = [v.at[0] - e[0], v.at[1] - e[1], v.at[2] - e[2]];
  const right = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]];
  const line = how === 'tip' ? right : how === 'roll' ? f : up;
  const axis = [0, 1, 2].reduce((a, i) => (Math.abs(line[i]) > Math.abs(line[a]) ? i : a), 0) as 0 | 1 | 2;
  return turnedOver(v.upright, axis, line[axis] < 0 ? -90 : 90);
}

/** Which way is up for the camera in this view's frame. */
export const upOf = (v: SplatView): Vec3 => turned(frameOf(v.upright), [0, 1, 0]);

/** The view's words on the line, after `view `. */
export function viewText(v: SplatView): string {
  const t = tidyView(v);
  return `turn ${t.turn}° tilt ${t.tilt}° away ${t.away} at ${t.at.join(' ')}`;
}

const NUM = String.raw`(-?\d+(?:\.\d+)?(?:e-?\d+)?)`;
const VIEW = new RegExp(`^turn ${NUM}°? tilt ${NUM}°? away ${NUM} at ${NUM} ${NUM} ${NUM}$`);

/** A view from its words, or null when they aren't one. */
export function readView(text: string): SplatView | null {
  const m = VIEW.exec(text.trim().replace(/\s+/g, ' '));
  if (!m) return null;
  const n = m.slice(1).map(Number);
  if (!n.every(Number.isFinite) || n[2] <= 0) return null;
  return tidyView({ turn: n[0], tilt: n[1], away: n[2], at: [n[3], n[4], n[5]] });
}

/** GS-4: a frame's words on the line, after `upright ` (`x 180° z 90°`). */
export const uprightText = (u: Vec3) => u.flatMap((d, i) => (d ? [`${'xyz'[i]} ${d}°`] : [])).join(' ');

/** A frame from its words, or null when they aren't one (quarter turns only). */
export function readUpright(text: string): Vec3 | null {
  const parts = text.trim().split(/\s+/);
  if (!parts.length || parts.length % 2) return null;
  const u: Vec3 = [0, 0, 0];
  for (let i = 0; i < parts.length; i += 2) {
    const axis = 'xyz'.indexOf(parts[i]), deg = Number(parts[i + 1].replace(/°$/, ''));
    if (axis < 0 || ![0, 90, 180, 270].includes(deg)) return null;
    u[axis] = deg;
  }
  return u.some(Boolean) ? u : null;
}

export const sameView = (a: SplatView | undefined, b: SplatView | undefined) => !a || !b ? a === b : viewText(a) === viewText(b);

/** Where the camera stands for this view (it looks at `at`, up its frame's up: `upOf`). */
export function eye(v: SplatView): Vec3 {
  const t = (v.turn * Math.PI) / 180, p = (v.tilt * Math.PI) / 180;
  const o = turned(frameOf(v.upright), [v.away * Math.sin(t) * Math.cos(p), v.away * Math.sin(p), v.away * Math.cos(t) * Math.cos(p)]);
  return [v.at[0] + o[0], v.at[1] + o[1], v.at[2] + o[2]];
}

/** The view a splat opens with when none is kept: from in front and a little above, far enough to see all of it.
 * `centre` and `radius` are its splats' middle and half their spread. */
export function firstView(centre: Vec3, radius: number): SplatView {
  const away = (radius / Math.sin(((FOV / 2) * Math.PI) / 180)) * 0.9;
  return tidyView({ turn: 0, tilt: 15, away: away > 0 ? away : 1, at: centre });
}

/** The view after a drag of `dx`, `dy` px on a stage `height` px tall: half a turn across the stage's height. */
export function dragged(v: SplatView, dx: number, dy: number, height: number): SplatView {
  const k = 180 / Math.max(1, height);
  return tidyView({ ...v, turn: v.turn - dx * k, tilt: v.tilt + dy * k });
}

/** The view brought nearer (`steps` > 0) or further: each step a tenth of the way. */
export function zoomed(v: SplatView, steps: number): SplatView {
  return tidyView({ ...v, away: v.away * 0.9 ** steps });
}

/** GS-2: where a camera move is `t` of the way (0 to 1) from `start` to `end`: eased in and out (as the mock-up), the
 * turn the short way round. */
export function viewBetween(start: SplatView, end: SplatView, t: number): SplatView {
  const k = Math.min(1, Math.max(0, t)), e = k * k * (3 - 2 * k);
  const mix = (a: number, b: number) => a + (b - a) * e;
  return {
    turn: start.turn + wrap(end.turn - start.turn) * e,
    tilt: mix(start.tilt, end.tilt),
    away: start.away * (end.away / start.away) ** e, // a push in slows as it nears, as a dolly does
    at: [mix(start.at[0], end.at[0]), mix(start.at[1], end.at[1]), mix(start.at[2], end.at[2])],
    ...(start.upright ? { upright: start.upright } : {}), // one frame for both (GS-4 turns them together)
  };
}

/** GS-2: the mock-up's ready-made moves, each an end view from `start`. */
export const MOVES = {
  'Turn around it': (v: SplatView) => tidyView({ ...v, turn: v.turn + 90 }),
  'Push in': (v: SplatView) => tidyView({ ...v, away: v.away * 0.55 }),
  'Rise over it': (v: SplatView) => tidyView({ ...v, tilt: Math.min(TILT, v.tilt + 40), away: v.away * 1.1 }),
} as const;
