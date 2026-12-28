// One open script on disk (FX-2, docs/studio-folder.md): reading it, saving this person's changes as change files,
// folding in everyone else's, "… is editing", and, on the keeper's computer, script.md and History. The screens are
// Editor.svelte's; this file has no page of its own.
import { untrack } from 'svelte';
import { sense } from './sense';
import { askAccess, hasAccess } from './remember';
import { branchFolder } from './branches';
import { readScript, scriptAt, writeScriptFile } from './folder';
import { frontValue, giveIds, keepSame, parseScript, setFrontValue, withAuthor, writeScript, type Script } from './script';
import { fileName, isEditing, readEditing, othersEditing, whoWasHere, writeEditing, writerOf, type Editing, type Seen } from './editing';
import { addVersion, ARCHIVED, heads, listVersions, nextName, officialName, OUTSIDE, PUBLISHED, recentVersions, sendVersion, sha256, UNARCHIVED, UNPUBLISHED, type Series, type Version } from './history';
import { merge, type Merged, type Side } from './merge';
import { diff, fold } from './changes';
import { tidyHistory } from './pack';
import { fromStamp, isStale, listChanges, readChange, readFolded, removeChange, writeChange, writeFolded } from './changefiles';
import { Started } from './started';
import { settle, Steps, type Act, type Place } from './steps';
import { follow } from './news';
import { errorText, problem } from './problems';
import type { SentNote } from './backnotes';
import { knob } from './knobs';
import { isAway } from './isaway';
import { listing, readText } from './read';

// How long typing waits before it is saved (the user's pick: 30 s, or at once with Ctrl+S). Tests make it shorter
// through `save-every` in this browser's storage.
const SAVE_EVERY = knob('save-every', 30_000);
const RETRY_AFTER = 6000; // a failed save, tried again
const ENTRY_EVERY = 5 * 60 * 1000; // a History entry at most every 5 minutes of editing (docs/studio-folder.md)
const TIDY_EVERY = 10 * 60 * 1000; // History looked at for packing this often, when there's nothing to pack
const KEEP_CHANGES = 2 * 60 * 1000; // change files already in script.md are removed once this old

// saved: all written. waiting: changes not written yet. saving. failed: the last write failed (tried again).
// conflict: someone else changed a place you changed too, waiting for the person to pick (`clash`).
// locked: the browser took back its OK to edit the folder; only a click (Allow editing) can ask again.
/** The top bar's copy icon (AP-41) copies what went wrong behind this. */
export const SAVE_FAILED = "Couldn't save, trying again";
// Where a script stands in review (RV-3), or Published (YT-1).
export type Stand = 'draft' | 'in review' | 'approved' | 'published' | 'archived';
export type Status = 'saved' | 'waiting' | 'saving' | 'failed' | 'conflict' | 'locked';

// `name`: the other person's or the copy's name, wherever it shows, covered in Feedback's picture.
export type Clash = { merged: Merged; heading: string; mineLabel: string; theirsLabel: string; combined: string; copy?: string; name?: string; unsent?: boolean };

/** Typing not in the folder yet, kept in this browser: `text`, typed on `base`. Of the edits made while the drive was
 * down: `typed`, what of them was never saved here, `on` the text that outage began with; `in`, they are in the copy
 * on this computer already. */
export type Backup = { base: string; text: string; typed?: Backup & { on: string }; in?: true };
export const backupKey = (folder: FileSystemDirectoryHandle, path: string[], branch: string) => `unsaved:${folder.name}/${path.join('/')}${branch && `#${branch}`}`;
/** Edits made while the drive was down (lib/sendback.ts), under a key of their own: they go once they are saved or
 * picked between, never for newer typing. */
export const unsentKey = (folder: FileSystemDirectoryHandle, path: string[], branch: string) => `unsent:${backupKey(folder, path, branch)}`;

// The savers of screens closed because their drive went (LF-2b) write nothing more: a retry once it is back would put
// the text as it was then over what others wrote meanwhile. Counted for each folder; a saver made after is a new one.
const stops = new WeakMap<FileSystemDirectoryHandle, number>();
export const stopSaving = (folder: FileSystemDirectoryHandle): void => void stops.set(folder, (stops.get(folder) ?? 0) + 1);

