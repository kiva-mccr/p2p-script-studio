// A script's history: one file per version in .studio/versions/ (docs/studio-folder.md), written once and never
// changed. Also what changed between two versions, in words.

import { COMPARED, fieldText, ROW_FIELDS, type Compared } from './fields';
import { frontValue, parseVersion, type Row, type Script } from './script';
import { keepVersions, nameKey, recallVersions, remembered } from './versioncache';
import { named as nowNamed1, once } from './renamed';
import { announce } from './news';
import { contents, listChapters, range, readChapter, type Contents } from './chapters';
import type { SentNote } from './backnotes';
import { randomId } from './files';
import { shelf } from './records';
import { marked } from './shown';
import { styled, type Styled } from './styled';
import { hex } from './time';
import { rowSpan } from './rowspan';

// An official version's name (#240): r for a send for review, w for one published by hand while writing, ap for
// an approval, p for a published video (YT-1), each counted on its own. Ones made before keep v1, v2 ….
export type Series = 'r' | 'w' | 'ap' | 'p';
type Kind = 'edit' | 'review' | 'restore' | 'merge' | 'outside' | 'restart' | 'official' | 'split';
export type Version = {
  v: 1;
  id: string;
  parents: string[];
  who: string;
  when: string; // 2026-11-09T14:41:00Z
  kind: Kind;
  note: string;
  message?: string; // the note with "Sent for review" (RV-8) or "Sent back to writer" (RV-13); absent when none was written
  notes?: SentNote[]; // a send back's notes from the other reviewers (#248); absent when none
  official?: true; // a send for review that is also the next official version (RV-9), or an approval (#240); absent otherwise
  branch?: string; // the branch it was saved in (HI-4c, lib/branches.ts); absent in the first working branch, script.md
  series?: Series; // what made an official version (#240): its name's letters; absent on those made before (v1, v2 …)
  link?: string; // on "Published" (YT-1): the video's link as it was pasted
  was?: string; // on "Published": the status it had before, which Unpublish puts back
  sha256: string;
  text: string;
};
// row and field (as comments name them) say which cell changed; a removed row has no field.
export type Change = { where: string; old: string; new: string; row?: string; field?: 'dialogue' | 'on_screen' | 'files' };

export const OUTSIDE = 'Outside the app';

// Every version, oldest first. Files that can't be read (half-synced) are skipped.
export function listVersions(dir: FileSystemDirectoryHandle): Promise<Version[]> {
  return inTurn(dir, () => readVersions(dir)).then(named);
}

// Each version under the name its author has now (ME-1, lib/renamed.md). Only what the screens are handed: the
// chapters are packed from the versions as they were written (versionsNamed, chapterContents).
const named = (versions: Version[]) => versions.map(shown);
// A send back's notes (`notes`, #248) name their writers too.
const shown = (v: Version) => once(v, () => {
  const as = nowNamed1(v, ['who']);
  const notes = v.notes?.map((n) => nowNamed1(n, ['by']));
  return notes && notes.some((n, i) => n !== v.notes![i]) ? { ...as, notes } : as;
});

// The versions an open script needs (PF-11), oldest first: from the newest send for review on, and back to the review
// that ended before it (or the send before that, whichever is newer), so Review's "What's changed" and the tab counts
// find the last round's end. With `since` (when this person last opened it here, RV-15), back to that too. Saving
// needs only the newest. History, Print and Send for review (official numbers count every version) read it all. With
// no send in History, every version. With `branch` (HI-4d) the sends and ends are that branch's own (one never sent
// starts at its split), and it still reaches the newest send of any branch: that says which branch is in review.
export function recentVersions(dir: FileSystemDirectoryHandle, since = '', branch?: string): Promise<Version[]> {
  const mine = (v: Version) => branch === undefined || (v.branch ?? '') === branch;
  return inTurn(dir, () =>
    readBack(dir, (newest) => {
      const any = newest.findIndex(isSend);
      if (any < 0) return -1;
      const start = branch ? newest.findIndex((v) => v.kind === 'split' && v.branch === branch) : -1;
      const send = newest.findIndex((v) => mine(v) && isSend(v));
      let cut = send;
      if (send >= 0 && !newest.slice(0, send + 1).some((v) => mine(v) && isEnd(v))) {
        cut = newest.findIndex((v, i) => i > send && mine(v) && (isSend(v) || isEnd(v)));
      }
      if (cut < 0) cut = start;
      if (cut < 0) return -1;
      cut = Math.max(cut, any);
      if (!since) return cut;
      const seen = newest.findIndex((v) => v.when <= since);
      return seen < 0 ? -1 : Math.max(cut, seen);
    }),
  ).then(named);
}

