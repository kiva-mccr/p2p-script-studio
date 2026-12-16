// Replace a picture with a newer version (AS-33, Kiva 2026-12-16, mock-up https://claude.ai/artifact/GqsXUoungJY57un2EccUxG):
// Replace in a picture's Edit window swaps the file on its row and keeps its place, timing, credit, turn and crop.
// Other rows that use the old file keep it until "Replace it there too" (Kiva: "give me a choice").
import { getContext, setContext } from 'svelte';
import { renameInRow } from './naming';
import { readFileRef, type Row } from './script';
import { withEdit, type ClipEdit } from './clipedit';
import { addAsset, assetFile } from './folder';
import { problem } from './problems';
import { usable } from './usable';

// Write hands its rows to every Files cell below it, so Replace can reach the other rows; `changed` saves them.
export type Rows = { rows: () => Row[]; changed: () => void };
const KEY = Symbol('rows');
export const shareRows = (kit: Rows) => setContext(KEY, kit);
export const sharedRows = (): Rows | null => getContext<Rows>(KEY) ?? null;

// The other rows whose Files name `path`, with their numbers (from 1, as the script counts them).
export function usedElsewhere(rows: Row[], self: Row | undefined, path: string): { row: Row; n: number }[] {
  return rows.flatMap((row, i) => (row.id !== self?.id && row.files.some((l) => readFileRef(l.trim()).target === path) ? [{ row, n: i + 1 }] : []));
}

// `from` becomes `to` on these rows; gives back what each row was, for Undo.
export function replaceIn(rows: Row[], from: string, to: string): { row: Row; files: string[]; timeline: string }[] {
  const before = rows.map((row) => ({ row, files: row.files, timeline: row.timeline }));
  for (const row of rows) renameInRow(row, from, to);
  return before;
}

// "rows 7 and 9", "row 4", "rows 2, 5 and 8".
export function rowsText(ns: number[]): string {
  if (ns.length === 1) return `row ${ns[0]}`;
  return `rows ${ns.slice(0, -1).join(', ')} and ${ns.at(-1)}`;
}

const base = (path: string) => path.split('/').at(-1)!;

// The note after a replace: "Replaced leaf.jpg with leaf 2.jpg. Turn and crop kept."
export function replacedText(from: string, to: string, kept: string[]): string {
  const k = kept.map((s, i) => (i ? s.toLowerCase() : s));
  const said = k.length ? ` ${k.join(' and ')} kept.` : '';
  return `Replaced ${base(from)} with ${base(to)}.${said}`;
}

type Was = { row: Row; files: string[]; timeline: string };
type Done = { i: number; from: string; to: string; text: string; before: Was; others: { row: Row; n: number }[]; also: Was[] | null };

// One Files cell's Replace: `start` keeps the line and the edit so far while the newer file is picked; `swap` puts it
// in (after the cell has its preview, `shown`); the note's Undo and "Replace it there too" follow.
export class Replacer {
  done = $state.raw<Done | null>(null);
  #waiting: { i: number; edit: ClipEdit } | null = null;
  constructor(private cell: {
    files: () => string[]; whole: () => Row | undefined; rows: Rows | null; dir: () => FileSystemDirectoryHandle;
    onChange: (files: string[], line?: string) => void; onNotice: (message: string) => void; shown: (path: string, file: File) => Promise<void>;
  }) {}

  start(i: number, edit: ClipEdit) {
    this.#waiting = { i, edit };
  }
  cancel() {
    this.#waiting = null;
  }
  // A file from this computer: taken as the browser shows it (a phone's HEIC as a JPEG), copied in beside the old one.
  async chosen(picked: File | undefined) {
    const w = this.#waiting;
    if (!w || !picked) return;
    try {
      const { file, said } = await usable(picked);
      if (said) this.cell.onNotice(said);
      const path = await addAsset(this.cell.dir(), file);
      await this.cell.shown(path, file);
      this.#swap(w, path);
    } catch (e) {
      this.cell.onNotice(problem("Couldn't copy it into the script's folder.", 'replacing a picture', e));
    }
  }
  // A file from Reuse a file (already copied into this script's folder).
  async reused(added: { line: string }[]) {
    const w = this.#waiting, path = added[0] && readFileRef(added[0].line).target;
    if (!w || !path) return;
    const file = await assetFile(this.cell.dir(), path);
    if (file) await this.cell.shown(path, file);
    this.#swap(w, path);
  }
  #swap({ i, edit }: { i: number; edit: ClipEdit }, to: string) {
    this.#waiting = null;
    const files = this.cell.files(), whole = this.cell.whole();
    if (!whole) return;
    const from = readFileRef(files[i]).target;
    if (to === from) return this.cell.onNotice(`That is ${readFileRef(files[i]).label} already.`);
    const now = files.map((l, j) => (j === i ? withEdit(l, edit) : l));
    const row = { ...whole, files: now, timeline: whole.timeline };
    renameInRow(row, from, to);
    const kept = [edit.turn ? 'Turn' : '', edit.crop ? 'Crop' : ''].filter(Boolean);
    const others = this.cell.rows ? usedElsewhere(this.cell.rows.rows(), whole, from) : [];
    this.done = { i, from, to, text: replacedText(from, to, kept), before: { row: whole, files: now, timeline: whole.timeline }, others, also: null };
    this.cell.onChange(row.files, row.timeline);
  }
  also() {
    const d = this.done, rows = this.cell.rows;
    if (!d || !rows || d.also) return;
    const also = replaceIn(d.others.map((o) => o.row), d.from, d.to);
    this.done = { ...d, also, text: `${d.text} Also on ${rowsText(d.others.map((o) => o.n))}.` };
    rows.changed();
  }
  undo() {
    const d = this.done;
    if (!d) return;
    this.done = null;
    for (const w of d.also ?? []) [w.row.files, w.row.timeline] = [w.files, w.timeline];
    this.cell.onChange(d.before.files, d.before.timeline);
  }
  // What the Edit window of line i shows: the note, and the other rows still on the old file.
  note(i: number) {
    const d = this.done;
    if (d?.i !== i) return null;
    const ns = d.others.map((o) => o.n);
    const elsewhere = d.also || !ns.length ? '' : `${rowsText(ns).replace(/^r/, 'R')} ${ns.length === 1 ? 'uses' : 'use'} the old one too.`;
    return { text: d.text, elsewhere, onUndo: () => this.undo(), onAlso: () => this.also() };
  }
}
