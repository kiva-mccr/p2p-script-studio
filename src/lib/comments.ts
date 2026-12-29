// Review: comments, suggestions, replies, resolving and accepting, one file each in .studio/comments/ (docs/studio-folder.md), written once
// and never changed. What happens to one later (resolve, accept, reject, reopen) is a new file; the newest counts.
// Editing your own (RV-7) is the same: an `edit` (new text or replace) or a `delete` / `undelete` about one; only the
// author's count, and the newest counts.
// Flags on rows (AP-9) live there too: a `flag` (with its note) or an `unflag`; the newest about a row counts.
// On hold (RV-19): a `hold` about a comment or suggestion shelves it; a `reopen` takes it off hold. A hold lasts
// until the next send for review or official version after it (`ends`), then the comment is open again, marked `back`.
// Files on comments (RV-11): a comment's or reply's attached files are kept in .studio/files/<its id>/, written once;
// an edit lists the files it keeps and adds its own new ones under its own id.

import { dbName } from '../appname';
import { freeName } from './folder';
import { plain } from './format';
import { type Row } from './script';
import { shown } from './shown';
import { columnChanges, type ColumnChange } from './rowchange';
import { announce } from './news';
import { browserStore, nameKey } from './versioncache';
import { asNow } from './renamed';
import { subdir, subpath } from './dirs';
import { shelf } from './records';
import { sizeText } from './time';
import { randomId, writeFile } from './files';
import { usable } from './usable';

export type Field = 'dialogue' | 'on_screen' | 'files';
// An attached file (RV-11): `path` is inside the script's folder, `.studio/files/<note id>/<name>`.
export type Attachment = { name: string; path: string; size: number };
const MAX_FILE = 50 * 1024 * 1024; // 50 MB: bigger things go in OneDrive, as a link in the text
export type Note = {
  v: 1;
  id: string;
  kind:
    | 'comment' | 'reply' | 'resolve' | 'reopen' | 'suggestion' | 'accept' | 'reject' | 'flag' | 'unflag'
    | 'edit' | 'delete' | 'undelete' | 'hold' | 'follow' | 'unfollow';
  who: string;
  when: string; // 2026-11-09T14:30:00.123Z
  row?: string;
  field?: Field;
  quote?: string; // the selected text; empty for a comment on the whole field
  on?: 'timeline'; // made on the row's block of the storyboard timeline (SB-1), not on its text
  text?: string; // a comment's words, or a flag's note (may be empty)
  replace?: string; // a suggestion's new text for `quote`
  about?: string; // the comment a reply, resolve, reopen, hold, edit or delete is about
  // Branches (HI-4d): on a comment or suggestion, the branch it was made in (absent: script.md). On a flag or unflag,
  // the branch it was set in (`''`: script.md; absent: written before flags kept one, so every branch's). On a `follow` or
  // `unfollow`, the branch the comment `about` came into with a join (or left again, at the join's Undo).
  branch?: string;
  // On a `follow`: the name of the branch the comment came from. On a comment: worked out by notesIn(), never written.
  from?: string;
  // On a `follow`: it came along out of the way, from a branch a join closed (#780): folded under Open, not counted.
  // On a comment: worked out by notesIn(), never written.
  aside?: boolean;
  files?: Attachment[]; // a comment's or reply's files; on an edit, the whole new list
  // On a comment (CM-3): its cell as it read (plain) when the comment was made, so a hand Resolve can keep how it changed.
  line?: string;
  // On a comment on a whole row (CM-12): its columns as they read when it was made (`ROW_COLUMNS`' keys), for the same.
  cells?: Record<string, string>;
  // On a hand Resolve of a comment that kept `cells` (CM-12): the columns that changed since, each [then, now]; {} when
  // none did.
  changed?: Record<string, [string, string]>;
  // A resolve written by a save (RV-24, lib/autoresolve.ts): the row was deleted or the words it was on replaced.
  // A resolve with `was` and `now` but no `why` is a hand Resolve of a comment that kept its cell's `line` (CM-3): the
  // cell then and at Resolve.
  why?: 'deleted' | 'replaced';
  was?: string; // the deleted row's words, or the old words (or the cell when the comment was made, CM-3)
  now?: string; // the new words (replaced; or the cell at Resolve, CM-3)
  n?: number; // the deleted row's number then
  after?: string; // the row before the deleted one ('' if it was first), so it keeps its place in line order
  // Worked out by threads(), never written: when its author last edited it, and whether it is deleted.
  edited?: string;
  deleted?: boolean;
};
// resolved: done with (a resolved comment, or an accepted or rejected suggestion); by: who resolved or decided it.
// held: put on hold (RV-19), by whom and when; back: who had put it on hold, once a send or a version brought it back.
export type Thread = {
  comment: Note; replies: Note[]; resolved: boolean; by?: string; decision?: 'accepted' | 'rejected'; deleted?: boolean;
  held?: { who: string; when: string }; back?: string;
  gone?: Note; // resolved by a save that deleted its row or replaced its words (RV-24): that resolve
  change?: { was: string; now: string }; // resolved by hand (CM-3): its cell when the comment was made, and at Resolve
  rowChange?: ColumnChange[]; // a whole-row comment resolved by hand (CM-12): the columns that changed ([]: none did)
  done?: string; // when it was resolved, accepted or rejected (Resolved is sorted by it, newest first, RV-25)
  twins?: string[]; // the same comment written again (CM-9, #778): their ids, shown as this one card
  after?: string; // its row was deleted: the row that was before it ('' for the first), kept after a reopen (RV-24)
  aside?: string; // came along from a branch a join closed (#780): that branch's name; folded under Open, not counted
};
/** Open and counted: not resolved, not on hold (RV-19), not set aside from a closed branch (#780). */
export const isOpen = (t: Thread) => !t.resolved && !t.held && !t.aside;
/** The comments whose words a screen marks: the open ones, and the card picked when it is on hold or set aside (KP-123). */
export const markedOf = (all: Thread[], picked: string) => all.filter((t) => !t.deleted && (isOpen(t) || (t.comment.id === picked && !t.resolved)));
export type Flag = { row: string; text: string; who: string; when: string };

