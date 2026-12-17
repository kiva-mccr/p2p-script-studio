// Stitches wired into the clips on top (SW-1, lib/stitch.ts is the sum): `insetsOf` (lib/timeline.ts) lays the clips
// out as they play unstitched, then hands them here to be timed by their stitches; `topEdit` is a clip's edit as it
// then plays, one function for the preview, the MP4 and the XML. Kept out of lib/timeline.ts for its size.
import { inSlot, NO_EDIT, type ClipEdit } from './clipedit';
import type { Row } from './script';
import { editOf } from './shown';
import { solve, type Scene, type Top } from './stitch';
import type { InsetClip, TimeBlock } from './timeline';

// Whether a clip's end is held by its stitch (not lost, looped or backwards): its length is the stitch's then.
export const endHeld = (c: InsetClip): boolean => !!(c.stitch?.to && c.held && !c.held.back && !c.held.looped.includes('end') && !c.held.lost.includes('end'));
// The stitches worked out: each row's span and words, its own pictures' turns, and the clips as they play. A clip's
// `held` is the sum's answer (its `seconds` before the script's end cuts it, so a fitted clip keeps its pace);
// `beyond`: how far a stitch carried it past the script's end (flagged red, Kiva 2026-12-17 18:21Z, not blocked). An
// end stitch wins over `for`, ` stops` and Fit its turn; a start stitch over `from` and `over run-on`. Fit its turn
// (after this, in `insetsOf`) reads the other clips as stitched; a stitch reads a fitted clip as it is before its fit.
export function stitchTops(out: InsetClip[], tops: Top[], own: Map<InsetClip, { long: number; end: number }>, blocks: TimeBlock[], total: number) {
  const rowsIn = blocks.filter((b) => b.kind === 'row');
  const scene: Scene = {
    rows: rowsIn.map((b) => ({ id: b.id, start: b.start, seconds: b.seconds, words: b.said ?? [] })),
    shots: rowsIn.flatMap((b) => (b.collage ? b.places.flat() : b.shots).map((s) => ({ path: s.path, start: b.start + s.start, seconds: s.seconds }))),
  };
  const solved = solve(tops, scene);
  out.forEach((c, k) => {
    if (!c.stitch) return;
    const h = solved.get(tops[k].key)!, { long, end } = own.get(c)!;
    Object.assign(c, { held: h, start: h.start, seconds: h.seconds });
    const reach = endHeld(c) ? h.seconds : long; // how far its own length goes, before ` stops` cuts it
    Object.assign(c, { past: Math.max(0, h.start + reach - end), cut: Math.max(0, reach - h.seconds) });
    if (c.start + c.seconds > total + 0.001) (c.beyond = c.start + c.seconds - total), (c.seconds = Math.max(0, total - c.start));
  });
}

// SW-1: a clip on top's edit as it plays (the preview, the MP4 and the XML alike): a fitted stitch fills its time
// (`fit` to the stitch's seconds), an end stitch that keeps its speed drops the clip's own fit, and any other is fitted
// to its turn (AS-20).
export function topEdit(row: Row, c: InsetClip): ClipEdit | null {
  const e = editOf(row, c.path);
  const h = c.held;
  if (c.video && h && h.pace !== 1) return { ...(e ?? NO_EDIT), fit: true, slot: endHeld(c) ? h.seconds : h.seconds + c.cut };
  if (!c.video || !endHeld(c)) return inSlot(e, c.seconds + c.cut);
  return e && { ...e, fit: undefined };
}