export class Saving {
  dir = $state<FileSystemDirectoryHandle | null>(null);
  branch = $state(''); // the branch worked in (HI-4c, lib/branches.ts): '' is script.md, the first working branch
  work: FileSystemDirectoryHandle | null = null; // where the text, the change files and "… is editing" are: `dir`, or the branch's folder
  script = $state<Script | null>(null);
  status = $state<Status>('saved');
  clash = $state<Clash | null>(null);
  editors = $state<string[]>([]); // other people with this script open
  seen = $state<Seen[]>([]); // everyone else who has been here, newest first (AP-37)
  problem = $state(''); // why the last save failed, in the browser's words, for the person to report
  folding = $state(''); // whose changes are being folded in right now (a spinner beside "… is editing")
  shared = ''; // the script as everyone has it: script.md plus every change file folded in, this person's too
  last: Version | null = null; // the newest History entry this page knows of
  started = new Started(); // each row's words on opening, moved along by others' changes (AP-38)
  steps = new Steps(); // Ctrl+Z and Ctrl+Y in Write (lib/steps.ts)
  saved: (before: string, after: string) => void = () => {}; // this person's save, from what to what (RV-24)
  #seen = new Set<string>(); // change files already in `shared`
  #authors = new Set<string>(); // whose changes are in `shared` since the last History entry
  #entries: Editing[] = []; // everyone's "… is editing" files, from the last check
  #listed: Version[] | null = null; // History as the last sync listed it (keepers only), for the check's tab counts
  #wrote = ''; // script.md as this page last read or wrote it, to tell an edit made outside the app
  #started: Promise<void> = Promise.resolve(); // History found or started on opening (sets `last`)
  #timer: ReturnType<typeof setTimeout> | undefined;
  #saving: Promise<void> = Promise.resolve(); // the save being written, for saveWaiting
  // A status change in progress: leaving waits for its History entry, or a quick switch of tab made a second entry
  // ("Changed the status") beside it.
  #changingStatus: Promise<void> = Promise.resolve();
  #since = new Date().toISOString();
  #stopsAt = 0; // `stops` when this one was made
  #ended = false;
  #unsentKey = '';
  #settling = false; // the edits under it are in the page: they go once that is saved
  #picked = false; // and were picked between
  #backupKey = ''; // where typing not saved yet is kept in this browser, in case the page closes first
  #backupTimer: ReturnType<typeof setTimeout> | undefined;

  // name: a getter, since the Editor's props can go before its leaving is done. notice: a message for the person.
  // onEntry: a status change's History entry was written (the Editor reads Review's notes again).
  constructor(
    private folder: FileSystemDirectoryHandle,
    private name: () => string,
    private notice: (message: string) => void,
    private onEntry: () => void,
  ) {
    this.#stopsAt = stops.get(folder) ?? 0;
  }