// Every note, oldest first. Files that can't be read (half-synced) are skipped.
// Each folder's notes read so far, by file name: a note is written once and never changed, so only new names are
// opened (the 5 s check read every one, every time). Null for a whole file that isn't a note; one that can't be read
// (half-synced) is left out, so it is tried again. Kept in this browser too (PF-9), by script folder and file name
// (as History is, HI-3), so a later visit opens only notes written since.
const read = new WeakMap<FileSystemDirectoryHandle, Map<string, Note | null>>();
const kept = browserStore<Note | null>(dbName('comments'));
// Notes this tab wrote, by file name, until a listing of the folder shows them: a save answers without listing the
// folder again (its note goes straight into the screen's list, `withNote`), and a listing that hasn't caught up yet
// (or that started before the write) still gives them, so they never drop off the screen.
const written = new WeakMap<FileSystemDirectoryHandle, Map<string, Note>>();
const writtenIn = (dir: FileSystemDirectoryHandle) => written.get(dir) ?? written.set(dir, new Map()).get(dir)!;

// A note's file name: its time to the second, then its id, so names sort oldest first.
const fileName = (note: Note) => `${note.when.replace(/\.\d+Z$/, 'Z').replace(/[-:]/g, '')}_${note.id}.json`;

/** `notes` (oldest first, as `listNotes` gives them) with `note` added in its place by file name. */
export function withNote(notes: Note[], note: Note): Note[] {
  if (notes.some((n) => n.id === note.id)) return notes;
  const name = fileName(note);
  const at = notes.findIndex((n) => fileName(n) > name);
  return at < 0 ? [...notes, note] : [...notes.slice(0, at), note, ...notes.slice(at)];
}

