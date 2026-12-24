// An open script's comments and flags (CR-6, out of Editor.svelte): the notes read from `.studio/comments/`, their
// threads and counts, and writing a new one. See notes.svelte.md.
import { autoResolve, replaced, type Entry as Resolve } from './autoresolve';
import { addNote, fieldText, flags, isOpen, listNotes, notesIn, sameKey, threads, TWIN_GAP, withNote, type Field, type Note, type Thread } from './comments';
import { plain } from './format';
import { typing, type Cell } from './typingcell.svelte';
import { problem } from './problems';
import { changedCells, ROW_COLUMNS } from './rowchange';
import { rows, type Row, type Script } from './script';
import { sense } from './sense';
import type { Act } from './steps';

// A whole row's columns as a comment on it keeps them (CM-12, lib/rowchange.md).
const rowCells = (row: Row): Record<string, string> =>
  Object.fromEntries(ROW_COLUMNS.map(([key]) => [key, key === 'speaker' ? row.speaker : fieldText(row, key)]));

// What it reads of the open script, as getters (each followed on its own), and how it tells the person.
type Open = { script: Script | null; dir: FileSystemDirectoryHandle | null; branch: string; name: string; notice: (message: string) => void };
type Entry = Omit<Note, 'v' | 'id' | 'when' | 'who'>;

