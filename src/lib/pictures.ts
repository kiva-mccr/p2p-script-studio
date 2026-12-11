// Picture sensors (PB-17; Kiva, 2026-12-10: "sensors that check if unexpected behavior happens on a pixel vs. time
// for a type of content"). The speed sensors time the code; these watch the picture itself. While they are on, the
// timeline's stage (lib/shotstage.ts) hands over a tiny copy of what it drew, every drawing, and `tracer` turns that
// run of pictures into readings: a picture that stood still while a video should move, a black one, how long a cut
// took to change the pixels, and the pace of a moving picture. Numbers only: no picture is kept.

import { sample, sensors, type Value } from './sense';

let on = false;
export const pictures = {
  // Only with the speed sensors: the readings go in their table.
  get isOn() { return on && sensors.isOn; },
  on(): void {
    on = true;
    sensors.on();
  },
  off(): void { on = false; },
};

/** What is on show: its type of content, whether it should be moving now, and a clip's own speed. `part`: one
 * picture of a collage, counted from 1 (its own tracer, fed its own cells). */
export type Show = { kind: 'none' | 'photo' | 'video' | 'reversed' | 'collage'; moving: boolean; speed?: number; part?: number };
type Cells = Uint8Array | Uint8ClampedArray; // RGBA, a cell after another
type Report = (name: string, ms: number, data: Record<string, Value>) => void;

export const FROZEN = 250; // ms a moving picture may stand still before it is a reading (a 0.5× clip's frames are 80 ms apart)
export const STALE = 1000; // ms after which a cut that changed nothing is given up on
const PACE = 1000; // ms: a "picture: pace" reading this often while a picture moves
const NOISE = 3; // of 255: a cell must change by this much for a new picture (an encoder's noise, averaged over a cell, is under 1)
export const SELDOM = 120; // ms: the longest a moving picture goes unread, however dear a reading is (under half of FROZEN)
const SHARE = 10; // a reading may take a tenth of the page's time: one that cost 5 ms is followed by 50 ms unread
const HURRY = 300; // ms after a cut in which every drawing is read, so the cut's own reading stays to the frame
const DARK = 16; // of 255: every cell at or under this is black (the stage's own ground is 11)

// The most any cell's colour moved between two pictures, of 255 (255 when they can't be compared).
const change = (a: Cells | null, b: Cells) => {
  if (!a || a.length !== b.length) return 255;
  let most = 0;
  for (let i = 0; i < a.length; i++) most = Math.max(most, Math.abs(a[i] - b[i]));
  return most;
};
const differs = (a: Cells | null, b: Cells) => change(a, b) >= NOISE;
const dark = (cells: Cells) => {
  for (let i = 0; i < cells.length; i++) if (i % 4 !== 3 && cells[i] > DARK) return false;
  return true;
};
/**
 * When to read (PB-17d). A reading costs 0.5 to 1 ms on most shots, but 8 to 17 ms on a 4K clip or a collage on
 * Kiva's computer (2026-12-10): read every drawing, the sensor itself slowed those shots. So the dearer the last
 * readings were, the more drawings go unread: `due(t)` says whether the drawing at `t` is read, `cost(ms)` is told
 * what a reading took, `cut(t)` reads every drawing for a moment.
 */
export function budget() {
  let dear = 0, last = -Infinity, hurry = -Infinity;
  return {
    due(t: number): boolean {
      if (t >= hurry && t - last < Math.min(SELDOM, SHARE * dear)) return false;
      last = t;
      return true;
    },
    cost(ms: number) { dear = dear ? dear * 0.8 + ms * 0.2 : ms; },
    cut(t: number) { hurry = t + HURRY; },
  };
}

const told: Report = (name, ms, data) => sample(name, Math.round(ms), data, 0);

/**
 * Follows one stage's picture. `look(t, show)`: what is on show at `t` (asked often, no pixels needed);
 * `sample(t, cells, cost, lag)`: the picture drawn at `t`, as RGBA cells, the ms of the page's time reading it took
 * and the ms until the graphics card had it (the cells may come a few frames after `t`); `cut(due, asked)`: a shot
 * came on show, due at `due`, drawn from `asked` on; `unread()`: a drawing was not read; `end(t)`: the stage is going. Times are ms on one clock.
 * `motion`: only whether it moves (one picture of a collage): no black, no cut.
 */