  /** Nothing more is written, whatever is still waiting. */
  stop() {
    this.#ended = true;
    clearTimeout(this.#timer);
    clearTimeout(this.#backupTimer);
  }
  get #stopped(): boolean {
    return this.#ended || (stops.get(this.folder) ?? 0) !== this.#stopsAt;
  }

  // Opens the script: false when there is none at that path. Throws when it can't be read (mid-sync).
  // `branch`: the branch to work in; one that isn't in the folder (any more) opens script.md instead.
  open(path: string[], branch = ''): Promise<boolean> {
    return sense('open script', () => this.#open(path, branch));
  }

  async #open(path: string[], branch: string): Promise<boolean> {
    const found = await scriptAt(this.folder, path);
    if (!found) return false;
    const dir = found.dir;
    const work = (this.work = (branch && (await branchFolder(dir, branch))) || dir);
    this.branch = work === dir ? '' : branch;
    this.dir = dir;
    follow(this.folder, dir); // its writes leave a note in the news folder (PF-15)
    follow(this.folder, work, dir.name);
    // Set before the page shows, since typing can start before opening is done; what was kept is read first.
    this.#backupKey = backupKey(this.folder, path, this.branch);
    this.#unsentKey = unsentKey(this.folder, path, this.branch);
    const kept = readBackup(this.#backupKey);
    // script.md as finding the folder just got it (TS-3: two drive calls fewer); read again if it changed meanwhile.
    const text = work === dir ? await found.file.text().catch(() => readScript(work)) : await readScript(work);
    const folded = await readFolded(work).catch(() => null);
    for (const name of folded?.changes ?? []) this.#seen.add(name);
    this.shared = this.#wrote = text;
    this.load(text);
    this.steps.reset(this.#pageText(false));
    if (this.script) this.started.take(this.script);
    this.#started = this.#startHistory(dir, text, folded?.sha256 ?? '');
    await this.#started;
    await this.here();
    await this.readEditors();
    await this.#lookForCopies(work, text);
    // In line with saves (KP-34): typing while a slow folder opened saved beside this sync, and both made a History entry.
    await this.sync();
    const unsent = readBackup(this.#unsentKey);
    if (!unsent?.in || !isAway(this.folder)) this.#restoreBackup(unsent, true);
    // Asked about here: the copy on this computer is then made anew from this folder, without them.
    if (unsent?.in && !isAway(this.folder) && this.clash?.unsent) localStorage.setItem(this.#unsentKey, JSON.stringify({ ...unsent, in: undefined }));
    this.#restoreBackup(kept);
    return true;
  }

  // "… is editing": a new file for this person, with when they were last here and what they last wrote. Leaving,
  // a last one marked `left` ("Sam was here", AP-37); the name and folder are passed then, as the props may be gone.
  async here(left = false, who = this.name(), dir = this.work) {
    if (!dir) return;
    const now = new Date().toISOString();
    const entry: Editing = { v: 1, who, since: this.#since, seen: now, last_written: await sha256(this.#wrote), ...(left ? { left: now } : {}) };
    await writeEditing(dir, entry).catch(() => {});
  }

  // Back from away (PF-14, lib/away.ts): the "… is editing" file stopped, so others may have taken over as keeper.
  // Rejoins as the newest here, so a keeper who took over keeps script.md, as when a laptop wakes after the next one
  // took over; alone, this person is keeper again.
  async back() {
    this.#since = new Date().toISOString();
    await this.here();
  }

  // On opening: the newest version should match script.md. If not, the keeper wrote it since (its note says so),
  // or it was changed outside the app (Notepad), which gets its own entry. No versions: History starts.
  async #startHistory(dir: FileSystemDirectoryHandle, text: string, foldedSha: string) {
    try {
      const versions = await this.#mine(dir);
      const newest = versions.at(-1);
      const sha = await sha256(text);
      const matching = heads(versions).findLast((v) => v.sha256 === sha);
      if (!newest) this.last = await this.#add(dir, { parents: [], who: this.name(), kind: 'restart', text });
      else if (matching) this.last = matching;
      else if (sha === foldedSha) this.last = newest; // the app's own; its entry comes with the keeper's next one
      else {
        // Someone's last save that never got its entry (their laptop closed): credit it to them.
        const writer = writerOf(await readEditing(this.work!), sha, this.name());
        this.last = writer
          ? await this.#add(dir, { parents: [newest.id], who: writer, kind: 'edit', text })
          : await this.#add(dir, { parents: [newest.id], who: OUTSIDE, kind: 'outside', text });
      }
    } catch {
      // History can't be written (read-only folder?): editing still works.
    }
  }

  // This branch's versions, oldest first: a version is its branch's when it names it (none: script.md's). Read from
  // the recent ones, or from all of History when the branch has none there (a branch left alone for a while).
  async #mine(dir: FileSystemDirectoryHandle, recent?: Version[]): Promise<Version[]> {
    const here = (versions: Version[]) => versions.filter((v) => (v.branch ?? '') === this.branch);
    const found = here(recent ?? (await recentVersions(dir, '', this.branch)));
    return found.length || !this.branch ? found : here(await listVersions(dir));
  }

  // A new version, in this branch.
  #add(dir: FileSystemDirectoryHandle, entry: Parameters<typeof addVersion>[1]): Promise<Version> {
    return addVersion(dir, { ...entry, ...(this.branch ? { branch: this.branch } : {}) });
  }

  // On opening: a copy a sync tool (OneDrive) kept beside script.md (script-LAPTOP-SAM.md) is combined row by row, then saved as
  // a change of this person's; the copy is removed once that is saved.
  async #lookForCopies(dir: FileSystemDirectoryHandle, text: string) {
    try {
      for (const { name } of await listing(dir)) {
        if (!/^script-.+\.md$/i.test(name)) continue;
        const copy = await readText(dir, name);
        return this.#offer(merge(this.last?.text ?? text, text, copy), {
          heading: 'Two copies of this script were found', mineLabel: 'script.md', theirsLabel: name,
          mineName: 'script.md', theirsName: name, copy: name, name,
        });
      }
    } catch {
      // Can't be read yet (mid-sync): looked at again next time the script opens.
    }
  }

