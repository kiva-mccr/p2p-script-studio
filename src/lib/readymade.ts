// Ready-made stitches (SW-2, Kiva's go 2026-12-18 15:05Z, mock-up https://claude.ai/artifact/FPe3m7qF8nQ27iANwCNP7L):
// a clip on top's end as one choice, today's switches (Speed, Length, Fit its turn, Run on / Stop) beside "Stitch to…".
// Each ready-made writes today's words (Kiva's card 1: today's names; no format change), so an old script reads as
// the same choice and plays exactly as before. Picking one lets go of an end stitch in the same change.
import { NO_EDIT, type ClipEdit } from './clipedit';
import type { Inset, InsetClip } from './timeline';

// Its own length (at its speed, running on past its row), Stop at the row's end (the same, cut there: a cap, never a
// pull), Fit its turn (`fit turn`), Exactly… (`for`, a video fitted to it with `fit row`), or a stitch (SW-1).
export type EndWay = Ready | 'stitch';
type Ready = 'own' | 'stops' | 'fit' | 'exact';
export const END_WAYS: [Ready, string][] = [['own', 'Its own length'], ['stops', 'Stop at the row’s end'], ['fit', 'Fit its turn'], ['exact', 'Exactly…']];

// The way a clip's end is timed now, read from its words: a stitch (even one that found nothing) first, then Fit its
// turn, ` stops` (over a length too: a 12 s picture cut at its row's end), a length.
export function endWay(c: InsetClip): EndWay {
  if (c.stitch?.to) return 'stitch';
  if (c.turnEnd !== undefined || c.turnBy) return 'fit';
  if (c.stops) return 'stops';
  return c.for ? 'exact' : 'own';
}

// The clip's words and its Files line's edit for a ready-made end: its speed kept (Its own length, Stop), `seconds`
// for Exactly… (or a typed length kept under Stop); an end stitch let go (`fits` with it when no start stitch is left). Stop keeps a length typed (it caps
// whatever length it has); Fit its turn keeps ` stops` (whether the fill stops at its row's end); Its own length and
// Exactly… run on.
export function readyEnd(c: InsetClip, edit: ClipEdit | null, way: Ready, seconds?: number): { inset: Inset; edit: ClipEdit } {
  const e: ClipEdit = { ...(edit ?? NO_EDIT) }, now = endWay(c), typed = way === 'exact' || (way === 'stops' && !!c.for && (now === 'exact' || now === 'stops'));
  delete e.fitTurn;
  if (!typed || way !== 'stops') delete e.fit;
  if (way === 'fit') (e.fit = true), (e.fitTurn = true);
  if (way === 'exact' && c.video) e.fit = true;
  const s = c.stitch && { ...c.stitch };
  if (s) delete s.to;
  if (s && !s.from) delete s.fits;
  const inset: Inset = {
    path: c.path, from: c.from, for: way === 'exact' || (typed && seconds) ? Math.max(0.1, Math.round((seconds ?? c.seconds) * 10) / 10) : typed ? c.for : null, corner: c.corner, size: c.size,
    ...(c.box ? { box: c.box } : {}), ...(c.over ? { over: true } : {}), ...(s?.from ? { stitch: s } : {}),
    ...(way === 'stops' || (way === 'fit' && c.stops) ? { stops: true } : {}),
  };
  return { inset, edit: e };
}
// Its speed as a choice (Its own length, Stop at the row's end): the quick four of the mock-up, and the rest in a list.
export const QUICK_SPEEDS = [0.5, 1, 1.5, 2];
export const MORE_SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
