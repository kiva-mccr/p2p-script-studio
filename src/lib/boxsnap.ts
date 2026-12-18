import type { FreeBox } from './timeline';
import type { Act } from './acts';

// Box snapping on the big preview (clip unification step 7, Kiva's picks 2026-12-16 15:51-15:55Z). Boxes are in
// percents of the frame, in the frame's own shape (`FreeBox`: x across, y down, w the same share of each), like a
// clip on top's or a collage place's. While dragging or sizing: sizes snap to ¼ ⅓ ½ ⅔ ¾ and the whole frame; edges and
// middles to the frame's edges, the 4% margin, its thirds and middle, and the other boxes' edges, within `NEAR`.
// Each snap gives a yellow guide line (`Guide`). Alt drags exactly (the caller passes `exact`).
export type Guide = { axis: 'x' | 'y'; at: number };
// A box on the preview that can be grabbed (screens/PreviewBoxes.svelte): its key, its box, its name, and for a collage
// place its colour and whether it is lit.
// `acts`: its right-click list (lib/acts.ts): the clip's Use as ways (lib/swap.ts).
export type Grab = { key: string; box: FreeBox; label: string; colour?: string; lit?: boolean; acts?: () => Act[] };
const NEAR = 1.5; // % of the frame
const SIZES = [25, 100 / 3, 50, 200 / 3, 75, 100];
const LINES = [0, 4, 100 / 3, 50, 200 / 3, 96, 100];
const lines = (others: FreeBox[], axis: 'x' | 'y') => [...LINES, ...others.flatMap((o) => [o[axis], o[axis] + o.w])];

// The nearest of `points` to any of `edges` (each an offset into the box), within NEAR: how far to move, and where.
function nearest(edges: number[], points: number[]): { by: number; at: number } | null {
  let best: { by: number; at: number } | null = null;
  for (const e of edges) for (const p of points) {
    const by = p - e;
    if (Math.abs(by) <= NEAR && (!best || Math.abs(by) < Math.abs(best.by))) best = { by, at: p };
  }
  return best;
}

// A box moved: its left, middle and right (top, middle, bottom) snap to the lines.
export function snapMove(b: FreeBox, others: FreeBox[], exact = false): { box: FreeBox; guides: Guide[] } {
  if (exact) return { box: b, guides: [] };
  const guides: Guide[] = [];
  const out = { ...b };
  for (const axis of ['x', 'y'] as const) {
    const n = nearest([b[axis], b[axis] + b.w / 2, b[axis] + b.w], lines(others, axis));
    if (n) (out[axis] += n.by), guides.push({ axis, at: n.at });
  }
  return { box: out, guides };
}

// A box sized from a handle: `w` asked for, the point kept still (`fixed`, percents) and which way the box grows from
// it (`dx`, `dy`: 1 right or down, -1 left or up; 0 around the middle). The size snaps to SIZES, or the edge that moves
// to a line. Gives the box, its corner worked out from the point kept still, and the guide lines to draw.
export function snapSize(w: number, fixed: { x: number; y: number }, dx: -1 | 0 | 1, dy: -1 | 0 | 1, others: FreeBox[], exact = false): { box: FreeBox; guides: Guide[] } {
  const place = (size: number): FreeBox => ({
    x: dx === 0 ? fixed.x - size / 2 : dx > 0 ? fixed.x : fixed.x - size,
    y: dy === 0 ? fixed.y - size / 2 : dy > 0 ? fixed.y : fixed.y - size,
    w: size,
  });
  if (exact) return { box: place(w), guides: [] };
  // The sizes the edges that move would need to sit on a line, beside the round sizes.
  const want: { w: number; guide?: Guide }[] = SIZES.map((s) => ({ w: s }));
  if (dx) for (const at of lines(others, 'x')) want.push({ w: (at - fixed.x) * dx, guide: { axis: 'x', at } });
  if (dy) for (const at of lines(others, 'y')) want.push({ w: (at - fixed.y) * dy, guide: { axis: 'y', at } });
  const best = want.filter((c) => c.w > 0 && Math.abs(c.w - w) <= NEAR).sort((a, b) => Math.abs(a.w - w) - Math.abs(b.w - w))[0];
  if (!best) return { box: place(w), guides: [] };
  const box = place(best.w);
  // A round size: lines along the edges that moved (the right and lower ones when sized around the middle).
  const edges: Guide[] = [{ axis: 'x', at: dx < 0 ? box.x : box.x + box.w }, { axis: 'y', at: dy < 0 ? box.y : box.y + box.w }];
  return { box, guides: best.guide ? [best.guide] : edges };
}

// A box sized around its middle, rounded to whole percents with its middle kept still: of the whole sizes nearest the
// one dragged to, the one whose corner lands nearest a whole percent (Kiva 2026-12-18: rounding each edge on its own
// made the middle wobble). Kept inside the frame by the caller (`freeBox`).
export function roundAround(b: FreeBox): FreeBox {
  const cx = b.x + b.w / 2, cy = b.y + b.w / 2, n = Math.round(b.w);
  const drift = (w: number) => Math.abs(cx - w / 2 - Math.round(cx - w / 2)) + Math.abs(cy - w / 2 - Math.round(cy - w / 2));
  const w = [n, n - 1, n + 1].sort((a, c) => drift(a) - drift(c) || Math.abs(a - b.w) - Math.abs(c - b.w))[0];
  return { x: Math.round(cx - w / 2), y: Math.round(cy - w / 2), w };
}