// A branch's own versions (HI-4d): a version is its branch's when it names it (none: script.md's).
export const ofBranch = (versions: Version[], branch: string) => versions.filter((v) => (v.branch ?? '') === branch);

// The branch out for review (HI-4d), with the send that put it there: the newest send for review of any branch,
// unless that branch's review has ended since (versions oldest first). One branch is reviewed at a time.
export function outForReview(versions: Version[]): { branch: string; sent: Version } | null {
  const at = versions.findLastIndex(isSend);
  if (at < 0) return null;
  const branch = versions[at].branch ?? '';
  const after = versions.slice(at + 1).filter((v) => (v.branch ?? '') === branch);
  // Archived since the send (AP-80), and not unarchived: put away, so not out for review.
  const shelved = after.findLast(isShelf)?.note === ARCHIVED;
  return shelved || after.some(isEnd) ? null : { branch, sent: versions[at] };
}

// One read of a script at a time: several screens ask at once when it opens, and the first read is the slow one.
function inTurn(dir: FileSystemDirectoryHandle, read: () => Promise<Version[]>): Promise<Version[]> {
  const before = reading.get(dir);
  const mine = (async () => {
    await before?.catch(() => {});
    return read();
  })();
  reading.set(dir, mine);
  return mine;
}
const reading = new WeakMap<FileSystemDirectoryHandle, Promise<Version[]>>();

async function readVersions(dir: FileSystemDirectoryHandle): Promise<Version[]> {
  const singles = await versions.names(dir);
  const chapterOf = new Map<string, string>();
  for (const chapter of await listChapters(dir)) {
    for (const name of (await chapterNames(dir, chapter)) ?? []) chapterOf.set(name, chapter);
  }
  const names = [...new Set([...singles, ...chapterOf.keys()])].sort();
  const read = await readNamed(dir, names, chapterOf);
  return inOrder(names.flatMap((name) => read.get(name) ?? []));
}

// The versions from the newest send for review on, oldest first: all the script list's For me needs (RV-14). With no
// send in History, every version.
export function sinceSend(dir: FileSystemDirectoryHandle): Promise<Version[]> {
  return readBack(dir, (newest) => newest.findIndex(isSend)).then(named);
}

