// A whole-row comment's row, then and at a hand Resolve (CM-12): which columns it keeps, which changed, and how a
// resolve's record is read back. See rowchange.md.

// What a comment on a whole row keeps of it, in the row's order: who says it, then the three columns as a comment on
// words keeps its cell (files by their names).
export const ROW_COLUMNS = [['speaker', 'Speaker'], ['dialogue', 'Dialogue'], ['on_screen', 'On screen'], ['files', 'Images & files']] as const;

export type ColumnChange = { key: string; name: string; was: string; now: string };

// Spaces alone are no change: they would mark nothing visible.
const words = (text: string) => text.replace(/\s+/g, ' ').trim();

// The columns that changed from `was` to `now` (a comment's `cells`, and the row's now), each [then, now], to write
// on a hand Resolve. A column the comment didn't keep reads as empty.
export function changedCells(was: Record<string, unknown>, now: Record<string, string>): Record<string, [string, string]> {
  const out: Record<string, [string, string]> = {};
  for (const [key] of ROW_COLUMNS) {
    const then = Object.hasOwn(was, key) && typeof was[key] === 'string' ? (was[key] as string) : '';
    if (words(then) !== words(now[key] ?? '')) out[key] = [then, now[key] ?? ''];
  }
  return out;
}

// A resolve's `changed` as the card shows it, in the row's order. (A file from the shared folder is untrusted: only
// pairs of words count, and only the columns known here.)
export function columnChanges(changed: object): ColumnChange[] {
  const held = changed as Record<string, unknown>;
  return ROW_COLUMNS.flatMap(([key, name]) => {
    const pair = Object.hasOwn(held, key) ? held[key] : undefined;
    return Array.isArray(pair) && pair.length === 2 && pair.every((x) => typeof x === 'string') ? [{ key, name, was: pair[0], now: pair[1] }] : [];
  });
}
