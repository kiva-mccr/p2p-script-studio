// What on History's timeline would sit on a line's name (#780). See crowding.md.

type Box = { left: number; right: number; top: number; bottom: number };

/** Two boxes share some of their area (touching edges don't count). */
export const overlap = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * Measured as drawn, inside the timeline's box: whether "You are here" (`tag`), above dot `current` with its top `up`
 * px over the dot's middle, would sit on a name, so it goes `side` px beside the dot instead (only if that fits in the
 * box looked through); and which official versions' "from …" (`.label.from`, `data-of`) sit on a name.
 */
export function crowding(inside: HTMLElement, current: number, tag: HTMLElement, up: number, side: number): { aside: boolean; crowded: Set<number> } {
  const names = [...inside.querySelectorAll('.name')].map((n) => n.getBoundingClientRect());
  const hits = (r: Box) => names.some((n) => overlap(r, n));
  const here = inside.querySelector(`[data-dot="${current}"]`);
  const dot = here?.getBoundingClientRect();
  // Above, it must also clear the labels and dots of the line above (lines are 76 px apart).
  const more = [...inside.querySelectorAll('.label:not(.peek):not(.crowded), .dot')].filter((e) => e !== here).map((e) => e.getBoundingClientRect());
  const pill = (tag.firstElementChild as HTMLElement | null) ?? tag; // the pill itself: the box round it is wider above
  let aside = false;
  if (dot && pill.offsetHeight) {
    const t = pill.getBoundingClientRect();
    const [x, y, f] = [dot.left + dot.width / 2, dot.top + dot.height / 2, t.height / pill.offsetHeight]; // f: the zoom's scale on screen
    const above = { left: x - t.width / 2, right: x + t.width / 2, top: y - up * f, bottom: y - up * f + t.height };
    aside = (hits(above) || more.some((m) => overlap(above, m))) && x + side * f + t.width <= (inside.parentElement?.getBoundingClientRect().right ?? Infinity);
  }
  const from = [...inside.querySelectorAll<HTMLElement>('.label.from:not(.peek)')];
  return { aside, crowded: new Set(from.filter((l) => l.firstElementChild && hits(l.firstElementChild.getBoundingClientRect())).map((l) => Number(l.dataset.of))) };
}
