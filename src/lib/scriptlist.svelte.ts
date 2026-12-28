// The script list's facts (AP-40): each script's title, status and counts, remembered in this browser with a
// fingerprint of its files (names and dates, no file opened), so a script is read again only when its files changed.
// Scripts on screen are read first.

import { isAway } from './isaway';
import { fileOf, listing } from './read';
import { assetList, countMissing, findsBy } from './assets';
import { eachAtOnce } from './atonce';
import { flags, listNotes, notesIn } from './comments';
import { fileIn, readScript, scriptHead, type ScriptInfo } from './folder';
import { listBranches } from './branches';
import { forAll, pick, type BranchOut, type ForAll, type ForMe } from './forme';
import { outForReview, sinceSend } from './history';
import { News } from './news';
import { countWords } from './readtime.svelte';
import { keep, recall } from './remember';
import { parseScript, rows } from './script';
import { readSummary, sharedPrint, writeSummary } from './summary';
import { readTakes, takeLength } from './voice.svelte';
import { known, subdir, subpath } from './dirs';
import type { Voice } from './micring';

export type Counts = {
  missing: number; // files in the Files column not in the folder (EX-6)
  flagged: number; // flagged rows (AP-9)
  mine: ForMe; // what waits for you (RV-14)
  takeSeconds: number; // the takes' length (AP-12)
  words: number; // dialogue words in rows with no take, timed at the speaking speed when shown
  dirs: string[]; // the folders the Files column points into, part of the fingerprint
  voice?: Voice; // which rows have a take, for the ring round the mic (#241); missing in counts kept before it
  lines?: number; // open branches (YT-1c): the video may have been published from one, so the list looks; missing before it
};
export type Entry = ScriptInfo & { counts?: Counts };
// `shared`: a summary with these counts is in the script's folder (PF-12), so none needs writing.
type Kept = { print: string; entry: Entry; shared?: boolean };

// The news folder as this tab's list last saw it (PF-15), kept while the tab is open, so coming back to the list or
// to the window looks only at scripts with a new note (yours too), with a full look every 2 minutes.
const watching = new WeakMap<FileSystemDirectoryHandle, News>();

// Counted before the list showed replies (CM-5): replies waiting but none of their words kept, so read again.
const stale = (counts: Counts | undefined) => !counts?.voice || (counts.mine.replies > 0 && !counts.mine.said);

const WORKERS = 4; // scripts read at once: a network drive answers each call slowly, not several calls slowly

// The length as Play times it (lib/play.svelte.ts): the takes, plus read time for rows with none. Recorded once no
// row with dialogue is left without a take.
export function length(counts: Counts, wpm: number): { seconds: number; recorded: boolean } | null {
  const seconds = counts.takeSeconds + (counts.words / wpm) * 60;
  return seconds > 0 ? { seconds, recorded: counts.words === 0 } : null;
}

// Everything the list shows that comes from inside a script, read from its files; For me for everyone too, for the
// shared summary (PF-12).
async function readCounts(dir: FileSystemDirectoryHandle, me: string, status: string): Promise<Counts & { forAll: ForAll }> {
  const script = parseScript(await readScript(dir));
  const takes = await readTakes(dir);
  let takeSeconds = 0;
  let words = 0;
  const voice: Voice = [];
  for (const row of rows(script)) {
    const take = takes[row.id];
    const said = countWords(row.dialogue);
    if (take) takeSeconds += Math.max(0, takeLength(take));
    else words += said;
    voice.push(take ? Math.max(1, said) : -said);
  }
  const notes = notesIn(await listNotes(dir), ''); // the list reads script.md, so its own comments (HI-4d)
  // History only matters for a review or a send back, so an approved script's isn't read unless it has an open
  // branch (one may be in review, HI-4d), and the rest only back to the newest send for review (PF-3).
  const branches = (await listBranches(dir)).filter((b) => !b.closed);
  const versions = status === 'approved' && !branches.length ? [] : await sinceSend(dir);
  const sent = outForReview(versions);
  const record = sent?.branch ? branches.find((b) => b.id === sent.branch) : undefined;
  const out: BranchOut | null = record ? { id: record.id, name: record.name, who: sent!.sent.who } : null;
  const paths = assetList(script).flatMap((a) => (a.kind === 'path' ? [a.target] : []));
  const all = forAll(status, versions, notes, findsBy(script), out, rows(script).map((row) => row.id));
  return {
    missing: await countMissing(dir, script),
    flagged: flags(notes, rows(script).map((row) => row.id)).size,
    mine: pick(all, me),
    forAll: all,
    takeSeconds,
    words,
    voice,
    lines: branches.length,
    dirs: [...new Set(paths.map((p) => parts(p).slice(0, -1).join('/')))].sort(),
  };
}

const parts = (path: string) => path.split('/').filter((p) => p && p !== '.' && p !== '..');

// The names in a folder inside the script's, sorted; '-' when there is no such folder.
async function names(dir: FileSystemDirectoryHandle, path: string[]): Promise<string> {
  try {
    const at = await subpath(dir, path);
    const found: string[] = [];
    for (const { name } of await listing(at)) found.push(name);
    return found.sort().join('/');
  } catch {
    return '-';
  }
}

