// The change files in a script's `.studio/changes/` (FX-2, docs/studio-folder.md): each person's saves, one new
// file each, and the keeper's notes of which of them script.md already holds.

import type { Delta } from './changes';
import { randomId, stamp } from './files';
import { fileName } from './editing';
import { announce } from './news';
import { readFile } from './read';
import { line, shelf } from './records';

export type Change = { v: 1; id: string; who: string; when: string; delta: Delta };
// Written by the keeper with each script.md it writes: the changes in it, and its fingerprint (sha256).
export type Folded = { v: 1; sha256: string; changes: string[] };

const CHANGE = /^\d{8}T\d+Z_[a-z0-9]+_[^_]+\.json$/; // <time>_<id>_<person>.json
const FOLDED = /^folded_\d{8}T\d+Z\.json$/;

// Writes one change as a new file; returns its name.
export async function writeChange(dir: FileSystemDirectoryHandle, who: string, delta: Delta, at = new Date()): Promise<string> {
  const id = randomId(6);
  const name = `${stamp(at)}_${id}_${fileName(who)}`;
  const change: Change = { v: 1, id, who, when: at.toISOString(), delta };
  await changes.write(dir, name, change);
  await announce(dir, 'change');
  return name;
}

// The change files there now, oldest first.
export async function listChanges(dir: FileSystemDirectoryHandle): Promise<string[]> {
  return (await changes.names(dir)).filter((name) => CHANGE.test(name));
}

// One change, or null while it is still being written or synced.
export async function readChange(dir: FileSystemDirectoryHandle, name: string): Promise<Change | null> {
  return changes.read(dir, name);
}

export async function removeChange(dir: FileSystemDirectoryHandle, name: string): Promise<void> {
  await changes.remove(dir, name);
}

// The keeper's newest note of what script.md holds, or null.
export async function readFolded(dir: FileSystemDirectoryHandle): Promise<Folded | null> {
  const names = (await folds.names(dir)).filter((name) => FOLDED.test(name));
  for (const name of names.reverse()) {
    const folded = await folds.read(dir, name);
    if (folded) return folded;
  }
  return null;
}

// A new note of what script.md holds; older notes are removed.
export async function writeFolded(dir: FileSystemDirectoryHandle, folded: Omit<Folded, 'v'>): Promise<void> {
  const name = `folded_${stamp()}.json`;
  await folds.write(dir, name, { v: 1, ...folded });
  for (const old of await folds.names(dir)) if (FOLDED.test(old) && old < name) await folds.remove(dir, old);
}

// `.studio/changes/` holds both: each save (<time>_<id>_<person>.json) and the keeper's notes (folded_<time>.json),
// one line of JSON each.
const changes = shelf<Change>({ folder: 'changes', whole: (c) => c.v === 1 && !!c.delta, text: line, patient: true });
const folds = shelf<Folded>({ folder: 'changes', whole: (f) => f.v === 1, text: line, patient: true });

const STALE_AFTER = 60 * 1000; // a change this much older than script.md was surely folded in already

/** Whether a change was written well before script.md was: script.md most likely holds it already. */
export const isStale = async (dir: FileSystemDirectoryHandle, name: string): Promise<boolean> =>
  Date.parse(fromStamp(name)) < (await readFile(dir, 'script.md').then((file) => file.lastModified, () => 0)) - STALE_AFTER;

// A change file's time, from its name (20261113T204500123Z_…): as an ISO date.
export function fromStamp(name: string): string {
  const t = name.slice(0, name.indexOf('_'));
  return `${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6, 8)}T${t.slice(9, 11)}:${t.slice(11, 13)}:${t.slice(13, 15)}.${t.slice(15, 18)}Z`;
}