export class Notes {
  #at: Open;
  list = $state<Note[]>([]); // comments, replies and resolves (Review): the ones the open branch shows (HI-4d)
  read = $state(false); // read once: till then the panels say "Reading comments…", not "No open comments"
  ends = $state<string[]>([]); // sends for review and official versions: holds made before one are over (RV-19)
  readonly threads = $derived(threads(this.list, false, this.ends));
  readonly open = $derived(this.threads.filter(isOpen)); // on hold (RV-19) and set aside (#780): not counted
  readonly held = $derived(this.threads.filter((t) => !t.resolved && t.held).length);
  // Flagged rows (AP-9), in row order; kept with the comments.
  readonly flagged = $derived(sense('editor: flagged', () => flags(this.list, this.#at.script ? rows(this.#at.script).map((row) => row.id) : [])));

  constructor(at: Open) {
    this.#at = at;
  }

  #listed = async (dir: FileSystemDirectoryHandle) => notesIn(await listNotes(dir), this.#at.branch);

  // On opening: the folder's notes, [] if they can't be read.
  async load(dir: FileSystemDirectoryHandle | null): Promise<void> {
    this.list = dir ? await this.#listed(dir).catch(() => []) : [];
    this.read = true;
  }

  // Read again (the check, History opening). `list` is only replaced when a note came or went, so Review isn't
  // redrawn every 5 s; a failed read keeps what is there.
  async refresh(dir: FileSystemDirectoryHandle): Promise<void> {
    const next = await this.#listed(dir).catch(() => this.list);
    if (next.length !== this.list.length || next.some((n, i) => n.id !== this.list[i].id)) this.list = next;
  }

  // A comment, reply, resolve or reopen, in this person's name. Returns false if it couldn't be written.
  // `files` are new files attached to it (RV-11). `as` is for a plugin's suggestion (PL-1c): its name, not the person's.
  add = async (entry: Entry, files: File[] = [], as = ''): Promise<boolean> => {
    const at = this.#at.dir;
    if (!at) return false;
    try {
      // Straight onto the screen: the folder isn't listed again (slow on a far drive); the check brings others' notes.
      // A comment or suggestion belongs to the branch it is made in (HI-4d); script.md's name none, as before. A flag
      // or unflag always names one, `''` for script.md: one that names none is from before, every branch's.
      const flag = entry.kind === 'flag' || entry.kind === 'unflag';
      const branch = flag || (this.#at.branch && (entry.kind === 'comment' || entry.kind === 'suggestion')) ? { branch: this.#at.branch } : {};
      const full = { ...entry, ...this.#line(entry), ...branch, who: as || this.#at.name };
      // CM-9 (#778): the same comment again, while the first is still open (a retry after a write that did land, or
      // a draft sent twice), isn't written again. Same as the card's words now (an edited card is not the same), and
      // only within TWIN_GAP of its newest twin, as threads() groups them: the same words later are a new card (KP-60).
      // One on hold is written (it is asked again). Deleting or undeleting a card does the same to its twins, theirs
      // first, so a failure part way leaves the card as it was.
      if (!files.length && (full.kind === 'comment' || full.kind === 'suggestion')) {
        const key = sameKey(full);
        const now = Date.now();
        const when = new Map(this.list.map((n) => [n.id, Date.parse(n.when)]));
        const recent = (t: Thread) => [t.comment.id, ...(t.twins ?? [])].some((id) => now - (when.get(id) ?? -Infinity) <= TWIN_GAP);
        if (this.threads.some((t) => !t.resolved && !t.held && sameKey(t.comment) === key && recent(t))) return true;
      }
      const twins = full.kind === 'delete' || full.kind === 'undelete' ? threads(this.list, true, this.ends).find((t) => t.comment.id === full.about)?.twins ?? [] : [];
      for (const about of [...twins, full.about]) {
        const added = await addNote(at, about === full.about ? full : { ...full, about }, undefined, files);
        if (this.#at.dir === at) this.list = withNote(this.list, added);
      }
      return true;
    } catch (e) {
      this.#at.notice(problem("That couldn't be saved. If the shared folder is still syncing, wait a moment and try again.", 'saving a comment', e));
      return false;
    }
  };

  #row(row: string | undefined) {
    return row && this.#at.script ? rows(this.#at.script).find((r) => r.id === row) : undefined;
  }

  // The cell's text now (as saved, marks and equations kept, as History compares), or undefined when the row isn't in
  // the open script.
  #cell(row: string | undefined, field: Field = 'dialogue'): string | undefined {
    const found = this.#row(row);
    return found ? fieldText(found, field) : undefined;
  }

  // CM-3: a comment on words keeps its cell (`line`); a hand Resolve of one that kept it writes the cell then and now.
  // CM-12: a comment on a whole row keeps its columns (`cells`); a hand Resolve of one writes those that changed.
  // A comment on a row's timeline block keeps neither. One that came into this branch with a join (`from`) kept its
  // own branch's cell: comparing it with this branch's would show the branches' differences as edits, so it writes none.
  #line(entry: Entry): Partial<Note> {
    if (entry.kind === 'comment') {
      if (entry.on) return {};
      if (!entry.quote) {
        const found = this.#row(entry.row);
        return found ? { cells: rowCells(found) } : {};
      }
      const line = this.#cell(entry.row, entry.field);
      return line === undefined ? {} : { line };
    }
    if (entry.kind !== 'resolve' || entry.why) return {};
    const c = this.threads.find((t) => t.comment.id === entry.about)?.comment;
    if (!c || c.from) return {};
    if (c.cells && typeof c.cells === 'object') {
      const found = this.#row(c.row);
      return found ? { changed: changedCells(c.cells, rowCells(found)) } : {};
    }
    const now = c.line === undefined ? undefined : this.#cell(c.row, c.field);
    return now === undefined ? {} : { was: c.line, now };
  }

  #setFlag = (row: string, text: string | null) => this.add(text === null ? { kind: 'unflag', row } : { kind: 'flag', row, text });

  // Flags a row with a note (AP-9), or clears its flag (null). Each is a Ctrl+Z step (UX-15), given to `act`: back to
  // the flag as it was.
  async flag(row: string, text: string | null, act: (step: Act) => void): Promise<boolean> {
    const was = this.flagged.get(row)?.text ?? null;
    const done = await this.#setFlag(row, text);
    if (done && was !== text) act({ row, back: () => this.#setFlag(row, was), again: () => this.#setFlag(row, text) });
    return done;
  }

  // A save that deleted a row or replaced the words a comment is on resolves those comments, keeping what was there;
  // one that brings it back reopens them (RV-24, lib/autoresolve.ts). Words typed over in the cell still being typed
  // in wait until it is left (CM-2, `left`).
  saved = (before: string, after: string): void => {
    const at = this.#at.dir;
    const found = at ? autoResolve(this.threads, before, after, this.#at.name) : [];
    const cells = new Map(this.threads.map((t) => [t.comment.id, t.comment]));
    this.#resolve(found.filter((e) => !(e.why === 'replaced' && typing.is(cells.get(e.about ?? '')?.row, cells.get(e.about ?? '')?.field))));
  };

  // The cell typed in was left (CM-2, lib/typingcell.md): the open comments in it whose words were there when typing
  // started and are gone now are resolved, with the old and new words.
  left = (cell: Cell, now: string): void => {
    const [was, is] = [plain(cell.was), plain(now)];
    this.#resolve(this.threads.flatMap((t) => {
      const c = t.comment;
      const mine = !t.resolved && !t.deleted && c.row === cell.row && (c.field ?? 'dialogue') === cell.field && !!c.quote;
      return mine && was.includes(c.quote!) && !is.includes(c.quote!) ? [replaced(c.id, was, is, c.quote!, this.#at.name)] : [];
    }));
  };

  #resolve(found: Resolve[]) {
    const at = this.#at.dir;
    if (!at || !found.length) return;
    // A comment that came into this branch with a join (HI-4d) isn't resolved by this branch's edits: it leaves this
    // branch, and stays as it is in the one it was made in, where its words still are.
    const came = new Set(this.threads.filter((t) => t.comment.from).map((t) => t.comment.id));
    const entries = found.map((e) => (e.kind === 'resolve' && came.has(e.about ?? '') ? { kind: 'unfollow' as const, who: e.who, about: e.about, branch: this.#at.branch } : e));
    (async () => {
      for (const entry of entries) {
        const added = await addNote(at, entry);
        if (this.#at.dir === at && added.kind !== 'unfollow') this.list = withNote(this.list, added);
      }
      if (this.#at.dir === at && entries.some((e) => e.kind === 'unfollow')) await this.refresh(at);
    })().catch((e) => this.#at.notice(problem("The comments on what you deleted or replaced couldn't be marked resolved. Resolve them in Comments instead.", 'resolving comments', e)));
  }
}