  // Shows a combination, or takes it straight away when nothing clashes.
  async #offer(merged: Merged, o: { heading: string; mineLabel: string; theirsLabel: string; mineName: string; theirsName: string; copy?: string; name?: string; unsent?: boolean }) {
    if (!merged.clashes.length) return this.#take(merged.text({}), o.copy);
    const parts = [
      ...merged.onlyTheirs.map((n) => `row ${n} (only ${o.theirsName} changed it)`),
      ...merged.onlyMine.map((n) => `row ${n} (only ${o.mineName} changed it)`),
    ];
    this.clash = {
      merged, heading: o.heading, mineLabel: o.mineLabel, theirsLabel: o.theirsLabel, copy: o.copy, name: o.name, unsent: o.unsent,
      combined: parts.length ? `Also combined: ${parts.join(', ')}.` : '',
    };
    this.status = 'conflict';
  }

  // A combined script goes into the page and is saved at once, as this person's change.
  async #take(text: string, copy?: string) {
    this.clash = null;
    this.#show(text);
    if (this.status !== 'waiting') return this.#sent(); // theirs picked everywhere: nothing to save
    await this.save();
    if (copy && (this.status as Status) === 'saved') await this.work?.removeEntry(copy).catch(() => {}); // only once it is saved
  }

  // The person's picks in Conflict.svelte.
  resolve(picks: Record<string, Side>) {
    const clash = this.clash;
    if (clash?.unsent) this.#settling = this.#picked = true;
    if (clash) this.#take(clash.merged.text(picks), clash.copy);
  }

  // Others' change files that aren't in `shared` yet are folded in, oldest first: into `shared` as they are, and into
  // the page with this person's own unsaved changes kept; a place both changed is shown to pick (`clash`). Then the
  // keeper's work. The 5 s check, and on opening; in line with saves, which change `shared` too.
  sync(): Promise<void> {
    return this.#inLine(() => sense('sync', () => this.#sync()));
  }

  // After the one before it; one that throws is the caller's to hear, and the line goes on (a sync failing on opening,
  // now in line, would otherwise have stopped every save after it).
  #inLine(run: () => Promise<void>): Promise<void> {
    const done = this.#saving.then(run);
    this.#saving = done.catch(() => {});
    return done;
  }

  async #sync() {
    const dir = this.work;
    this.#listed = null;
    if (!dir || this.status === 'conflict' || this.status === 'locked') return;
    const names = await listChanges(dir).catch(() => []);
    let folded = '';
    for (const name of names) {
      if (this.#seen.has(name)) continue;
      const change = await readChange(dir, name);
      if (!change || (this.status as Status) === 'conflict') continue; // still being written: next time
      this.folding = folded = change.who;
      // A change from well before script.md was last written that isn't in the keeper's note: the keeper closed
      // between writing script.md and its note, so script.md most likely holds it already. Folding it again changes
      // nothing, except where a later change changed the same place: there script.md is kept, never asked about.
      const stale = await isStale(dir, name);
      const ours = fold(change.delta, this.shared);
      const before = this.shared;
      this.shared = ours.text(Object.fromEntries(ours.clashes.map((c) => [c.key, stale ? 'mine' : 'theirs'])));
      this.started.follow(before, this.shared);
      this.#seen.add(name);
      this.#authors.add(change.who);
      let merged = fold(change.delta, this.#pageText(false));
      // The kept text is worked out from the fold as it was: a `text` that called `merged.text` after `merged` was
      // replaced called itself for ever, and opening never ended (AR-9a).
      if (stale && merged.clashes.length) {
        const kept = merged.text(Object.fromEntries(merged.clashes.map((c) => [c.key, 'mine'])));
        merged = { ...merged, clashes: [], text: () => kept };
      }
      const who = fileName(change.who) === fileName(this.name()) ? 'You, earlier,' : change.who;
      if (merged.clashes.length) {
        await this.#offer(merged, { heading: `${who} and you both changed the same place`, mineLabel: 'Yours', theirsLabel: this.#label(change.who), mineName: 'you', theirsName: change.who, name: change.who });
      } else this.#show(merged.text({}));
    }
    if (folded) setTimeout(() => this.folding === folded && (this.folding = ''), 800); // long enough to be seen
    await this.#keep();
  }

  // Shows `text` in the page; what differs from `shared` is this person's, still to save.
  // `mine`: this person's own step (Restore), which Ctrl+Z can take back.
  #show(text: string, mine = false) {
    this.load(text);
    if (mine) this.steps.note(this.#pageText(false));
    else this.steps.sync(this.#pageText(false));
    if (text !== this.shared) this.changed();
  }

  // A change this person made in the page (the Editor's `changed`): a step for Ctrl+Z, then saved as any edit.
  // `key`: the box typed in, so typing on in it is the same step.
  edited(key?: unknown) {
    sense('edited', () => {
      if (this.script) this.steps.note(this.#pageText(false), key);
      this.changed();
    });
  }

  // A change made with a file outside the text (AS-10: a file renamed and the rows that name it): saved as any edit,
  // but not a step of its own. The act that made it (an Undo offer with `again`) takes back the file and rows together.
  apart() {
    if (this.script) this.steps.sync(this.#pageText(false));
    this.changed();
  }

  // Ctrl+Z (back) or Ctrl+Y: the step put into the page in place and saved as any edit. Returns where it landed
  // (for the cursor), null with nothing to do, or 'clash' when someone else changed that place since.
  // A take or flag (an `Act`) is handed back to be run, with its row.
  step(back: boolean): Place | Act | null | 'clash' {
    if (!this.script || this.status === 'conflict') return null;
    const now = this.#pageText(false);
    const text = back ? this.steps.undo(now) : this.steps.redo(now);
    if (text === null || text === 'clash' || typeof text !== 'string') return text;
    const place = settle(this.script, now, text);
    this.changed();
    return place;
  }

  // The Undo toast's delete, taken back where it is in the steps (lib/deletes.ts): put into the page and saved like a step.
  takeBack(mark: object): Place | null | 'clash' {
    if (!this.script || this.status === 'conflict') return null;
    const now = this.#pageText(false);
    const text = this.steps.takeBack(mark, now);
    if (text === null || text === 'clash') return text;
    const place = settle(this.script, now, text);
    this.changed();
    return place;
  }

  #label = (who: string) => (fileName(who) === fileName(this.name()) ? 'Yours, from before' : `${who}’s`);

  // The keeper: the one who opened the script first among those editing it now (the next takes over when they go).
  // Only the keeper writes script.md, so two computers never write it at once.
  #keeper(): boolean {
    const now = Date.now();
    const others = this.#entries.filter((e) => fileName(e.who) !== fileName(this.name()) && isEditing(e, now));
    const here = [...others, { who: this.name(), since: this.#since }];
    here.sort((a, b) => a.since.localeCompare(b.since) || a.who.localeCompare(b.who));
    return fileName(here[0].who) === fileName(this.name());
  }

  // The keeper's work: script.md brought up to `shared` (an edit made outside the app is folded in first), a note of
  // which change files it holds, a History entry every 5 minutes (or now, when leaving), and old change files
  // removed.
  async #keep(leaving = false) {
    const dir = this.work;
    if (!dir || this.status === 'conflict' || this.status === 'locked' || this.#stopped || !this.#keeper()) return;
    try {
      const now = await readScript(dir);
      if (now !== this.#wrote && now !== this.shared && (await readFolded(dir))?.sha256 !== (await sha256(now))) {
        // Changed outside the app since: folded in like anyone's change, and given its own History entry.
        const outside = diff(this.#wrote, now);
        if (outside) {
          const ours = fold(outside, this.shared);
          const before = this.shared;
          this.shared = ours.text(Object.fromEntries(ours.clashes.map((c) => [c.key, 'theirs'])));
          this.started.follow(before, this.shared);
          this.#wrote = now;
          const page = fold(outside, this.#pageText(false));
          if (page.clashes.length) {
            return this.#offer(page, { heading: 'Someone changed the script outside the app', mineLabel: 'Yours', theirsLabel: 'Outside the app', mineName: 'you', theirsName: OUTSIDE });
          }
          this.#show(page.text({}));
          await this.#record(now, OUTSIDE, true);
        }
      }
      if (this.#stopped) return; // the drive went and came back while script.md was read
      if (now !== this.shared) {
        await writeScriptFile(dir, this.shared);
        await writeFolded(dir, { sha256: await sha256(this.shared), changes: [...this.#seen] });
        this.#wrote = this.shared;
        await this.here();
      } else this.#wrote = now;
      await this.#record(this.shared, '', leaving);
      for (const name of await listChanges(dir)) {
        if (this.#seen.has(name) && Date.now() - Date.parse(fromStamp(name)) > KEEP_CHANGES) await removeChange(dir, name);
      }
      if (this.dir) this.#tidy(this.dir);
    } catch {
      // Tried again at the next check (the next keeper, if this computer goes).
    }
  }

  // History packed into chapters (PF-13, lib/pack.ts), one step at a time beside the keeper's work, never holding up a
  // save: again at the next check while there is more to do, otherwise every 10 minutes.
  #tidy(dir: FileSystemDirectoryHandle) {
    if (this.#tidying || Date.now() < this.#tidyAt || isAway(dir)) return; // the drive's own History is packed, not the copy here
    this.#tidying = true;
    tidyHistory(dir)
      .catch(() => false)
      .then((more) => {
        this.#tidyAt = more ? 0 : Date.now() + TIDY_EVERY;
        this.#tidying = false;
      });
  }
  #tidying = false;
  #tidyAt = 0;

  // A History entry for `text`: at most every 5 minutes, or now when `now` is set; after the newest entry, so two
  // people's entries follow one another. Credited to whoever's changes it holds.
  async #record(text: string, who: string, now: boolean) {
    await this.#started; // an edit made just after opening waits for History to start, or it gets no entry
    const dir = this.dir;
    if (!dir) return;
    const versions = await recentVersions(dir, '', this.branch);
    this.#listed = versions;
    const newest = (await this.#mine(dir, versions)).at(-1) ?? this.last;
    if (!newest || (await sha256(text)) === newest.sha256) return;
    if (!now && Date.now() - Date.parse(newest.when) < ENTRY_EVERY) return;
    const authors = who || [...this.#authors].join(' and ') || this.name();
    this.last = await this.#add(dir, { parents: [newest.id], who: authors, kind: who === OUTSIDE ? 'outside' : 'edit', text });
    this.#listed = [...versions, this.last];
    if (!who) this.#authors.clear();
  }

  // Leaving the script (or opening History): save what is waiting and put it in History.
  async leave() {
    await this.#changingStatus;
    await this.saveWaiting();
    // Typing that came in while that save was written (a slow folder, the person already back in Write) goes in too.
    for (let i = 0; i < 2 && this.status === 'waiting'; i++) await this.saveWaiting();
    if (this.status !== 'saved') return;
    // Nothing since the newest History entry this page knows (TS-2): Review and History open without waiting on the
    // drive. The keeper's look for an edit made outside the app still comes with the next check.
    if (this.last && (await sha256(this.shared)) === this.last.sha256) return;
    // In line with saves and the 5 s check: two History entries worked out at once could both be made.
    await (this.#saving = this.#saving.then(() => (this.#keeper() ? this.#keep(true) : this.#record(this.shared, '', true).catch(() => {}))));
  }

  // Puts an older version back as the script. False if it couldn't be written (a message is shown).
  // Returns the script as it was just before, for Undo (UX-11), or null when it couldn't be restored.
  async restore(version: Version): Promise<string | null> {
    if (!this.dir) return null;
    try {
      await this.leave();
      const before = this.shared;
      this.#show(version.text, true);
      await this.save();
      if (this.status !== 'saved') throw new Error('not saved');
      const when = new Date(version.when).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
      await this.#entry('restore', `Restored the version from ${when.replace(' AM', ' am').replace(' PM', ' pm')}`);
      return before;
    } catch (e) {
      this.notice(problem("That version couldn't be restored. If the shared folder is busy, wait a moment and try again.", 'restoring a version', e));
      return null;
    }
  }

  // Join Lines (HI-4b): the script becomes `text`, the newest save with cells taken from other versions (`from`,
  // their ids), as a version made from the newest and from them. Returns the script as it was, for Undo, or null.
  async join(text: string, from: string[]): Promise<string | null> {
    if (!this.dir) return null;
    try {
      await this.leave();
      const before = this.shared;
      this.#show(text, true);
      await this.save();
      if (this.status !== 'saved') throw new Error('not saved');
      await this.#entry('merge', 'Joined lines', { also: from });
      return before;
    } catch (e) {
      this.notice(problem("The lines couldn't be joined. If the shared folder is busy, wait a moment and try again.", 'joining lines', e));
      return null;
    }
  }

  // Undo of a restore (UX-11): the script as it was goes back into the page and is saved, as an ordinary save.
  async putBack(text: string) {
    this.#show(text, true);
    await this.save();
  }

  // An entry of its own kind, now, for the script as everyone has it.
  async #entry(kind: 'restore' | 'official' | 'review' | 'merge', note: string, { also = [], ...extra }: { message?: string; notes?: SentNote[]; official?: boolean; series?: Series; also?: string[]; link?: string; was?: string } = {}) {
    const dir = this.dir!;
    const newest = (await this.#mine(dir)).at(-1) ?? this.last;
    this.last = await this.#add(dir, { parents: [...(newest ? [newest.id] : []), ...also], who: this.name(), kind, text: this.shared, note, ...extra });
    this.#authors.clear();
    return this.last;
  }

  // An official version: the script as it is now, named. Returns null if it couldn't be written.
  async publish(official: string): Promise<Version | null> {
    if (!this.dir) return null;
    try {
      await this.leave();
      return await this.#entry('official', official, { series: 'w' });
    } catch (e) {
      this.notice(problem("The official version couldn't be published. If the shared folder is busy, wait a moment and try again.", 'publishing an official version', e));
      return null;
    }
  }

  // Review status (RV-3): saved at once, with a History entry.
  // `notes`: a send back's notes from the other reviewers (#248).
  async setStatus(to: Stand, note: string, message = '', notes: SentNote[] = [], video: { link?: string; was?: string } = {}) {
    const [dir, script] = [this.dir, this.script];
    if (!dir || !script) return;
    await this.leave();
    await (this.#changingStatus = this.#changeStatus(dir, script, to, note, message, notes, video));
  }

  // The published video (YT-1): Publish moves the status to Published by hand, as p1, p2 … in History with the link
  // and the status it had; Unpublish puts that status back. True once it is saved.
  async publishVideo(link: string): Promise<boolean> {
    const was = this.script ? frontValue(this.script.front, 'status') || 'draft' : 'draft';
    if (was !== 'published') await this.setStatus('published', PUBLISHED, '', [], { link, was });
    return this.status === 'saved';
  }
  async unpublishVideo(): Promise<boolean> {
    if (!this.dir) return false;
    const was = (await this.#mine(this.dir, await listVersions(this.dir))).findLast((v) => v.note === PUBLISHED)?.was;
    await this.setStatus(was === 'in review' || was === 'approved' ? was : 'draft', UNPUBLISHED);
    return this.status === 'saved';
  }

  // Archived (Kiva, 2026-12-17, mock-up https://claude.ai/artifact/X3VjAvFqJW8LFgxxsf8q9e): put away by hand, with
  // the status it had in History; Unarchive puts that status back (as Unpublish does), a draft when none is found.
  async shelve(on: boolean): Promise<boolean> {
    if (!this.dir || !this.script) return false;
    const was = on ? frontValue(this.script.front, 'status') || 'draft' : (await this.#mine(this.dir, await listVersions(this.dir))).findLast((v) => v.note === ARCHIVED)?.was;
    await this.setStatus(on ? 'archived' : was === 'in review' || was === 'approved' || was === 'published' ? was : 'draft', on ? ARCHIVED : UNARCHIVED, '', [], on ? { was } : {});
    return this.status === 'saved';
  }

  async #changeStatus(dir: FileSystemDirectoryHandle, script: Script, to: Stand, note: string, message: string, notes: SentNote[], video: { link?: string; was?: string }) {
    script.front = setFrontValue(script.front, 'status', to);
    this.steps.sync(this.#pageText(false)); // not a step: Ctrl+Z never changes the status
    this.changed();
    await this.save();
    if (this.status !== 'saved') return; // a clash or a failed save: shown already
    try {
      // A send for review is also the next official version (r), unless nothing changed since the newest one (RV-9).
      // An approval always is one (ap, #240), even when nothing changed since the send: it marks what was approved.
      // So is a published video (p, YT-1): it marks the script the video was made from.
      // Unarchive only puts a status back: it makes no version.
      const series: Series | undefined = note === UNARCHIVED ? undefined : to === 'approved' ? 'ap' : to === 'published' ? 'p'
        : to === 'in review' && !sendVersion(await listVersions(dir), this.shared).still ? 'r' : undefined;
      await this.#entry('review', note, { message, notes, ...video, ...(series ? { official: true, series } : {}) });
      untrack(this.onEntry); // the new entry: the review note, or the marks start again from here
    } catch {
      // History can't be written: the status itself is saved.
    }
  }

  load(text: string) {
    // Ids are given now, not on save, so a row keeps the same id from its first save on.
    const parsed = giveIds(parseScript(text));
    // Blocks that didn't change stay the same objects, so Write keeps their boxes and the cursor (KP-24).
    parsed.blocks = keepSame(untrack(() => this.script?.blocks), parsed.blocks);
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.script = parsed;
    this.status = 'saved';
  }

  // Something was edited: saved within 30 s (not put off by more typing), or at once with Ctrl+S.
  changed() {
    if (this.status === 'conflict' || this.status === 'locked') return; // kept in the page, saved once that is settled
    if (this.status !== 'failed') this.status = 'waiting';
    this.#timer ??= setTimeout(() => this.save(), SAVE_EVERY);
    clearTimeout(this.#backupTimer);
    this.#backupTimer = setTimeout(() => this.#backup(), 1000);
  }

  // Typing not saved yet, kept in this browser (with what it was typed on), so a page closed before its save keeps
  // it: the next opening here folds it back in and saves it.
  #backup() {
    if (!this.#backupKey || !this.script) return;
    try {
      const text = this.#pageText(false);
      if (text === this.shared) localStorage.removeItem(this.#backupKey);
      else localStorage.setItem(this.#backupKey, JSON.stringify({ base: this.shared, text }));
    } catch {
      // Storage full or blocked: the 30 s save still keeps it.
    }
  }

  // The edits made while the drive was down are in the folder, or were picked between.
  #sent() {
    if (!this.#settling) return;
    this.#settling = false;
    try {
      const { base, text } = readBackup(this.#unsentKey) ?? {};
      // Saved on this computer isn't in the folder: what a teammate changed there may still have to be asked about.
      if (isAway(this.folder) && !this.#picked && base !== undefined) localStorage.setItem(this.#unsentKey, JSON.stringify({ base, text, in: true }));
      else localStorage.removeItem(this.#unsentKey);
    } catch {
      // Storage blocked: nothing was kept there.
    }
  }

  #restoreBackup(kept: Backup | null, unsent = false) {
    try {
      const delta = kept && diff(kept.base, kept.text);
      if (!delta || this.status === 'conflict' || this.status === 'locked') return; // typing while it opened keeps its own place
      const merged = fold(delta, this.#pageText(false));
      if (merged.clashes.length && unsent) return void this.#offer(merged, { heading: 'You and someone else changed the same place while the drive was down', mineLabel: 'Theirs', theirsLabel: 'Yours', mineName: 'someone else', theirsName: 'you', unsent });
      if (merged.clashes.length) return void this.#offer(merged, { heading: 'What you typed last time and a later change both changed the same place', mineLabel: 'Now', theirsLabel: 'Typed last time', mineName: 'the script now', theirsName: 'you, last time' });
      this.#settling ||= unsent;
      this.#show(merged.text({}));
      if ((this.status as Status) === 'saved') this.#sent(); // it was all in already
    } catch {
      // Nothing usable kept.
    }
  }

  // One save at a time: a second one started mid-write would write the same change twice.
  save(): Promise<void> {
    return this.#inLine(() => sense('save', () => this.#write()));
  }

  // What is typed, saved: a save already being written is waited for (without that, History opened mid-save got
  // no entry for it, and Print or Send for review read the script before it), then what is still waiting is saved.
  async saveWaiting() {
    // Until no save is left in line: one can be queued behind the one being waited for.
    let saving: Promise<void>;
    do await (saving = this.#saving);
    while (saving !== this.#saving);
    if (this.status === 'waiting' || this.status === 'failed') await this.save();
  }

  // The page as a script.md text. `forSave`: with this person among the authors and empty sections left out (a
  // copy: Write removes an empty section from the page once the cursor leaves it, AP-22).
  #pageText(forSave: boolean): string {
    // Read from the page as it is (CR-3): a copy of the whole script on every key cost more than writing it out.
    // `untrack`: whoever asks never comes to depend on every field of the script.
    if (!forSave) return untrack(() => writeScript(this.script!));
    const kept = $state.snapshot(this.script) as Script;
    kept.front = withAuthor(kept, this.name()).front;
    kept.blocks = kept.blocks.filter((b) => b.type === 'row' || b.title.trim() || b.note);
    return writeScript(kept);
  }

  // Saves what changed since `shared` as a new change file (never a file someone else could be reading).
  async #write() {
    if (this.#stopped || !this.work || !this.script || this.status === 'conflict' || this.status === 'locked') return;
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.status = 'saving';
    try {
      const text = this.#pageText(true);
      const delta = diff(this.shared, text);
      if (delta) {
        this.#seen.add(await writeChange(this.work, this.name(), delta));
        const before = this.shared;
        this.shared = text;
        this.saved(before, text);
        this.#authors.add(this.name());
        this.script.front = parseScript(text).front; // this person among the authors, in the page too
        this.steps.sync(this.#pageText(false));
      }
      this.problem = '';
      this.#backup();
      this.#sent();
      await this.#keep(); // before Saved shows, so on the keeper's computer Saved means script.md too
      // Edits typed while saving start another save.
      if (this.status === 'saving') this.status = 'saved';
    } catch (e) {
      // Retrying can't bring back a lost OK (the browser asks only from a click), so that waits for Allow editing.
      if (this.#stopped) return;
      this.#backup();
      if (!(await hasAccess(this.folder).catch(() => true))) return void (this.status = 'locked');
      this.problem = `Writing your changes: ${errorText(e)}`;
      problem(SAVE_FAILED, 'writing your changes', e);
      this.status = 'failed';
      this.#timer = setTimeout(() => this.save(), RETRY_AFTER);
    }
  }

  // Chrome and Edge take back the OK to edit the folder after the tab has been in the background a while. Checked
  // with the 5 s check and on coming back to the tab, so it shows before a save fails.
  async checkAccess(): Promise<boolean> {
    if (this.status === 'locked') return false;
    if (await hasAccess(this.folder).catch(() => true)) return true;
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.status = 'locked';
    return false;
  }

  // Allow editing (from a click): the browser asks, then what is in the page is saved.
  async allow() {
    if (!(await askAccess(this.folder).catch(() => false))) return;
    this.status = 'waiting';
    await this.save();
  }

  // History as the last sync listed it, once (PF-8): the 5 s check's tab counts use it instead of listing History
  // again. Null when that sync didn't list it (not the keeper, or nothing to keep).
  listed(): Version[] | null {
    const versions = this.#listed;
    this.#listed = null;
    return versions;
  }

  // The 5 s check: who else has the script open (and so who the keeper is).
  async readEditors() {
    if (!this.work) return;
    this.#entries = await readEditing(this.work).catch(() => this.#entries);
    this.editors = othersEditing(this.#entries, this.name());
    this.seen = whoWasHere(this.#entries, this.name());
  }

  // Saves what is waiting, then names the version the script is: "r3" while it is still that official version, ''
  // for a draft. Print and the exports carry it (EX-7).
  async version(): Promise<string> {
    await this.saveWaiting();
    return officialName(this.dir ? await listVersions(this.dir).catch(() => []) : [], this.shared);
  }

  // What Send for review (r) or Approve (ap) will make (RV-9, #240), for their panels: saves what is waiting, then
  // the next version's name, or "still r2" for a send when nothing changed (an approval always makes one).
  async nextVersion(series: 'r' | 'ap'): Promise<{ name: string; still: boolean }> {
    await this.saveWaiting();
    const versions = this.dir ? await listVersions(this.dir).catch(() => []) : [];
    return series === 'r' ? sendVersion(versions, this.shared) : { name: nextName(versions, 'ap'), still: false };
  }
}

function readBackup(key: string): Backup | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
