// Branches that hold their own text (HI-4c, docs/studio-folder.md): a record for each in `.studio/branches/`, and a
// working copy beside it, `.studio/branches/<id>/`, shaped like a script folder (script.md, `.studio/changes/`,
// `.studio/editing/`), so saving works in it as it does in the script's own folder. script.md itself is the first
// working branch (the user's pick, 2026-12-09) and has no record. See branches.md.
import { subpath } from './dirs';
import { named, once } from './renamed';
import { randomId, stamp } from './files';
import { readScript, writeScriptFile } from './folder';
import { addVersion, listVersions, versionNames, type Taken, type Version } from './history';
import { listChanges } from './changefiles';
import { othersEditing, readEditing } from './editing';
import { shelf } from './records';

// `closed`: when it was closed (its lines were joined into another branch); absent while it is open. `renamed`: on
// the record a rename wrote, who renamed it and the name it had. `removed`: when it was deleted while nothing was
// in it yet (HI-9); a deleted branch isn't listed.
export type Branch = { v: 1; id: string; name: string; who: string; when: string; from: string; closed?: string; renamed?: { by: string; was: string }; removed?: string };

const records = shelf<Branch>({ folder: 'branches', whole: (b) => b.v === 1 && typeof b.id === 'string' && typeof b.name === 'string' });

/** A script's branches, oldest first. The newest record about a branch counts; a deleted one (HI-9) is left out. */
export async function listBranches(dir: FileSystemDirectoryHandle): Promise<Branch[]> {
  const found = new Map<string, Branch>();
  for (const [, branch] of await records.readAll(dir)) found.set(branch.id, branch);
  // Under the names people have now (ME-1, lib/renamed.md).
  return [...found.values()].filter((b) => !b.removed).map((b) => once(b, () => {
    const as = named(b, ['who']);
    const renamed = b.renamed && named(b.renamed, ['by']);
    return renamed && renamed !== b.renamed ? { ...as, renamed } : as;
  }));
}

/** The folder a branch's working copy is in, or null when it isn't there (not synced yet, or removed by hand). */
export async function branchFolder(dir: FileSystemDirectoryHandle, id: string): Promise<FileSystemDirectoryHandle | null> {
  try {
    return await subpath(dir, ['.studio', 'branches', id]);
  } catch {
    return null;
  }
}

/** A name as it is kept: trimmed, spaces evened out, at most 40 characters. */
export const branchName = (typed: string) => typed.replace(/\s+/g, ' ').trim().slice(0, 40);

/** Split Off: a new branch that starts as `from`'s text. Its working copy first, then its first version (a `split`,
 * made from `from`), then its record: a branch is only listed once everything it needs is there. */
export async function splitOff(dir: FileSystemDirectoryHandle, typed: string, who: string, from: Version, now = new Date()): Promise<Branch> {
  const branch: Branch = { v: 1, id: randomId(8), name: branchName(typed), who, when: now.toISOString(), from: from.id };
  // A branch starts as a draft (HI-4d): a version that was in review or approved isn't so in the new branch.
  const text = from.text.replace(/^---\n[\s\S]*?\n---\n/, (front) => front.replace(/^status:.*$/m, 'status: draft'));
  await writeScriptFile(await subpath(dir, ['.studio', 'branches', branch.id], true), text);
  await addVersion(dir, { parents: [from.id], who, kind: 'split', note: 'Split off', text, branch: branch.id }, now);
  await records.write(dir, `${stamp(now)}_${branch.id}.json`, branch);
  return branch;
}

/** Closes a branch whose lines were joined into another (or opens it again, for Undo): one more record, the newest
 * about a branch counts. Its working copy and versions stay. */
export async function closeBranch(dir: FileSystemDirectoryHandle, branch: Branch, closed: boolean, now = new Date()): Promise<void> {
  const { closed: _was, renamed: _renamed, removed: _removed, ...rest } = branch;
  await records.write(dir, `${stamp(now)}_${branch.id}.json`, { ...rest, ...(closed ? { closed: now.toISOString() } : {}) });
}

/** Deletes a branch with nothing in it yet (HI-9), or brings it back (Undo): one more record, as a close is. Its
 * split version is removed by the caller (history.ts `takeVersion`); its working copy stays, a folder nobody opens. */
export async function removeBranch(dir: FileSystemDirectoryHandle, branch: Branch, removed: boolean, now = new Date()): Promise<void> {
  const { removed: _was, renamed: _renamed, ...rest } = branch;
  await records.write(dir, `${stamp(now)}_${branch.id}.json`, { ...rest, ...(removed ? { removed: now.toISOString() } : {}) });
}

