import { withEdit, type ClipEdit } from './clipedit';
import { withLine, type Row } from './script';
import { pinRows } from './stitch';
import { changeChoices, fileIs, picks, readChoices, waitFor, type Inset, type TimeBlock } from './timeline';

// Clips on top changed in their rows (AS-22, AS-29; split out of lib/timeline.ts in step 6, AS-30e, for its size). Each
// change is a row's Files and its Timeline line together, the line written with those Files (lib/placewords.ts).

// The script's insets as a row's Timeline line changes them: the `n`th of row `id`'s set to `to` (null removes it).
export function changeInset(row: Row, n: number, to: Inset | null): string {
  return changeChoices(row, (c) => (c.insets = to ? c.insets.map((x, k) => (k === n ? to : x)) : c.insets.filter((_, k) => k !== n)));
}

// AS-22: an inset clip moved to start at `start` (seconds from the script's start), or added there (`n` -1, `line` its
// Files line): it belongs to the row whose block is under that moment (a hold or placeholder's, the row before it;
// before every row, the first). Each row it changes, with its Files and Timeline line: one, or two when it moves rows
// (its Files line goes with it, edit and all).
export type InsetChange = { id: string; files: string[]; line: string };
export function placeInset(blocks: TimeBlock[], byId: Map<string, Row>, clip: Inset & { id: string; n: number }, start: number, line?: string): InsetChange[] {
  const rowsIn = blocks.filter((b) => b.kind === 'row');
  const at = rowsIn.findLast((b) => b.start <= start + 1e-6) ?? rowsIn[0];
  const to = at && byId.get(at.id);
  if (!to) return [];
  // A stitch goes with it (SW-1): a caller letting go of one passes it without; to another row, its own row is named.
  const stitch = clip.stitch && (clip.n >= 0 && clip.id !== to.id ? pinRows(clip.stitch, clip.id) : clip.stitch);
  const inset: Inset = { path: clip.path, from: Math.max(0, Math.round((start - at.start - waitFor(at, clip)) * 10) / 10), for: clip.for, corner: clip.corner, size: clip.size, ...(clip.box ? { box: clip.box } : {}), ...(clip.over ? { over: true } : {}), ...(clip.stops ? { stops: true } : {}), ...(stitch ? { stitch } : {}) };
  const from = clip.n >= 0 ? byId.get(clip.id) : undefined;
  // A file the row already shows as a picture stays its picture (its Files line is the row's own, not the inset's).
  if (to.id !== from?.id && picks(to).includes(clip.path)) return [];
  if (from && from.id === to.id) return [{ id: to.id, files: to.files, line: changeInset(to, clip.n, inset) }];
  const own = line ?? (from && from.files.find((_, k) => fileIs(from.files, k, clip.path)));
  if (!own) return [];
  const out: InsetChange[] = [];
  if (from) {
    const others = readChoices(from.timeline).insets.filter((x, k) => k !== clip.n && x.path === clip.path).length;
    const files = others ? from.files : from.files.filter((_, k) => !fileIs(from.files, k, clip.path));
    out.push({ id: from.id, files, line: changeInset({ ...from, files }, clip.n, null) }); // the line goes with its new Files (step 6)
  }
  const files = withLine(to.files, own);
  out.push({ id: to.id, files, line: changeChoices({ ...to, files }, (c) => c.insets.push(inset)) });
  return out;
}

// AS-22: a row with one of its inset clips taken off: its part, and its Files line unless another inset there uses it.
export function dropInset(row: Row, n: number): InsetChange {
  const c = readChoices(row.timeline), path = c.insets[n]?.path;
  const kept = c.insets.some((x, k) => k !== n && x.path === path);
  const files = kept || !path ? row.files : row.files.filter((_, k) => !fileIs(row.files, k, path));
  return { id: row.id, files, line: changeInset({ ...row, files }, n, null) };
}
export const withInsetEdit = (row: Row, path: string, edit: ClipEdit): string[] =>
  row.files.map((l, i) => (fileIs(row.files, i, path) ? withEdit(l, edit) : l));