export async function listNotes(dir: FileSystemDirectoryHandle): Promise<Note[]> {
  if (!(await shelved.folder(dir))) return [];
  const names = await shelved.names(dir);
  const listed = new Set(names);
  const mine = writtenIn(dir);
  const had = read.get(dir) ?? new Map<string, Note | null>();
  const before = new Set(had.keys());
  const recalled = await kept.recall(names.filter((name) => !had.has(name)).map((name) => nameKey(dir, name)));
  const known = new Map<string, Note | null>();
  const fresh: [string, Note | null][] = [];
  const notes: Note[] = [];
  // Notes not known yet are read eight at a time (PF-10). One that can't be read whole yet is left out: the shared
  // folder may still be bringing it in, and the next listing reads it again.
  const unread = names.filter((name) => !had.has(name) && !recalled.has(nameKey(dir, name)) && !mine.has(name));
  const opened = new Map(await shelved.readAll(dir, unread));
  // Taken after the reads, so a note this tab wrote meanwhile is in the answer too.
  for (const name of mine.keys()) if (!listed.has(name)) names.push(name);
  // And so is every note another listing (or a save) came to know meanwhile: a faster listing may already have
  // cleared it from `mine`, and notes are never removed, so this slower one keeps it too.
  const now = read.get(dir) ?? had;
  for (const name of now.keys()) if (!before.has(name) && !listed.has(name) && !mine.has(name)) names.push(name);
  names.sort();
  for (const name of names) {
    const key = nameKey(dir, name);
    if (mine.has(name)) {
      known.set(name, mine.get(name)!);
    } else if (had.has(name)) {
      known.set(name, had.get(name)!);
    } else if (recalled.has(key)) {
      known.set(name, recalled.get(key)!);
    } else if (opened.has(name)) {
      known.set(name, opened.get(name)!);
      fresh.push([key, known.get(name)!]);
    } else if (now.has(name)) {
      known.set(name, now.get(name)!);
    }
    const note = known.get(name);
    if (note) notes.push(asNow(note, 'who')); // under the name its writer has now (ME-1, lib/renamed.md)
  }
  for (const name of listed) mine.delete(name); // listed at last: known from `read` from now on
  read.set(dir, known);
  void kept.keep(fresh);
  return notes;
}

// Writes a note; `attach` are new files for it (RV-11), copied first into .studio/files/<its id>/ and added to the
// end of `files`, so the note never names a file that isn't there. It answers once the note is written; the news
// note for other computers (lib/news.ts) is written after, in the background (it never fails: a lost one is found by
// the full look).
export async function addNote(
  dir: FileSystemDirectoryHandle,
  entry: Omit<Note, 'v' | 'id' | 'when'>,
  now = new Date(),
  attach: File[] = [],
): Promise<Note> {
  // Kept to the millisecond, so a resolve and a reopen in the same second still come in order. Names keep seconds.
  const when = now.toISOString();
  const note: Note = { v: 1, id: randomId(), ...entry, when };
  if (attach.length) note.files = [...(entry.files ?? []), ...(await saveFiles(dir, note.id, attach))];
  const name = fileName(note);
  // A write that says it failed may still have landed (a far shared drive can fail the close after the file is
  // there): then it is written, not an error, or the person tries again and the same comment is there twice (CM-9).
  await shelved.write(dir, name, note).catch(async (e) => {
    if ((await shelved.read(dir, name).catch(() => null))?.id !== note.id) throw e;
  });
  writtenIn(dir).set(name, note);
  read.get(dir)?.set(name, note);
  void kept.keep([[nameKey(dir, name), note]]);
  void announce(dir, 'comment');
  return note;
}