/** A branch's working copy still holds only its split (HI-9): its script.md is the split's text, no save waits in its
 * changes/, and nobody but `me` has it open. Read fresh, just before deleting it. */
export async function stillEmpty(dir: FileSystemDirectoryHandle, branch: Branch, split: Version, me: string): Promise<boolean> {
  const copy = await branchFolder(dir, branch.id);
  if (!copy) return false; // not here yet (still syncing): it may hold more than its split
  const [text, waiting, open] = await Promise.all([readScript(copy).catch(() => null), listChanges(copy), readEditing(copy)]);
  return text === split.text && !waiting.length && !othersEditing(open, me).length;
}

/** The newest record about a branch says it was deleted (HI-9). False while it can't be read (still syncing). */
export async function wasRemoved(dir: FileSystemDirectoryHandle, id: string): Promise<boolean> {
  let newest: Branch | undefined;
  for (const [, branch] of await records.readAll(dir)) if (branch.id === id) newest = branch;
  return !!newest?.removed;
}

// A branch deleted while it was open here (HI-9): the script opens again on the line it came from, on History, with
// Undo. Only in this tab, and only for the next opening, as a join's `land`.
export type Removed = { branch: Branch; split: Taken };
let removedHere: Removed | null = null;
export const leaveRemoved = (removed: Removed) => void (removedHere = removed);
export function removedLeft(): Removed | null {
  const was = removedHere;
  removedHere = null;
  return was;
}

/** Renames an open branch: one more record, the newest about a branch counts. Null, and nothing written, when the
 * name typed is empty or the same, or the branch has been closed. */
export async function renameBranch(dir: FileSystemDirectoryHandle, branch: Branch, typed: string, by: string, now = new Date()): Promise<Branch | null> {
  const name = branchName(typed);
  if (!name || name === branch.name || branch.closed) return null;
  const next: Branch = { ...branch, name, renamed: { by, was: branch.name } };
  await records.write(dir, `${stamp(now)}_${branch.id}.json`, next);
  return next;
}

// A join that lands in another branch than the one open (HI-4c): kept while the script opens again in that branch,
// then made there by the Editor. Only in this tab, and only for the next opening.
export type Landing = { branch: string; text: string; from: string[]; close: string[] };
let landing: Landing | null = null;
export const land = (join: Landing) => void (landing = join);
export function landed(branch: string): Landing | null {
  const join = landing?.branch === branch ? landing : null;
  landing = null;
  return join;
}

// The branch out for review (HI-4d), as the top bar and Review's strip name it: its name ('Working line' for
// script.md) and the official version the send made ('' when it made none). Null when none is out, or the one that
// was has been closed since or is gone.
export type Reviewed = { branch: string; name: string; version: string };
export async function reviewed(dir: FileSystemDirectoryHandle, out: { branch: string; sent: Version } | null): Promise<Reviewed | null> {
  if (!out) return null;
  const [versions, branches] = await Promise.all([listVersions(dir), out.branch ? listBranches(dir) : []]);
  const record = branches.find((b) => b.id === out.branch);
  if (out.branch && (!record || record.closed)) return null;
  return { branch: out.branch, name: record?.name ?? WORKING, version: versionNames(versions).get(out.sent.id) ?? '' };
}
export const WORKING = 'Working line';

// Going into a branch to review it (HI-4d): the script opens there on Review, once.
let onReview = false;
export const arriveOnReview = () => void (onReview = true);
export function arrivedOnReview(): boolean {
  const was = onReview;
  onReview = false;
  return was;
}

// Moving the History ring onto another line's newest save (the ring is you, 2026-12-17): the script opens there on
// History, once, so the ring is seen where it was dropped.
let onHistory = false;
export const arriveOnHistory = () => void (onHistory = true);
export function arrivedOnHistory(): boolean {
  const was = onHistory;
  onHistory = false;
  return was;
}

// The branch this person works in, per script, kept in this browser: '' is script.md.
const key = (folder: string, path: string[]) => `branch:${folder}/${path.join('/')}`;

export function chosenBranch(folder: string, path: string[]): string {
  try {
    return localStorage.getItem(key(folder, path)) ?? '';
  } catch {
    return '';
  }
}

export function chooseBranch(folder: string, path: string[], id: string): void {
  try {
    if (id) localStorage.setItem(key(folder, path), id);
    else localStorage.removeItem(key(folder, path));
  } catch {
    // Storage blocked: this visit still works in the branch; the next opens script.md.
  }
}