// Reads History newest first (PF-3), until `enough` (given what was read, newest first) names the oldest version
// needed; -1 reads on. First the single files, a few at a time, then the chapters (PF-13), newest first: a chapter
// holds only versions older than every single file not packed yet. Names keep only the second, so versions made in
// the same second as the oldest needed come too. Oldest first; everything when `enough` never says so.
async function readBack(dir: FileSystemDirectoryHandle, enough: (newest: Version[]) => number): Promise<Version[]> {
  const singles = (await versions.names(dir)).reverse();
  const read = new Map<string, Version>();
  const add = (found: Map<string, Version>) => found.forEach((version, name) => read.set(name, version));
  const second = (name: string) => name.slice(0, 16); // 20261109T144100Z
  let chapters: string[] | null = null; // newest first, listed only once the single files aren't enough
  const chapter = async (name: string) => {
    const chapterOf = new Map(((await chapterNames(dir, name)) ?? []).map((single) => [single, name]));
    add(await readNamed(dir, [...chapterOf.keys()].filter((single) => !read.has(single)), chapterOf));
  };
  let found: Version | undefined;
  for (let i = 0, c = 0; !found; ) {
    if (i < singles.length) {
      add(await readNamed(dir, singles.slice(i, (i += BACK_BATCH))));
    } else {
      chapters ??= (await listChapters(dir)).reverse();
      if (c >= chapters.length) break;
      await chapter(chapters[c++]);
    }
    const newest = inOrder([...read.values()]).reverse();
    const at = enough(newest);
    if (at >= 0) found = newest[at];
  }
  if (!found) return inOrder([...read.values()]);
  const oldest = found;
  // Versions in the same second as the oldest needed, not read yet: single files, and chapters that may hold some.
  const at = oldest.when.replace(/[-:]/g, '');
  add(await readNamed(dir, singles.filter((name) => second(name) === at && !read.has(name))));
  if (!singles.length || second(singles.at(-1)!) >= at) {
    chapters ??= (await listChapters(dir)).reverse();
    for (const name of chapters) if (second(range(name).last) >= at) await chapter(name);
  }
  return inOrder([...read.values()].filter((v) => v.when >= oldest.when));
}
const BACK_BATCH = 25;

// The single file names in History, oldest first (for packing chapters, lib/pack.ts).
export async function singleNames(dir: FileSystemDirectoryHandle): Promise<string[]> {
  return versions.names(dir);
}

// Removes a single file once its chapter holds it (lib/pack.ts). Gone already (another keeper) or busy: no matter.
export const removeSingle = (dir: FileSystemDirectoryHandle, name: string) => versions.remove(dir, name);

// The versions in these single files, by name (for packing chapters, lib/pack.ts).
export async function versionsNamed(dir: FileSystemDirectoryHandle, names: string[]): Promise<Map<string, Version>> {
  return readNamed(dir, names);
}

// What a chapter holds (null while it can't be read); its versions are remembered as it is opened.
export function chapterContents(dir: FileSystemDirectoryHandle, chapter: string): Promise<Contents | null> {
  return contents(dir, chapter, (versions) => remember(dir, versions));
}
const chapterNames = async (dir: FileSystemDirectoryHandle, chapter: string) => (await chapterContents(dir, chapter))?.names;

function remember(dir: FileSystemDirectoryHandle, versions: [string, Version][]) {
  const known = remembered(dir);
  for (const [name, version] of versions) known.set(name, version);
  void keepVersions(versions.map(([name, version]) => [nameKey(dir, name), version]));
}

// The versions in the named files, by name. Files never change, so only files not read before are read (HI-3): first
// this visit's, then this browser's, found by name alone (PF-2), so a script opened again opens only its new files.
// A name in `chapterOf` is read from its chapter (PF-13), opened once for all its versions.
async function readNamed(
  dir: FileSystemDirectoryHandle,
  names: string[],
  chapterOf = new Map<string, string>(),
): Promise<Map<string, Version>> {
  const known = remembered(dir);
  let unknown = names.filter((name) => !known.has(name));
  const kept = await recallVersions(unknown.map((name) => nameKey(dir, name)));
  for (const name of unknown) {
    const version = kept.get(nameKey(dir, name));
    if (version && name.endsWith(`_${version.id}.json`)) known.set(name, version);
  }
  unknown = unknown.filter((name) => !known.has(name));
  // Chapters holding versions this browser doesn't have: each opened whole, once.
  for (const chapter of new Set(unknown.flatMap((name) => chapterOf.get(name) ?? []))) {
    const whole = await readChapter(dir, chapter);
    if (whole) remember(dir, Object.entries(whole.versions));
  }
  unknown = unknown.filter((name) => !known.has(name));
  const fresh: [string, Version][] = [];
  // Files not kept are read eight at a time (PF-10). One gone or half-synced is left out: read again next time.
  for (const [name, got] of await versions.readAll(dir, unknown)) {
    fresh.push([nameKey(dir, name), got]);
    known.set(name, got);
  }
  void keepVersions(fresh);
  return new Map(names.flatMap((name) => (known.has(name) ? [[name, known.get(name)!] as const] : [])));
}

