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

// Line i of the row names `to` instead of `from` (its edit and credit kept); the Timeline parts naming `from` follow
// only when no other Files line still names it. Null when `to` is in the row already (a rename would merge two
// pictures' places into one).
export function swapInRow(row: Row, i: number, from: string, to: string): Pick<Row, 'files' | 'timeline'> | null {
  const named = (p: string) => row.files.some((l) => readFileRef(l.trim()).target === p);
  if (named(to) || readFileRef(row.files[i]?.trim() ?? '').target !== from) return null;
  const line = row.files[i], at = line.indexOf(from);
  const files = row.files.map((l, j) => (j === i ? line.slice(0, at) + to + line.slice(at + from.length) : l));
  const out = { ...row, files };
  if (!files.some((l) => readFileRef(l.trim()).target === from)) renameInRow(out, from, to);
  return { files: out.files, timeline: out.timeline };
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

// Pictures a picture's Edit window can turn and crop (a GIF moves; a TIFF, a PDF or a video has no such window).
const PICTURE = /\.(jpe?g|png|webp|bmp|avif)$/i;

type Done = { i: number; from: string; to: string; text: string; others: { id: string; n: number }[]; also: string[] | null };

// One Files cell's Replace: `start` keeps the line and the edit so far while the newer file is picked; `swap` puts it
// in (after the cell has its preview, `shown`), if the window is still open on that line; the note's Undo and
// "Replace it there too" follow. Undo and the other rows are changed by the path alone (later edits stay).
export class Replacer {
  done = $state.raw<Done | null>(null);
  #waiting: { i: number; from: string; edit: ClipEdit } | null = null;
  constructor(private cell: {
    files: () => string[]; whole: () => Row | undefined; editing: () => number | null; rows: Rows | null; dir: () => FileSystemDirectoryHandle;
    onChange: (files: string[], line?: string) => void; onNotice: (message: string) => void; shown: (path: string, file: File) => Promise<void>;
  }) {}

  start(i: number, edit: ClipEdit) {
    this.#waiting = { i, from: readFileRef(this.cell.files()[i] ?? '').target, edit };
  }
  cancel() {
    this.#waiting = null;
  }
  #picture(name: string): boolean {
    if (PICTURE.test(name)) return true;
    this.cell.onNotice(`Replace takes a picture (JPEG, PNG, WebP, BMP or AVIF): ${name.split('/').at(-1)} isn't one.`);
    return false;
  }
  // A file from this computer: taken as the browser shows it (a phone's HEIC as a JPEG), copied in beside the old one.
  async chosen(picked: File | undefined) {
    const w = this.#waiting;
    if (!w || !picked) return;
    let path = '';
    try {
      const { file, said } = await usable(picked);
      if (said) this.cell.onNotice(said);
      if (!this.#picture(file.name)) return;
      path = await addAsset(this.cell.dir(), file);
      await this.cell.shown(path, file);
    } catch (e) {
      return this.cell.onNotice(path ? problem(`${path.slice(7)} is in the folder but can't be shown, so nothing was replaced.`, 'replacing a picture', e)
        : problem("Couldn't copy it into the script's folder.", 'replacing a picture', e));
    }
    this.#swap(w, path);
  }
  // A file from Reuse a file (already copied into this script's folder).
  async reused(added: { line: string }[]) {
    const w = this.#waiting, path = added[0] && readFileRef(added[0].line).target;
    if (!w || !path || !this.#picture(path)) return;
    try {
      const file = await assetFile(this.cell.dir(), path);
      if (!file) throw new Error('not found');
      await this.cell.shown(path, file);
    } catch (e) {
      return this.cell.onNotice(problem(`${path.split('/').at(-1)} can't be read, so nothing was replaced.`, 'replacing a picture', e));
    }
    this.#swap(w, path);
  }
  #swap({ i, from, edit }: { i: number; from: string; edit: ClipEdit }, to: string) {
    if (this.#waiting?.i !== i || this.#waiting.from !== from) return; // another Replace started since
    this.#waiting = null;
    const files = this.cell.files(), whole = this.cell.whole();
    // Closed, or the line changed meanwhile: nothing is swapped (the copied file stays in the folder).
    if (!whole || this.cell.editing() !== i || readFileRef(files[i] ?? '').target !== from) return;
    if (to === from) return this.cell.onNotice(`That is ${from.split('/').at(-1)} already.`);
    const swapped = swapInRow({ ...whole, files: files.map((l, j) => (j === i ? withEdit(l, edit) : l)) }, i, from, to);
    if (!swapped) return this.cell.onNotice(`${to.split('/').at(-1)} is in this row already, so it can't take this picture's place.`);
    const kept = [edit.turn ? 'Turn' : '', edit.crop ? 'Crop' : ''].filter(Boolean);
    const others = this.cell.rows ? usedElsewhere(this.cell.rows.rows(), whole, from).map(({ row, n }) => ({ id: row.id, n })) : [];
    this.done = { i, from, to, text: replacedText(from, to, kept), others, also: null };
    this.cell.onChange(swapped.files, swapped.timeline);
  }
  // The other rows, looked up again now (the script may have been read again since); those no longer naming the old
  // file are left alone.
  also() {
    const d = this.done, rows = this.cell.rows;
    if (!d || !rows || d.also) return;
    const ids = new Set(d.others.map((o) => o.id));
    const changed = rows.rows().filter((r) => ids.has(r.id) && !r.files.some((l) => readFileRef(l.trim()).target === d.to) && renameInRow(r, d.from, d.to));
    const ns = d.others.filter((o) => changed.some((r) => r.id === o.id)).map((o) => o.n);
    this.done = { ...d, also: changed.map((r) => r.id), text: ns.length ? `${d.text} Also on ${rowsText(ns)}.` : d.text };
    if (changed.length) rows.changed();
  }
  undo() {
    const d = this.done, whole = this.cell.whole();
    if (!d || !whole) return;
    this.done = null;
    const rows = this.cell.rows;
    if (rows && d.also?.length) for (const r of rows.rows()) if (d.also.includes(r.id)) renameInRow(r, d.to, d.from);
    const back = { ...whole, files: [...this.cell.files()] };
    renameInRow(back, d.to, d.from);
    this.cell.onChange(back.files, back.timeline);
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
