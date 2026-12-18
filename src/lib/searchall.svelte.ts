// Search across every script (IM-2, Kiva's picks 2026-12-18): the script list's box finds a word in each script's
// name and in its rows' Dialogue, On screen and Images & files, forgiving one typo per word (uFuzzy, as Files' Find).
// Each script.md is read once, the first time the box is used, and kept for the tab; only a script whose file changed
// is read again. Nothing is written to the folder.
import uFuzzy from '@leeoniya/ufuzzy';
import { eachAtOnce } from './atonce';
import { scriptAt } from './folder';
import { parseVersion } from './script';
import { shown, type ShownFile } from './shown';

export type Column = 'dialogue' | 'onScreen' | 'files';
// One row's words as they read: marks taken out, Files as their words, link names and file names.
export type RowText = { id: string; n: number; section: string } & Record<Column, string>;
export type Piece = { text: string; mark: boolean };
// A row that says it: the column shown, its words in pieces (`mark`: a match), and the words Write's Find is given.
export type Hit = { row: RowText; column: Column; pieces: Piece[]; word: string };
export type Found = { name: Piece[]; hits: Hit[] };

const COLUMNS: Column[] = ['dialogue', 'onScreen', 'files'];

// A Files line's words: a note as written, a link's name, a file's name (not its folders).
const fileText = ({ ref }: ShownFile): string => ref.label;

export function rowTexts(text: string): RowText[] {
  const out: RowText[] = [];
  let section = '';
  for (const b of parseVersion(text).blocks) {
    if (b.type === 'section') section = b.title;
    else {
      const { said, seen, files } = shown(b);
      out.push({ id: b.id, n: out.length + 1, section, dialogue: said, onScreen: seen, files: files.map(fileText).filter(Boolean).join(' · ') });
    }
  }
  return out;
}

// One wrong, extra, missing or swapped letter in a word of four letters or more; shorter words as typed.
const typos = new uFuzzy({ intraMode: 1 });
const wordsOf = (query: string) => query.trim().split(/\s+/).filter(Boolean);

// Which texts say every word of the query, in any order. Too many words for uFuzzy to try every order: plain matching.
function matching(texts: string[], query: string): Set<number> {
  const [idxs] = typos.search(texts, query.trim(), 1, 0);
  if (idxs) return new Set(idxs);
  const words = wordsOf(query).map((w) => w.toLowerCase());
  return new Set(texts.flatMap((t, i) => (words.every((w) => t.toLowerCase().includes(w)) ? [i] : [])));
}

// Where each word is in a text ([start, end) pairs), word by word.
function spans(text: string, query: string): [number, number][] {
  const out: [number, number][] = [];
  for (const word of wordsOf(query)) {
    const [, info] = typos.search([text], word, 0, Infinity);
    const r = info?.ranges?.[0];
    if (r) for (let i = 0; i < r.length; i += 2) out.push([r[i], r[i + 1]]);
    else {
      const at = text.toLowerCase().indexOf(word.toLowerCase());
      if (at >= 0) out.push([at, at + word.length]);
    }
  }
  return out.sort((a, b) => a[0] - b[0]);
}

// A long text is cut to start a little before its first match, at a space.
const LEAD = 48;
export function pieces(text: string, at: [number, number][]): Piece[] {
  let from = 0;
  if (at.length && at[0][0] > LEAD + 12) {
    const space = text.lastIndexOf(' ', at[0][0] - LEAD);
    from = space > 0 ? space + 1 : at[0][0] - LEAD;
  }
  const out: Piece[] = from ? [{ text: '…', mark: false }] : [];
  let i = from;
  for (const [s, e] of at) {
    if (e <= i) continue;
    if (s > i) out.push({ text: text.slice(i, s), mark: false });
    out.push({ text: text.slice(Math.max(s, i), e), mark: true });
    i = e;
  }
  if (i < text.length) out.push({ text: text.slice(i), mark: false });
  return out;
}

/** The rows that say every word of the query, in script order; each shows the column with the most words marked. */
export function hitsIn(rows: RowText[], query: string): Hit[] {
  if (!wordsOf(query).length) return [];
  const said = matching(rows.map((r) => COLUMNS.map((c) => r[c]).join('\n')), query);
  return rows.flatMap((row, i) => {
    if (!said.has(i)) return [];
    const best = COLUMNS.map((column) => ({ column, at: spans(row[column], query) })).reduce((a, b) => (b.at.length > a.at.length ? b : a));
    if (!best.at.length) return [];
    const [s, e] = best.at[0];
    return [{ row, column: best.column, pieces: pieces(row[best.column], best.at), word: row[best.column].slice(s, e) }];
  });
}

/** A script's name in pieces, marked where it says the query; null when it doesn't say every word. */
export function nameMatch(title: string, query: string): Piece[] | null {
  if (!wordsOf(query).length || !matching([title], query).size) return null;
  return pieces(title, spans(title, query));
}

type Kept = { stamp: string; rows: RowText[] };
const WORKERS = 4; // as the list reads its scripts (lib/scriptlist.svelte.ts)

// The words of every script in one folder, for this tab.
export class ScriptWords {
  rows = $state<Record<string, RowText[]>>({}); // by the script's path, joined with '/'
  left = $state(0); // scripts still to look at in this look
  private kept = new Map<string, Kept>();
  private looking: Promise<void> | null = null;
  private paths: string[][] = [];
  private again = false;
  private stopped = false;

  constructor(private root: FileSystemDirectoryHandle) {}

  /** Reads the scripts not read yet, and those whose script.md changed since. One look at a time: a call while one
   * runs looks again after it, at the scripts of the newest call. */
  look(paths: string[][]): Promise<void> {
    this.paths = paths;
    this.stopped = false;
    if (this.looking) return (this.again = true), this.looking;
    this.looking = (async () => {
      do {
        this.again = false;
        const now = this.paths;
        this.left = now.length;
        await eachAtOnce(now, async (path) => {
          if (this.stopped || this.again) return; // left the list, or a newer look waits: no more reading for this one
          await this.read(path).catch(() => {}); // mid-sync or gone: kept as it was, looked at next time
          if (now === this.paths) this.left--;
        }, WORKERS);
      } while (this.again && !this.stopped);
      this.left = 0;
      this.looking = null;
    })();
    return this.looking;
  }

  /** Leaving the list stops the reading, so it doesn't slow the script being opened (as ScriptList.stop). */
  stop() {
    this.stopped = true;
  }

  private async read(path: string[]) {
    const key = path.join('/');
    const at = await scriptAt(this.root, path);
    if (!at) return;
    const stamp = `${at.file.size} ${at.file.lastModified}`;
    if (this.kept.get(key)?.stamp === stamp) return;
    const rows = rowTexts(await at.file.text());
    this.kept.set(key, { stamp, rows });
    this.rows[key] = rows;
  }
}

const folders = new WeakMap<FileSystemDirectoryHandle, ScriptWords>();
export function wordsIn(root: FileSystemDirectoryHandle): ScriptWords {
  let got = folders.get(root);
  if (!got) folders.set(root, (got = new ScriptWords(root)));
  return got;
}