// Comments and suggestions with their replies, newest first; the newest resolve, accept, reject or reopen about
// each says where it stands. Edits by the author change the text; deleted ones (and a deleted comment's replies) are
// left out, unless `withDeleted` (Review keeps them for Undo, marked `deleted`). `ends` are the times of sends for
// review and official versions (`holdEnds`): a hold made before one of them is over (RV-19).
export function threads(notes: Note[], withDeleted = false, ends: string[] = []): Thread[] {
  const seen = new Set<string>(); // one card per id, even if a drive shows a note's file twice (CM-9)
  const list: Thread[] = notes
    .filter((n) => (n.kind === 'comment' || n.kind === 'suggestion') && !seen.has(n.id) && !!seen.add(n.id))
    .map((comment) => ({ comment: { ...comment }, replies: [], resolved: false, ...(comment.aside ? { aside: comment.from ?? 'a closed branch' } : {}) }));
  const byId = new Map(list.map((t) => [t.comment.id, t]));
  // CM-9: when each last changed state, was first resolved or decided, and was last deleted.
  const moved = new Map(list.map((t) => [t.comment.id, t.comment.when]));
  const firstDone = new Map<string, string>();
  const deletedAt = new Map<string, string>();
  const firstEdit = new Map<string, string>();
  const own = new Map<string, Note>(list.map((t) => [t.comment.id, t.comment])); // comments, suggestions and replies
  for (const note of byTime(notes)) {
    if (note.kind === 'follow' || note.kind === 'unfollow') continue; // where it shows, not what happened to it
    if (note.kind === 'edit' || note.kind === 'delete' || note.kind === 'undelete') {
      const target = own.get(note.about ?? '');
      if (!target || target.who !== note.who) continue; // only the author may change it
      if (note.kind === 'edit') {
        if (note.text !== undefined) target.text = note.text;
        if (note.replace !== undefined) target.replace = note.replace;
        if (note.files !== undefined) target.files = note.files;
        target.edited = note.when;
        if (!firstEdit.has(target.id)) firstEdit.set(target.id, note.when);
      } else (target.deleted = note.kind === 'delete'), target.deleted && deletedAt.set(target.id, note.when);
      continue;
    }
    const thread = note.about ? byId.get(note.about) : undefined;
    if (!thread) continue;
    if (note.kind === 'reply') {
      const reply = { ...note };
      thread.replies.push(reply);
      own.set(reply.id, reply);
      continue;
    }
    thread.held = thread.back = thread.gone = thread.change = thread.rowChange = undefined; // whatever happens to it next ends a hold
    moved.set(thread.comment.id, note.when);
    if ((note.kind === 'resolve' || note.kind === 'accept' || note.kind === 'reject') && !firstDone.has(thread.comment.id)) firstDone.set(thread.comment.id, note.when);
    if (note.kind === 'hold') thread.held = { who: note.who, when: note.when };
    else if (note.kind === 'reopen') (thread.resolved = false), (thread.decision = undefined), (thread.by = thread.done = undefined);
    else if (note.kind === 'resolve') {
      (thread.resolved = true), (thread.by = note.who), (thread.done = note.when), (thread.gone = note.why ? note : undefined);
      // (A file from the shared folder is untrusted: only words count.)
      if (!note.why && typeof note.was === 'string' && typeof (note.now ?? '') === 'string') thread.change = { was: note.was, now: note.now ?? '' };
      if (!note.why && note.changed && typeof note.changed === 'object') thread.rowChange = columnChanges(note.changed);
      if (note.why === 'deleted' && note.after !== undefined) thread.after = note.after;
    } else if (note.kind === 'accept' || note.kind === 'reject') {
      thread.resolved = true;
      thread.by = note.who;
      thread.done = note.when;
      thread.decision = note.kind === 'accept' ? 'accepted' : 'rejected';
    }
  }
  const times = ends.map(Date.parse);
  for (const t of list) {
    if (t.held && times.some((end) => end > Date.parse(t.held!.when))) (t.back = t.held.who), (t.held = undefined);
    t.deleted = !!t.comment.deleted;
    if (!withDeleted) t.replies = t.replies.filter((r) => !r.deleted);
  }
  const shown = twinsTogether(list, { moved, done: firstDone, gone: deletedAt, edit: firstEdit }, new Map(notes.map((n) => [n.id, n])));
  return (withDeleted ? shown : shown.filter((t) => !t.deleted)).reverse();
}

/** What makes two comments the same one written twice (CM-9, #778): same kind, person, branch, cell, words, text,
 * new words and files (name and size: every pasted screenshot is "image.png"), as first written (`n` is the note
 * from the file, before any edit). */
export function sameKey(n: Pick<Note, 'kind' | 'who' | 'branch' | 'row' | 'field' | 'quote' | 'on' | 'text' | 'replace' | 'files'>): string {
  return JSON.stringify([n.kind, n.who, n.branch ?? '', n.row ?? '', n.field ?? 'dialogue', n.quote ?? '', n.on ?? '', (n.text ?? '').trim(),
    n.replace ?? '', (n.files ?? []).map((f) => [f.name, f.size])]);
}