// Oldest first. Names sort by the second they were made; within the same second, by how many versions lie before
// (parents first).
function inOrder(versions: Version[]): Version[] {
  const byId = new Map(versions.map((v) => [v.id, v]));
  const depth = new Map<string, number>();
  const depthOf = (v: Version, seen = new Set<string>()): number => {
    if (depth.has(v.id)) return depth.get(v.id)!;
    seen.add(v.id);
    const parents = v.parents.map((id) => byId.get(id)).filter((p): p is Version => !!p && !seen.has(p.id));
    const d = parents.length ? 1 + Math.max(...parents.map((p) => depthOf(p, seen))) : 0;
    depth.set(v.id, d);
    return d;
  };
  return versions.sort((a, b) => (a.when !== b.when ? (a.when < b.when ? -1 : 1) : depthOf(a) - depthOf(b)));
}

// Archive and Unarchive (AP-80) are review entries that only put a script away and back: the review's own notes,
// its send back and the status's age look past them.
export const isShelf = (v: Version) => v.kind === 'review' && (v.note === ARCHIVED || v.note === UNARCHIVED);
export const newestReview = (versions: Version[]) => versions.findLast((v) => v.kind === 'review' && !isShelf(v));

// The note sent with the script for review (RV-8): from the newest review change, if that was a send with a note.
export function reviewNote(versions: Version[]): Version | undefined {
  const newest = newestReview(versions);
  return newest?.note === 'Sent for review' && newest.message ? newest : undefined;
}

// The newest review entry when it is a send back (RV-13): Write shows it, and its note, at the top of Comments.
export function backNote(versions: Version[]): Version | undefined {
  const newest = newestReview(versions);
  return newest?.note.startsWith('Sent back') ? newest : undefined;
}

// The version from when the last review ended (RV-4): the newest "Sent back to writer" or "Approved" (also
// "Approved, 2 still open"). Review marks what changed since it.
export function reviewEnd(versions: Version[]): Version | undefined {
  return versions.findLast(isEnd);
}
const isEnd = (v: Version) => v.kind === 'review' && (v.note.startsWith('Sent back') || v.note.startsWith('Approved'));

// Rows changed since `before` (RV-4), matched by id: each changed row with its old self (null for a new row), and
// each removed row with the id of the row it came after ('' for the top). A moved row is not changed.
export function sinceReview(before: Script, after: Script): { changed: Map<string, Row | null>; removed: { after: string; row: Row }[] } {
  const old = new Map(numbered(before).map(({ row }) => [row.id, row]));
  const changed = new Map<string, Row | null>();
  for (const { row } of numbered(after)) {
    const was = old.get(row.id);
    if (!was) changed.set(row.id, null);
    else if (FIELDS.some(([field]) => fieldText(was, field) !== fieldText(row, field))) changed.set(row.id, was);
  }
  const kept = new Set(numbered(after).map(({ row }) => row.id));
  const removed: { after: string; row: Row }[] = [];
  let previous = '';
  for (const { row } of numbered(before)) {
    if (kept.has(row.id)) previous = row.id;
    else removed.push({ after: previous, row });
  }
  return { changed, removed };
}

// Writes a new version file and returns it.
export async function addVersion(
  dir: FileSystemDirectoryHandle,
  entry: { parents: string[]; who: string; kind: Kind; text: string; note?: string; message?: string; notes?: SentNote[]; official?: boolean; series?: Series; branch?: string; link?: string; was?: string },
  now = new Date(),
): Promise<Version> {
  const version: Version = {
    v: 1,
    id: randomId(8),
    parents: entry.parents,
    who: entry.who,
    when: now.toISOString().replace(/\.\d+Z$/, 'Z'),
    kind: entry.kind,
    note: entry.note ?? '',
    ...(entry.message ? { message: entry.message } : {}),
    ...(entry.notes?.length ? { notes: entry.notes } : {}),
    ...(entry.official ? { official: true as const } : {}),
    ...(entry.series ? { series: entry.series } : {}),
    ...(entry.branch ? { branch: entry.branch } : {}),
    ...(entry.link ? { link: entry.link } : {}),
    ...(entry.was ? { was: entry.was } : {}),
    sha256: await sha256(entry.text),
    text: entry.text,
  };
  await versions.write(dir, `${version.when.replace(/[-:]/g, '')}_${version.id}.json`, version);
  await announce(dir, 'version');
  return version;
}

