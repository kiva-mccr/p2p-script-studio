// AS-26 (Kiva, 2026-12-16: "a main clip and then lil clips that can lie on top", direction C): the clips on top of
// a row's picture, as its panel and its tile show them. Pure: the screens are OnTopPanel, OnTopLines and OnTopMap.
import { placeKey, placeOrder, type InsetClip } from './timeline';

// A row's inset clips (those that start in it), one entry for each place they use, numbered from 1 in the order each
// place is first used (as the preview stacks them, `placeOrder`); in a place, the clips in turn.
export type OnTopPlace = { key: string; n: number; clips: InsetClip[] };
export function onTopOf(insets: InsetClip[], rowId: string): OnTopPlace[] {
  const mine = insets.filter((c) => c.id === rowId);
  return placeOrder(mine).map((key, i) => ({ key, n: i + 1, clips: mine.filter((c) => placeKey(c) === key) }));
}

// The seconds the panel's time strip stands for, from the row's start: the row, or to the latest clip's end, and a
// fifth more, so the row's end (the dashed mark) is never at the strip's edge and a bar can be dragged past it.
export function stripSpan(start: number, seconds: number, clips: InsetClip[]): number {
  const last = clips.reduce((t, c) => Math.max(t, c.start + c.seconds - start), 0);
  return Math.max(seconds, last, 0.5) * 1.2;
}

// The thin lines along the foot of the tiles, one for each inset clip from its start to its end: clips that overlap in
// time take the next step up, so each shows. The step for each clip, in the order given (`insetsOf`'s, by start).
export function trailSteps(insets: InsetClip[]): number[] {
  const ends: number[] = []; // the end of the last clip on each step
  return insets.map((c) => {
    let step = ends.findIndex((end) => end <= c.start + 1e-6);
    if (step < 0) step = ends.length;
    ends[step] = c.start + c.seconds;
    return step;
  });
}