// A twin is written within this long of the one before it (a retry, a draft sent again): the same words much later
// are a new comment on the same spot (a second typo), its own card.
export const TWIN_GAP = 10 * 60 * 1000;
type Times = { moved: Map<string, string>; done: Map<string, string>; gone: Map<string, string>; edit: Map<string, string> };

// The same comment written more than once (CM-9, #778) shows as one card: a twin is the same `sameKey`, written
// within TWIN_GAP of the one before it, before any of them was resolved, decided or edited. The twin whose state changed
// last (a resolve, reopen, decision or hold, or else its writing) leads, so resolving it resolves them all, and the
// ones resolved one by one before stay resolved. A deleted twin leads only if all are. `twins` are the others still in
// the lead's state (not deleted; or, for a deleted lead, deleted with it), for Delete and Undo. Replies of every twin
// are gathered under it, oldest first. Nothing is written: the files stay as they are.
function twinsTogether(list: Thread[], at: Times, written: Map<string, Note>): Thread[] {
  const groups: Thread[][] = [];
  const open = new Map<string, Thread[]>(); // by key: the group a new twin may still join
  for (const t of [...list].sort((a, b) => (a.comment.when < b.comment.when ? -1 : a.comment.when > b.comment.when ? 1 : 0))) {
    const key = sameKey(written.get(t.comment.id) ?? t.comment);
    const group = open.get(key);
    const last = group?.[group.length - 1];
    const when = t.comment.when;
    // Not after one of them was resolved, decided or edited (KP-60): the same first words then are a new comment.
    const after = (m: Map<string, string>, g: Thread) => m.has(g.comment.id) && m.get(g.comment.id)! <= when;
    const joins = group && Date.parse(when) - Date.parse(last!.comment.when) <= TWIN_GAP && group.every((g) => !after(at.done, g) && !after(at.edit, g));
    if (joins) group.push(t);
    else open.set(key, groups[groups.push([t]) - 1]);
  }
  if (groups.length === list.length) return list;
  const hidden = new Set<Thread>();
  for (const group of groups) {
    if (group.length < 2) continue;
    const moved = (t: Thread) => at.moved.get(t.comment.id) ?? t.comment.when;
    const lead = group.reduce((a, b) => (a.deleted !== b.deleted ? (a.deleted ? b : a) : moved(b) >= moved(a) ? b : a));
    // A deleted lead's twins: the ones deleted with it (Delete writes theirs just before), not ones deleted long before.
    const goneAt = Date.parse(at.gone.get(lead.comment.id) ?? '') - 60_000;
    const withLead = (g: Thread) => g.deleted === lead.deleted && (!lead.deleted || Date.parse(at.gone.get(g.comment.id) ?? '') >= goneAt);
    lead.twins = group.filter((g) => g !== lead && withLead(g)).map((g) => g.comment.id);
    lead.replies = group.flatMap((g) => g.replies).sort((a, b) => (a.when < b.when ? -1 : a.when > b.when ? 1 : 0));
    for (const g of group) if (g !== lead) hidden.add(g);
  }
  return list.filter((t) => !hidden.has(t));
}

/** The notes a branch shows (HI-4d), oldest first as given: its own comments and suggestions (a note with no
 * `branch` is script.md's, `''`) and the ones that came into it with a join (the newest `follow` or `unfollow` about
 * one into this branch counts), each with everything about them. Flags and unflags are the branch's they name
 * (`''`: script.md's) or came into it the same way; one that names none (written before flags kept a branch) is
 * every branch's. A comment that came along is a copy with `from`, the name of the branch it came from. A script
 * whose notes name no branch but script.md gets `notes` back as it is. */