// A version with nothing in it of its own (HI-9, the user's words 2026-12-14: "if nothing differs from base and isn't
// a status change"): its text is the version it was made from's (a split differs only by its forced draft status),
// it isn't a send, an approval, a published video or a start, and nothing is built on it yet (no version made from
// it, no branch split from it: `from`, the branch records' starting versions), and it isn't a join. Such a version
// can be deleted.
export function unchanged(versions: Version[], v: Version, from: string[]): boolean {
  // A join (`merge`) may have closed the branches it took from: it stays, as its Undo is the one that opens them.
  if (v.kind === 'review' || v.kind === 'restart' || v.kind === 'outside' || v.kind === 'merge' || v.official || v.parents.length !== 1) return false;
  const base = versions.find((p) => p.id === v.parents[0]);
  if (!base || (v.kind !== 'split' && base.sha256 !== v.sha256)) return false;
  return !from.includes(v.id) && !versions.some((o) => o.parents.includes(v.id));
}

// A deleted version (HI-9): its file is removed, the one file in versions/ ever removed, and only while nothing is
// built on it. Kept here for Undo, which writes it back under the same name, as it was.
export type Taken = { name: string; version: Version };

/** Removes a version's file: null when it isn't a single file any more (gone, or packed into a chapter). */
export async function takeVersion(dir: FileSystemDirectoryHandle, id: string): Promise<Taken | null> {
  const name = (await versions.names(dir)).find((n) => n.endsWith(`_${id}.json`));
  const version = name ? await versions.read(dir, name) : null;
  const at = await versions.folder(dir);
  if (!name || !version || !at) return null;
  await at.removeEntry(name);
  remembered(dir).delete(name);
  await announce(dir, 'version');
  return { name, version };
}

/** Undo of `takeVersion`: the file written again, as it was. */
export async function putVersionBack(dir: FileSystemDirectoryHandle, taken: Taken): Promise<void> {
  await versions.write(dir, taken.name, taken.version);
  await announce(dir, 'version');
}

// The newest version's author, without reading every version (for the list).
// Who made the newest History entry, and when (from its file's name, without reading it); null with no History.
export async function lastSave(dir: FileSystemDirectoryHandle): Promise<{ who: string; when: number } | null> {
  const names = await versions.names(dir);
  const newest = names.at(-1);
  if (!newest) return null;
  const stamp = newest.match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z/);
  const when = stamp ? Date.UTC(+stamp[1], +stamp[2] - 1, +stamp[3], +stamp[4], +stamp[5], +stamp[6]) : NaN;
  // Two made in the same second: only the full list knows which came last.
  if (names.at(-2)?.slice(0, 16) === newest.slice(0, 16)) return { who: (await sinceSend(dir)).at(-1)?.who ?? '', when };
  const last = await versions.read(dir, newest);
  return { who: last ? shown(last).who : '', when };
}

export async function sha256(text: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return hex(hash);
}

// An official version: published from History, or made by a send for review (RV-9).
export const isOfficial = (v: Version) => v.kind === 'official' || !!v.official;
export const isSend = (v: Version) => v.kind === 'review' && v.note === 'Sent for review';
// The published video (YT-1): Publish is an official version (p1, p2 …), Unpublish a plain entry History still shows.
export const PUBLISHED = 'Published';
export const UNPUBLISHED = 'Unpublished';
export const isUnpublish = (v: Version) => v.kind === 'review' && v.note === UNPUBLISHED;
// Archived (Kiva, 2026-12-17): put away by hand, read-only, with the status it had; Unarchive puts that status back.
export const ARCHIVED = 'Archived';
export const UNARCHIVED = 'Unarchived';

