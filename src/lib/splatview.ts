// Where the camera looks at a Gaussian splat from (GS-1): turned round it and tilted over it, so far away, looking
// at one point. Kept in a splat's edit on its Files line (lib/clipedit.ts): `view turn 34° tilt 18° away 5.2 at 0 1 0`.
// Plain TypeScript, no three.js: the line's reader and the tests need none of it.

export type Vec3 = [number, number, number];
export type SplatView = { turn: number; tilt: number; away: number; at: Vec3 };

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
  };
}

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

export const sameView = (a: SplatView | undefined, b: SplatView | undefined) => !a || !b ? a === b : viewText(a) === viewText(b);

/** Where the camera stands for this view (it looks at `at`, up the world's up). */
export function eye(v: SplatView): Vec3 {
  const t = (v.turn * Math.PI) / 180, p = (v.tilt * Math.PI) / 180;
  return [v.at[0] + v.away * Math.sin(t) * Math.cos(p), v.at[1] + v.away * Math.sin(p), v.at[2] + v.away * Math.cos(t) * Math.cos(p)];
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
  };
}

/** GS-2: the mock-up's ready-made moves, each an end view from `start`. */
export const MOVES = {
  'Turn around it': (v: SplatView) => tidyView({ ...v, turn: v.turn + 90 }),
  'Push in': (v: SplatView) => tidyView({ ...v, away: v.away * 0.55 }),
  'Rise over it': (v: SplatView) => tidyView({ ...v, tilt: Math.min(TILT, v.tilt + 40), away: v.away * 1.1 }),
} as const;
