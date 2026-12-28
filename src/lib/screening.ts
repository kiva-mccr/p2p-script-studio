// An assistant's pasted answer (WL-2f, lib/assist.ts), kept for everyone who opens the script: `.studio/screening/`,
// one file per answer pasted in (docs/studio-folder.md). Only the newest is shown: a new answer takes the place of
// the one before, and one with no notes clears them (Discard, WL-4). Undo takes the file away.
import { SWAP_WORDS, type Note } from './assist';
import { randomId } from './files';
import { announce } from './news';
import { shelf } from './records';

type Screening = { v: 1; who: string; when: string; notes: Note[] };

const text = (x: unknown) => typeof x === 'string';
// `.studio/screening/`: <time>_<random>.json, indented.
const shelved = shelf<Screening>({
  folder: 'screening',
  whole: (s) => s.v === 1 && Array.isArray(s.notes) && s.notes.every((n) => n && [n.row, n.words, n.note, n.swap, n.lesson, n.path, n.page ?? ''].every(text) && n.swap.split(/\s+/).filter(Boolean).length <= SWAP_WORDS),
});

/** Keeps a pasted answer's flags. Gives the file's name, for Undo. */
export async function addScreening(dir: FileSystemDirectoryHandle, notes: Note[], who: string, now = new Date()): Promise<string> {
  const when = now.toISOString();
  const name = `${when.replace(/[-:.]/g, '')}_${randomId()}.json`;
  await shelved.write(dir, name, { v: 1, who, when, notes });
  await announce(dir, 'screening');
  return name;
}

/** Discards the answer in the file `shown` (WL-4) for everyone: an answer with no notes, named a moment after it. Gives
 *  the file's name, for Undo. Named by that file and not by the clock: it clears the answer the person saw, however this
 *  computer's clock runs, and never one pasted since on another computer. */
export async function discardScreening(dir: FileSystemDirectoryHandle, shown: string, who: string, now = new Date()): Promise<string> {
  const [, day, h, m, s, ms] = /^(\d{4}\d{2}\d{2})T(\d{2})(\d{2})(\d{2})(\d{3})Z_/.exec(shown) ?? [];
  const at = Date.parse(`${day?.slice(0, 4)}-${day?.slice(4, 6)}-${day?.slice(6)}T${h}:${m}:${s}.${ms}Z`);
  // A file named by hand has no time to go by: the clock's.
  return addScreening(dir, [], who, Number.isNaN(at) ? now : new Date(at + 1));
}

export const removeScreening = (dir: FileSystemDirectoryHandle, name: string) => shelved.remove(dir, name);

/** The newest answer's flags, each with an id of its own (the file and its place in it); none when nothing was pasted. */
export async function latestScreening(dir: FileSystemDirectoryHandle): Promise<(Note & { id: string })[]> {
  // The newest that can be read: one half-written, or still being brought in by the shared folder, hides nothing.
  for (const name of (await shelved.names(dir)).reverse()) {
    const found = await shelved.read(dir, name);
    if (found) return found.notes.map((n, i) => ({ ...n, id: `${name.slice(0, -5)}#${i}` }));
  }
  return [];
}