// When comments on hold come back (RV-19): the times of every send for review and official version. An approval's
// version (#240) is not one: holds come back when the script goes back for review, as before approvals made versions.
// Nor is a published video's (YT-1).
export const holdEnds = (versions: Version[]) =>
  versions.filter((v) => isSend(v) || (isOfficial(v) && v.series !== 'ap' && v.series !== 'p')).map((v) => v.when);

// Official versions' names (#240), by the order they were made (versions oldest first): "r2", "w1", "ap1", each
// series counted on its own; ones made before #240 have no series and keep "v1", "v2" ….
export function versionNames(versions: Version[]): Map<string, string> {
  const counts = new Map<string, number>();
  return new Map(versions.filter(isOfficial).map((v) => {
    const s = v.series ?? 'v';
    counts.set(s, (counts.get(s) ?? 0) + 1);
    return [v.id, `${s}${counts.get(s)}`];
  }));
}

// A version name's letters ("ap" for "ap1"), for its colour.
export const seriesOf = (name: string) => name.replace(/\d+$/, '');

// The name the next official version of a series gets.
export function nextName(versions: Version[], series: Series): string {
  return `${series}${versions.filter((v) => isOfficial(v) && v.series === series).length + 1}`;
}

// Two texts are the same script when only the review status or the authors differ: a send or a save by someone
// new changes those lines, not the script (RV-9).
export function sameScript(a: string, b: string): boolean {
  const plain = (text: string) => text.replace(/^---\n[\s\S]*?\n---\n/, (front) => front.replace(/^(status|authors):.*\n/gm, ''));
  return plain(a) === plain(b);
}

// The name of the official version a script's text is, or '' once anything has changed since the newest official
// version (versions oldest first). Printing and the exports show it (EX-1, EX-7).
export function officialName(versions: Version[], text: string): string {
  const newest = versions.findLast(isOfficial);
  return newest && sameScript(newest.text, text) ? (versionNames(versions).get(newest.id) ?? '') : '';
}

// What a send for review makes (RV-9): the next r version, or none when the script is still the newest official one
// (`still`, with that one's name), however that one was made, so a version published by hand and then sent is never
// made twice.
export function sendVersion(versions: Version[], text: string): { name: string; still: boolean } {
  const name = officialName(versions, text);
  return name ? { name, still: true } : { name: nextName(versions, 'r'), still: false };
}

// Versions nothing was made from: normally one. Two means two saves at the same time.
export function heads(versions: Version[]): Version[] {
  const used = new Set(versions.flatMap((v) => v.parents));
  return versions.filter((v) => !used.has(v.id));
}

// What History shows as a version's title.
export function summary(version: Version, before: Version | undefined): string {
  if (version.note) return version.note;
  if (version.kind === 'restart') return 'History starts here';
  if (version.kind === 'outside') return 'Changed outside the app';
  if (!before) return 'Created the script';
  const key = `${before.id}>${version.id}`;
  const kept = described.get(key);
  if (kept && kept.was === before.text && kept.now === version.text) return kept.words;
  const span = rowSpan(before.text, version.text);
  const [was, now, above] = span ? [parseVersion(span.before), parseVersion(span.after), span.rows] : [parseVersion(before.text), parseVersion(version.text), 0];
  const words = styleWords(styled(was, now, above)) || (span && sentence(rowParts(was, now, above))) || describe(span ? parseVersion(before.text) : was, span ? parseVersion(version.text) : now);
  described.set(key, { was: before.text, now: version.text, words });
  return words;
}
// AR-2: a title is worked out once a visit, from only the rows two versions differ in (lib/rowspan.ts); whole
// scripts only when no row changed (the status, the title or the sections may have). Kept by both ids and checked
// against both texts, as test scripts reuse ids.
const described = new Map<string, { was: string; now: string; words: string }>();

