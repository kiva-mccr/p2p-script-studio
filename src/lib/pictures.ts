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

/** What is on show: its type of content, whether it should be moving now, and a clip's own speed. */
export type Show = { kind: 'none' | 'photo' | 'video' | 'reversed' | 'collage'; moving: boolean; speed?: number };
type Cells = Uint8Array | Uint8ClampedArray; // RGBA, a cell after another
type Report = (name: string, ms: number, data: Record<string, Value>) => void;

export const FROZEN = 250; // ms a moving picture may stand still before it is a reading (a 0.5× clip's frames are 80 ms apart)
export const STALE = 1000; // ms after which a cut that changed nothing is given up on
const PACE = 1000; // ms: a "picture: pace" reading this often while a picture moves
const NOISE = 3; // of 255: a cell must change by this much to count (an encoder's noise, averaged over a cell, is under 1)
const DARK = 16; // of 255: every cell at or under this is black (the stage's own ground is 11)

const differs = (a: Cells | null, b: Cells) => {
  if (!a || a.length !== b.length) return true;
  for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) >= NOISE) return true;
  return false;
};
const dark = (cells: Cells) => {
  for (let i = 0; i < cells.length; i++) if (i % 4 !== 3 && cells[i] > DARK) return false;
  return true;
};
const told: Report = (name, ms, data) => sample(name, Math.round(ms), data, 0);

/**
 * Follows one stage's picture. `look(t, show)`: what is on show at `t` (asked often, no pixels needed);
 * `sample(t, cells, cost)`: the picture just drawn, as RGBA cells, and the ms reading it took; `cut(due)`: a shot came
 * on show, due at `due`; `end(t)`: the stage is going. Times are ms on one clock.
 */
export function tracer(report: Report = told) {
  let show: Show = { kind: 'none', moving: false };
  let last: Cells | null = null;
  let stillFrom = 0; // moving: when the picture last changed (or began to move)
  let blackFrom = -1;
  let cutting: { due: number; from: Cells | null } | null = null;
  let pace = { from: 0, frames: 0, repeats: 0, gap: 0, cost: 0, reads: 0 };
  const about = (s = show) => ({ kind: s.kind, ...(s.speed === undefined ? {} : { speed: s.speed }) });

  function paced(t: number) {
    if (pace.reads) report('picture: pace', pace.gap, { ...about(), frames: pace.frames, repeats: pace.repeats, cost: Math.round((pace.cost / pace.reads) * 100) / 100 });
    pace = { from: t, frames: 0, repeats: 0, gap: 0, cost: 0, reads: 0 };
  }
  function moved(t: number) {
    const gap = t - stillFrom;
    if (gap >= FROZEN) report('picture: frozen', gap, about());
    pace.gap = Math.max(pace.gap, gap);
    stillFrom = t;
  }
  function lit(t: number) {
    if (blackFrom >= 0) report('picture: black', t - blackFrom, about());
    blackFrom = -1;
  }

  function look(t: number, now: Show) {
    if (now.moving !== show.moving || now.kind !== show.kind || now.speed !== show.speed) {
      if (show.moving) moved(t), paced(t);
      if (now.kind === 'none') lit(t);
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
    sample(t: number, cells: Cells, cost: number) {
      const changed = differs(last, cells);
      if (show.moving) {
        pace.cost += cost;
        pace.reads++;
        if (changed) moved(t), pace.frames++;
        else pace.repeats++;
      }
      if (show.kind !== 'none' && dark(cells)) blackFrom = blackFrom < 0 ? t : blackFrom;
      else lit(t);
      if (cutting && differs(cutting.from, cells)) {
        report('picture: cut', Math.max(0, t - cutting.due), { ...about(), stale: false });
        cutting = null;
      }
      if (changed) last = cells.slice();
    },
    // The picture before the cut is the last one read; a cut still waiting when the next comes (a dragged playhead) is dropped.
    cut(due: number) {
      cutting = { due, from: last };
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