// Takes are rewritten when recorded again (lib/voice.svelte.ts), so their sizes and dates count, not only names.
async function takeDates(dir: FileSystemDirectoryHandle): Promise<string> {
  try {
    const handles: FileSystemFileHandle[] = [];
    for (const handle of await listing(await subdir(dir, 'voice'))) {
      if (handle.kind === 'file' && handle.name.endsWith('.json')) handles.push(handle as FileSystemFileHandle);
    }
    const found = await eachAtOnce(handles, async (handle) => {
      const file = await fileOf(handle);
      return `${handle.name}:${file.size}:${file.lastModified}`;
    });
    return found.sort().join('/');
  } catch {
    return '-';
  }
}

// A script's fingerprint, apart from the folders its files are in: script.md's size and date, the names in History,
// comments and branches (written once, never changed: docs/studio-folder.md) and the takes. Null when there's no
// script.md. A script with no branches keeps the fingerprint it had before branches counted, so it isn't read again.
async function basePrint(dir: FileSystemDirectoryHandle): Promise<string | null> {
  const [file, versions, comments, takes, branches] = await Promise.all([
    fileIn(dir, 'script.md'),
    names(dir, ['.studio', 'versions']),
    names(dir, ['.studio', 'comments']),
    takeDates(dir),
    names(dir, ['.studio', 'branches']),
  ]);
  if (!file) return null;
  const print = [`${file.size}:${file.lastModified}`, versions, comments, takes];
  return (branches === '-' ? print : [...print, branches]).join('\n');
}

// The names in the folders the Files column points into, for the missing count.
async function dirsPrint(dir: FileSystemDirectoryHandle, dirs: string[]): Promise<string> {
  return (await Promise.all(dirs.map((d) => names(dir, parts(d))))).join('\n');
}

// A short hash of a long fingerprint (FNV-1a), so the browser keeps little.
export function hash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36) + text.length.toString(36);
}

export class ScriptList {
  entries = $state.raw<Record<string, Entry>>({}); // by folder name
  here = $state.raw<Set<string> | null>(null); // the scripts in the folder, once looked at
  ready = $state(false); // every script's title and status is known (from this browser or its files)
  busy = $state(false); // checking the scripts' files
  #root: FileSystemDirectoryHandle;
  #me: string;
  #kept: Record<string, Kept>;
  #onScreen = new Set<string>();
  #running = false;
  #again = false;
  #stopped = false;
  #saving: ReturnType<typeof setTimeout> | undefined;

