// What is being carried (AR-7c, screens/Lift.md): a file lifted from a row's Images & files, and the row it is over,
// so every other row's cell can show that it would take it (the `grip` helper) and the one under it can say so.
export const lift = $state<{ file: { row: string; line: string } | null; over: string | null }>({ file: null, over: null });

/** How long a press must rest before it lifts a thing (the user's pick 2C: a ring fills meanwhile), in ms. */
export const HOLD = 450;
/** How far the pointer may stray, in px, while the ring fills; further, and it was not a hold. */
export const SLACK = 6;

/** Where `from` lands when dropped on `to` in a list: the list with that one item moved, or null when nothing moves. */
export function moved<T>(list: readonly T[], from: number, to: number): T[] | null {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return null;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}