// A save that only changed how the video looks says what it did (HI-5, lib/styled.ts): "Cut the video in row 3";
// several at once are "Styled rows 2 and 3".
function styleWords(style: Styled | null): string {
  if (!style) return '';
  const settings = style.settings.length > 1 ? 'Changed the video settings' : (style.settings[0] ?? '');
  if (style.said.length < 2) return style.said[0] ? sentence([style.said[0], settings.toLowerCase()].filter(Boolean)) : settings;
  return sentence([`styled ${rowList(style.rows)}`, settings.toLowerCase()].filter(Boolean));
}

// "Edited rows 3 and 4, added row 5", worked out by matching rows by id.
export function describe(before: Script, after: Script): string {
  const parts = rowParts(before, after);
  if (!parts.length && frontValue(before.front, 'status') !== frontValue(after.front, 'status')) parts.push('changed the status');
  if (!parts.length && frontValue(before.front, 'title') !== frontValue(after.front, 'title')) parts.push('changed the title');
  if (!parts.length && sectionTitles(before) !== sectionTitles(after)) parts.push('changed the sections');
  return sentence(parts) || 'No changes to the rows';
}

// Rows numbered from `above` + 1: a stretch of a script (lib/rowspan.ts) counts the rows above it.
function rowParts(before: Script, after: Script, above = 0): string[] {
  const { edited, added, removed, moved } = compareRows(before, after, above);
  const parts: string[] = [];
  if (edited.length) parts.push(`edited ${rowList(edited)}`);
  if (added.length) parts.push(`added ${rowList(added)}`);
  if (removed.length) parts.push(`removed ${rowList(removed)}`);
  if (!parts.length && moved) parts.push('moved rows');
  return parts;
}

function sentence(parts: string[]): string {
  const text = parts.join(', ');
  return text && text[0].toUpperCase() + text.slice(1);
}

// The numbers of the rows a version edited or added, by the script after it: a dot's label on the timeline (HI-4a).
// `ids` name the same rows however they are numbered later.
// Texts, not scripts: only the rows they differ in are read (AR-2, lib/rowspan.ts).
// `style`: the save only changed how the video looks (HI-5, lib/styled.ts), which the timeline draws as a tick.
export function touched(beforeText: string, afterText: string): { numbers: number[]; ids: string[]; style: boolean } {
  const span = rowSpan(beforeText, afterText);
  const [before, after, above] = span ? [parseVersion(span.before), parseVersion(span.after), span.rows] : [parseVersion(beforeText), parseVersion(afterText), 0];
  const { edited, added } = compareRows(before, after, above);
  const numbers = [...edited, ...added].sort((a, b) => a - b);
  const all = numbered(after);
  return { numbers, ids: numbers.map((n) => all[n - above - 1].row.id), style: styled(before, after, above) !== null };
}

// Each changed field, old and new, for the History screen.
export function changes(beforeText: string | undefined, afterText: string): Change[] {
  const after = parseVersion(afterText);
  if (beforeText === undefined) return [{ where: 'Script', old: '(new file)', new: frontValue(after.front, 'title') || '' }];
  const before = parseVersion(beforeText);
  const list: Change[] = [];
  // The video's settings too (HI-5): a save that only changed one would otherwise show no change at all.
  for (const [key, where] of [['title', 'Title'], ['status', 'Status'], ['shape', 'Shape'], ['preview text', 'Text over the preview'], ['layers', 'Clips on top, front first']]) {
    const old = frontValue(before.front, key);
    const now = frontValue(after.front, key);
    if (old !== now) list.push({ where, old: old || '(none)', new: now || '(none)' });
  }
  const oldRows = new Map(numbered(before).map((r) => [r.row.id, r]));
  const newRows = numbered(after);
  for (const { row, n } of newRows) {
    const old = oldRows.get(row.id)?.row;
    for (const [field, label] of FIELDS) {
      const was = old ? fieldText(old, field) : '';
      const is = fieldText(row, field);
      if (was !== is) list.push({ where: `Row ${n} · ${label}`, old: was || '(empty)', new: is || '(empty)', row: row.id, field: FIELD_KEY[field] });
    }
  }
  const kept = new Set(newRows.map((r) => r.row.id));
  for (const { row, n } of oldRows.values()) {
    if (!kept.has(row.id)) list.push({ where: `Row ${n} (removed)`, old: row.dialogue || row.onScreen || '(empty)', new: '', row: row.id });
  }
  if (!list.length && sectionTitles(before) !== sectionTitles(after)) {
    list.push({ where: 'Sections', old: sectionTitles(before) || '(none)', new: sectionTitles(after) || '(none)' });
  }
  return list;
}