  constructor(root: FileSystemDirectoryHandle, me: string) {
    this.#root = root;
    this.#me = me;
    this.#kept = this.#recall();
    const entries: Record<string, Entry> = {};
    for (const [name, kept] of Object.entries(this.#kept)) entries[name] = kept.entry;
    this.entries = entries;
    this.ready = Object.keys(entries).length > 0;
  }

  // A row came into view or left it: rows on screen are checked first.
  seen(name: string, on: boolean) {
    if (on) this.#onScreen.add(name);
    else this.#onScreen.delete(name);
  }

  // Stops reading (the list was left), keeping what was read so far.
  stop() {
    this.#stopped = true;
    this.#keep();
  }

  // Lists the folder and checks every script, reading only those whose files changed. Throws when the folder
  // itself can't be read. Asked again while running: runs once more after.
  async refresh(): Promise<void> {
    if (this.#running) {
      this.#again = true;
      return;
    }
    this.#running = this.busy = true;
    try {
      do {
        this.#again = false;
        await this.#pass();
      } while (this.#again && !this.#stopped);
    } finally {
      this.#running = this.busy = false;
    }
  }

  async #pass() {
    if (!watching.has(this.#root)) watching.set(this.#root, new News(this.#root));
    const fresh = await watching.get(this.#root)!.look(); // null: look at every script
    const folders: FileSystemDirectoryHandle[] = [];
    for (const entry of await listing(this.#root)) {
      if (entry.kind === 'directory' && !entry.name.startsWith('.')) folders.push(await known(this.#root, entry as FileSystemDirectoryHandle));
    }
    const here = new Set(folders.map((f) => f.name));
    this.here = here;
    // The drive down (LF-2b): scripts not kept on this computer stay on the list, as this browser last knew them.
    if (!isAway(this.#root)) this.entries = Object.fromEntries(Object.entries(this.entries).filter(([name]) => here.has(name)));
    // Scripts this browser hasn't seen: whole from their shared summary when it still matches their files (PF-12),
    // otherwise their title and status first, all of them, so the list shows whole.
    const unknown = folders.filter((f) => !this.entries[f.name]);
    const done = new Set<string>();
    const tried = new Map<string, string | null>(); // fingerprints already taken, for scripts with no summary to use
    await this.#each(unknown, async (dir) => {
      const base = await basePrint(dir).catch(() => undefined);
      if (base !== undefined && (await this.#fromSummary(dir, base).catch(() => false))) return void done.add(dir.name);
      if (base !== undefined) tried.set(dir.name, base);
      const head = await scriptHead(dir).catch(() => null);
      if (head) this.#put(dir.name, head);
    });
    this.ready = true;
    // Then each script's counts (only those with news, or never counted), those on screen first.
    const due = (fresh ? folders.filter((f) => fresh.has(f.name) || stale(this.#kept[f.name]?.entry.counts)) : folders)
      .filter((f) => !done.has(f.name));
    await this.#each(due, (dir) => this.#check(dir, tried), true);
    this.#keep();
  }

  // Shows a script from its shared summary if the summary's fingerprint is its files' now. False when there's none,
  // or it is older than the files (then the script is read the slow way).
  async #fromSummary(dir: FileSystemDirectoryHandle, base: string | null): Promise<boolean> {
    if (base === null) return false;
    const summary = await readSummary(dir);
    if (!summary?.counts.voice) return false; // left by an app before the mic's ring (#241): read the slow way
    const dirs = await dirsPrint(dir, summary.counts.dirs);
    if (summary.print !== (await sharedPrint(base, dirs))) return false;
    const counts = { ...summary.counts, mine: pick(summary.forAll, this.#me) };
    if (stale(counts)) return false; // left before the list showed replies (CM-5)
    const entry: Entry = { ...summary.head, path: [dir.name], counts };
    this.#kept[dir.name] = { print: hash([this.#me, base, dirs].join('\n')), entry, shared: true };
    this.#put(dir.name, entry);
    this.#saving ??= setTimeout(() => this.#keep(), 3000);
    return true;
  }

  // Runs `work` on each folder, a few at once; with `screenFirst`, those on screen go ahead of the rest.
  async #each(folders: FileSystemDirectoryHandle[], work: (dir: FileSystemDirectoryHandle) => Promise<void>, screenFirst = false) {
    const queue = [...folders];
    const next = () => {
      if (this.#stopped) return undefined;
      const i = screenFirst ? queue.findIndex((f) => this.#onScreen.has(f.name)) : -1;
      return queue.splice(i >= 0 ? i : 0, 1)[0];
    };
    await Promise.all(Array.from({ length: WORKERS }, async () => {
      for (let dir = next(); dir; dir = next()) await work(dir);
    }));
  }

  // `tried`: scripts whose fingerprint was just taken and summary found unusable, this round.
  async #check(dir: FileSystemDirectoryHandle, tried: Map<string, string | null>) {
    try {
      const kept = this.#kept[dir.name];
      const base = tried.has(dir.name) ? tried.get(dir.name)! : await basePrint(dir);
      if (base === null) return this.#drop(dir.name);
      const known = kept?.entry.counts;
      if (kept && known && !stale(known) && kept.print === hash([this.#me, base, await dirsPrint(dir, known.dirs)].join('\n'))) {
        if (this.entries[dir.name] !== kept.entry) this.#put(dir.name, kept.entry);
        // Counted before summaries were shared (PF-12): read once more below if nobody has left one yet.
        if (kept.shared) return;
      }
      // Someone else's list may have read it already (PF-12).
      if (!tried.has(dir.name) && (await this.#fromSummary(dir, base))) return;
      const head = await scriptHead(dir);
      if (!head) return this.#drop(dir.name);
      const { forAll, ...counts } = await readCounts(dir, this.#me, head.status);
      const entry = { ...head, counts };
      const dirs = await dirsPrint(dir, counts.dirs);
      const { path: _path, ...rest } = head;
      const shared = await writeSummary(dir, {
        print: await sharedPrint(base, dirs), head: rest, forAll, who: this.#me,
        counts: { missing: counts.missing, flagged: counts.flagged, takeSeconds: counts.takeSeconds, words: counts.words, voice: counts.voice, dirs: counts.dirs, lines: counts.lines },
      });
      this.#kept[dir.name] = { print: hash([this.#me, base, dirs].join('\n')), entry, shared };
      this.#put(dir.name, entry);
      // Kept every few seconds too, so a first visit's reading isn't lost if the tab closes halfway.
      this.#saving ??= setTimeout(() => this.#keep(), 3000);
    } catch {
      // Mid-sync: read next time.
    }
  }

  #put(name: string, entry: Entry) {
    this.entries = { ...this.entries, [name]: entry };
  }

  #drop(name: string) {
    delete this.#kept[name];
    const { [name]: _gone, ...rest } = this.entries;
    this.entries = rest;
  }

  get #key() {
    return `script-list:${this.#root.name}`;
  }

  #recall(): Record<string, Kept> {
    try {
      const kept = JSON.parse(recall(this.#key) || '{}');
      return kept && typeof kept === 'object' ? kept : {};
    } catch {
      return {};
    }
  }

  #keep() {
    clearTimeout(this.#saving);
    this.#saving = undefined;
    if (isAway(this.#root)) return; // what is remembered is the team's folder, not the copy here
    const here = new Set(Object.keys(this.entries));
    for (const name of Object.keys(this.#kept)) if (!here.has(name)) delete this.#kept[name];
    keep(this.#key, JSON.stringify(this.#kept));
  }
}
