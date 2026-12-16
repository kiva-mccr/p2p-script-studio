// One snapping rule for the timeline (clip unification step 5, Kiva's pick 2026-12-16 15:47Z): a row's length, a cut
// marker and a clip on top, dragged, snap to the same points: rows' edges, the playhead, the cut markers and clips'
// ends, within 8 pixels; Alt drags exactly. Never to spoken words: a cut on a word stays a cut on a word, and dragging
// never snaps to one (Kiva 15:47Z: "The spoken word cut shouldn't be a drag snap but should still exist").
import type { TimeBlock } from './timeline';

export const NEAR_PX = 8;
// The points, seconds from the script's start: each block's start and the script's end (rows' edges), where each
// picture starts inside a row and in each place of a collage (cut markers), where a clip running on ends, and the
// playhead. Clips on top add their own starts and ends where they are dragged (screens/InsetStack.svelte).
export function snapPoints(blocks: TimeBlock[], ending: number, playhead: number | null): number[] {
  const out = blocks.flatMap((b) => {
    const cuts = b.kind !== 'row' ? [] : (b.collage ? b.places.flat() : b.shots).filter((s) => s.start > 0.001).map((s) => b.start + s.start);
    return [b.start, ...(b.covered ? [b.start + b.covered.seconds] : []), ...cuts];
  });
  return [...out, ending, ...(playhead === null ? [] : [playhead])];
}