export function notesIn(notes: Note[], branch: string): Note[] {
  // A `follow` into script.md is about a named branch's note, so a list that names none holds no follow either.
  if (!branch && !notes.some((n) => n.branch)) return notes;
  const came = new Map<string, string>();
  const aside = new Set<string>(); // came along out of the way, from a branch a join closed (#780)
  for (const n of byTime(notes)) {
    if (!n.about || (n.branch ?? '') !== branch) continue;
    if (n.kind === 'follow') {
      came.set(n.about, n.from ?? '');
      if (n.aside) aside.add(n.about);
      else aside.delete(n.about);
    } else if (n.kind === 'unfollow') came.delete(n.about);
  }
  // Other branches' comments, and through them their replies and the rest. Found first: a reply written in the same
  // second as its comment can come before it in the list (names keep seconds).
  const top = (n: Note) => n.kind === 'comment' || n.kind === 'suggestion';
  const flag = (n: Note) => n.kind === 'flag' || n.kind === 'unflag';
  const elsewhere = (n: Note) => (top(n) || (flag(n) && n.branch !== undefined)) && (n.branch ?? '') !== branch && !came.has(n.id);
  const away = new Set(notes.filter(elsewhere).map((n) => n.id));
  return notes.flatMap((n) => {
    if (n.kind === 'follow' || n.kind === 'unfollow' || away.has(top(n) || flag(n) ? n.id : (n.about ?? ''))) return [];
    return top(n) && came.has(n.id) && (n.branch ?? '') !== branch ? [{ ...n, from: came.get(n.id) || 'another branch', ...(aside.has(n.id) ? { aside: true } : {}) }] : [n];
  });
}

/** The newest `flag` or `unflag` about each row, by row id. */
export function flagNotes(notes: Note[]): Map<string, Note> {
  const newest = new Map<string, Note>();
  for (const note of byTime(notes)) if ((note.kind === 'flag' || note.kind === 'unflag') && note.row) newest.set(note.row, note);
  return newest;
}

// The flagged rows among `rows` (the script's row ids, in order), in that order: the newest flag or unflag about
// each row decides. A flag on a row no longer in the script is left out (Undo of a delete brings it back).
export function flags(notes: Note[], rows: string[]): Map<string, Flag> {
  const newest = flagNotes(notes);
  const found = new Map<string, Flag>();
  for (const row of rows) {
    const note = newest.get(row);
    if (note?.kind === 'flag') found.set(row, { row, text: note.text ?? '', who: note.who, when: note.when });
  }
  return found;
}

// What a cell shows; files by their names, as in Write (a quote in Images & files is of what is shown).
export function fieldText(row: Row, field: Field): string {
  return field === 'files' ? shown(row).files.map((f) => f.ref.label).join('\n') : field === 'on_screen' ? row.onScreen : row.dialogue;
}

// A comment's quote is no longer in its row: it is on text that has since changed.
export function quoteGone(comment: Note, rows: Row[]): boolean {
  const row = rows.find((r) => r.id === comment.row);
  return !!comment.quote && (!row || !plain(fieldText(row, comment.field ?? 'dialogue')).includes(comment.quote));
}

// Why a file can't be attached, or '' if it can.
export function tooBig(file: File): string {
  return file.size > MAX_FILE
    ? `${file.name} is too big to attach (${sizeText(file.size)}; the limit is 50 MB). Put it somewhere shared and paste its link in the comment instead.`
    : '';
}

async function saveFiles(dir: FileSystemDirectoryHandle, id: string, files: File[]): Promise<Attachment[]> {
  const studio = await subdir(dir, '.studio', true);
  const folder = await subpath(studio, ['files', id], true);
  const taken = new Set<string>();
  const saved: Attachment[] = [];
  for (const picked of files) {
    const { file } = await usable(picked); // itself, or a JPEG for a phone's HEIC (lib/usable.md)
    const name = await freeName(file.name, (name) => taken.has(name.toLowerCase()));
    taken.add(name.toLowerCase());
    await writeFile(folder, name, file);
    saved.push({ name, path: `.studio/files/${id}/${name}`, size: file.size });
  }
  return saved;
}

const byTime = (notes: Note[]) => [...notes].sort((a, b) => (a.when < b.when ? -1 : a.when > b.when ? 1 : 0));

// `.studio/comments/`: <time to the second>_<id>.json, indented.
const shelved = shelf<Note>({ folder: 'comments', whole: (n) => n.v === 1 && !!n.id && !!n.kind });
