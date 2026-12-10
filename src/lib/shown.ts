// The row as shown (CR-2): the one door between a row as typed and anything that shows, reads aloud, counts, times
// or exports it. Text comes out with its citations taken out (AP-8): `plain` without any marks (what is said,
// counted, timed and captioned), `marked` with the formatting kept (exports that keep bold and italic). A Files line
// comes out read (lib/fileline.ts): what it points at, a video's edit (AS-5), its credit and whether it is for the
// timeline only. Typing and comparing use the row itself; HTML for the page is `toHtml` (lib/format.ts).
import { uncite } from './cite';
import { editIn, type ClipEdit } from './clipedit';
import { readFileLine, type FileRef } from './fileline';
import { clearMarks } from './format';
import { perRow } from './rowmemo';

// Words only: no marks, no citations (an equation's TeX stays as its words).
export const plain = (text: string): string => clearMarks(text);
// Formatting kept (**bold**, *italic*, <u>, ~~, links, $tex$), citations out.
export const marked = (text: string): string => uncite(text);

export type ShownFile = { line: string; ref: FileRef; edit: ClipEdit | null; credit: string | null; timeline: boolean };

// One Files line, read once.
function shownFile(line: string, files: string[] = [line]): ShownFile {
  const { ref, credit, timeline } = readFileLine(line.trim());
  return { line, ref, edit: ref.kind === 'path' ? editIn(files, ref.target) : null, credit, timeline };
}

type Fields = { dialogue: string; onScreen: string; files: string[] };
export type Shown = { said: string; seen: string; saidMarked: string; seenMarked: string; files: ShownFile[] };

// A row as shown, kept with the row (CR-3) and made again only when one of its three columns changes. Shared between
// callers: never change what comes back.
export const shown = perRow(
  (row: Fields): Shown => ({
    said: plain(row.dialogue),
    seen: plain(row.onScreen),
    saidMarked: marked(row.dialogue),
    seenMarked: marked(row.onScreen),
    files: row.files.map((line) => shownFile(line, row.files)),
  }),
  (row) => [row.dialogue, row.onScreen, row.files.join('\n')],
);

// The edit of the video `path` in a row (the first Files line naming it), or null: what plays, times and exports.
export const editOf = (row: Fields, path: string): ClipEdit | null => shown(row).files.find((f) => f.ref.target === path)?.edit ?? null;

// Files lines that are not a row's (History's change text), read as a row's are.
export const shownFiles = (lines: string[]): ShownFile[] => lines.map((line) => shownFile(line, lines));

// The files (not links or words) of `files` that `others` doesn't have, by path: History previews only the files put
// in or taken out (Kiva's pick, 2026-12-10); a line whose credit or edit changed is the same file.
export function filesNotIn(files: ShownFile[], others: ShownFile[]): ShownFile[] {
  const there = new Set(others.filter((f) => f.ref.kind === 'path').map((f) => f.ref.target));
  return files.filter((f) => f.ref.kind === 'path' && !there.has(f.ref.target));
}