const FIELDS = COMPARED;
// The name comments know a column by (lib/comments.ts); the other fields have none.
const FIELD_KEY: Partial<Record<Compared, 'dialogue' | 'on_screen' | 'files'>> = Object.fromEntries(ROW_FIELDS.flatMap((f) => ('comment' in f ? [[f.key, f.comment]] : [])));

function numbered(script: Script, above = 0): { row: Row; n: number }[] {
  return script.blocks.filter((b): b is Row => b.type === 'row').map((row, i) => ({ row, n: above + i + 1 }));
}

function compareRows(before: Script, after: Script, above = 0) {
  const oldRows = new Map(numbered(before).map((r) => [r.row.id, r.row]));
  const newRows = numbered(after, above);
  const edited: number[] = [];
  const added: number[] = [];
  for (const { row, n } of newRows) {
    const old = oldRows.get(row.id);
    if (!old) added.push(n);
    else if (FIELDS.some(([field]) => fieldText(old, field) !== fieldText(row, field))) edited.push(n);
  }
  const kept = new Set(newRows.map((r) => r.row.id));
  const removed = numbered(before, above).filter((r) => !kept.has(r.row.id)).map((r) => r.n);
  const order = (s: Script) => numbered(s).map((r) => r.row.id).filter((id) => kept.has(id) && oldRows.has(id)).join();
  return { edited, added, removed, moved: order(before) !== order(after) };
}

function rowList(numbers: number[]): string {
  if (numbers.length === 1) return `row ${numbers[0]}`;
  if (numbers.length > 4) return `${numbers.length} rows`;
  return `rows ${numbers.slice(0, -1).join(', ')} and ${numbers.at(-1)}`;
}

function sectionTitles(script: Script): string {
  return script.blocks.flatMap((b) => (b.type === 'section' ? [b.title] : [])).join(' · ');
}

// `.studio/versions/`: <time to the second>_<id>.json, indented.
const versions = shelf<Version>({ folder: 'versions', whole: (v) => v.v === 1 && typeof v.text === 'string' });

// HI-7: the takes an old version can play. A take is recorded over in place, one for each row, so an old version
// only has today's: a row keeps its take while the take reads its words; one changed since has
// none that fits it (`changed`) and passes in silence at reading pace. A citation added isn't a new line (AP-8).
// The take says which words it read (`text`): it fits the old row when those are the row's words, whatever the row
// reads now (edited, recorded again and edited back, the old words' take is gone). One saved without its words is
// held to the row as it reads now.
export function oldTakes<T extends { text: string }>(then: Row[], now: Row[], takes: Record<string, T>): { takes: Record<string, T>; changed: Set<string> } {
  const said = new Map(now.map((r) => [r.id, marked(r.dialogue).trim()]));
  const out: Record<string, T> = {}, changed = new Set<string>();
  for (const row of then) {
    if (!(row.id in takes)) continue;
    const read = marked(takes[row.id].text).trim();
    if ((read || said.get(row.id)) === marked(row.dialogue).trim()) out[row.id] = takes[row.id];
    else changed.add(row.id);
  }
  return { takes: out, changed };
}