export function tracer(report: Report = told, motion = false) {
  let show: Show = { kind: 'none', moving: false };
  let last: Cells | null = null, before: Cells | null = null; // the last new picture, and the last drawing
  let stillFrom = 0; // moving: when the picture last changed (or began to move)
  let blackFrom = -1;
  let cutting: { due: number; asked: number; from: Cells | null } | null = null;
  // PB-18: a video coming on show (Play, or a cut), from its first picture to its next new one. `from` is null until
  // that first picture is drawn; `after` says whether a cut brought it.
  let standing: { from: number | null; after: 'cut' | 'play' } | null = null, cutAt = -Infinity;
  const fresh = (t: number) => ({ from: t, frames: 0, repeats: 0, gap: 0, cost: 0, lag: 0, reads: 0, faint: 0, unread: 0 });
  let pace = fresh(0);
  const about = (s = show) => ({ kind: s.kind, ...(s.speed === undefined ? {} : { speed: s.speed }), ...(s.part === undefined ? {} : { part: s.part }) });
  const mean = (sum: number) => Math.round((sum / pace.reads) * 100) / 100;

  function paced(t: number) {
    if (pace.reads) report('picture: pace', pace.gap, { ...about(), frames: pace.frames, repeats: pace.repeats, faint: pace.faint, unread: pace.unread, cost: mean(pace.cost), lag: mean(pace.lag) });
    pace = fresh(t);
  }
  function moved(t: number) {
    const gap = Math.max(0, t - stillFrom); // a reading can come after a later look
    if (gap >= FROZEN) report('picture: frozen', gap, about());
    pace.gap = Math.max(pace.gap, gap);
    stillFrom = t;
  }
  function lit(t: number) {
    if (blackFrom >= 0) report('picture: black', t - blackFrom, about());
    blackFrom = -1;
  }

  function look(t: number, now: Show) {
    if (now.moving !== show.moving || now.kind !== show.kind || now.speed !== show.speed || now.part !== show.part) {
      if (show.moving) moved(t), paced(t);
      if (now.kind === 'none') lit(t);
      // Begins to move: the stand is timed from the picture on show (its cut's, just drawn), from now (Play, a picture
      // already there; good to the tenth of a second of `look`), or from the first picture drawn.
      if (now.moving && !show.moving && !motion) {
        const cut = t - cutAt < HURRY;
        standing = { from: cut ? cutAt : last ? t : null, after: cut ? 'cut' : 'play' };
      }
      else if (!now.moving) standing = null;
      show = now;
      stillFrom = pace.from = t;
    } else if (show.moving && t - pace.from >= PACE) paced(t);
    if (cutting && t - cutting.due >= STALE) {
      report('picture: cut', t - cutting.due, { ...about(), stale: true });
      cutting = null;
    }
  }

  return {
    look,
    sample(t: number, cells: Cells, cost: number, lag = 0) {
      // Three kinds of drawing: a new picture (a cell moved by NOISE or more since the last new one), a faint change
      // (anything less: quiet footage, never a stall), and a repeat (the very picture drawn before, cell for cell).
      const changed = differs(last, cells), same = !changed && change(before, cells) === 0;
      before = cells.slice();
      if (show.moving) {
        pace.cost += cost;
        pace.lag += lag;
        pace.reads++;
        if (!same) moved(t);
        if (changed) pace.frames++;
        else if (same) pace.repeats++;
        else pace.faint++;
      }
      if (motion) return void (changed && (last = before));
      if (show.kind !== 'none' && dark(cells)) blackFrom = blackFrom < 0 ? t : blackFrom;
      else lit(t);
      // A picture drawn before the cut was asked for (its cells came late) is still the one before it.
      if (cutting && t < cutting.asked) cutting.from = cells.slice();
      else if (cutting && differs(cutting.from, cells)) {
        report('picture: cut', Math.max(0, t - cutting.due), { ...about(), stale: false });
        cutting = null;
        cutAt = t;
        // A video already moving as its cut is drawn: its stand starts with this picture.
        if (show.moving) standing = { from: t, after: 'cut' };
      }
      if (show.moving && standing) {
        if (standing.from === null) standing.from = t;
        else if (changed && t > standing.from) {
          report('picture: stand', t - standing.from, { ...about(), after: standing.after });
          standing = null;
        }
      }
      if (changed) last = before;
    },
    // A drawing that went unread (lib/pictures.ts's budget, or the graphics card was behind): the pace says how many.
    unread() {
      if (show.moving) pace.unread++;
    },
    // The picture before the cut is the last one read; a cut still waiting when the next comes (a dragged playhead) is dropped.
    cut(due: number, asked = due) {
      cutting = { due, asked, from: last };
    },
    end(t: number) {
      look(t, { kind: 'none', moving: false });
    },
  };
}
export type Tracer = ReturnType<typeof tracer>;

try {
  if (typeof window !== 'undefined') (window as unknown as { pictures: typeof pictures }).pictures = pictures;
} catch { /* no window to hang it on */ }
