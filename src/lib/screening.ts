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

/** Keeps a pasted answer's flags, in the file `name`. Gives the file's name, for Undo. */
export async function addScreening(dir: FileSystemDirectoryHandle, notes: Note[], who: string, now = new Date(), name = `${now.toISOString().replace(/[-:.]/g, '')}_${randomId()}.json`): Promise<string> {
  await shelved.write(dir, name, { v: 1, who, when: now.toISOString(), notes });
  await announce(dir, 'screening');
  return name;
}

/** Discards the answer in the file `shown` (its name without `.json`) for everyone (WL-4): an answer with no notes,
 *  named to come right after it. Gives the file's name, for Undo. By that name and not by the clock: it clears the
 *  answer the person saw, however this computer's clock runs, and never one pasted since on another computer. */
export const discardScreening = (dir: FileSystemDirectoryHandle, shown: string, who: string): Promise<string> =>
  addScreening(dir, [], who, undefined, `${shown}_${randomId()}.json`);

/** Takes an answer, or a discard, back (Undo). */
export async function removeScreening(dir: FileSystemDirectoryHandle, name: string): Promise<void> {
  await shelved.remove(dir, name);
  await announce(dir, 'screening');
}

const idOf = (file: string, i: number) => `${file.slice(0, -5)}#${i}`;

/** The notes with these ids, whichever answer they came in (WL-5); an id that names none is passed over. */
export async function notesOf(dir: FileSystemDirectoryHandle, ids: string[]): Promise<Map<string, Note & { id: string }>> {
  const files = [...new Set(ids.filter((id) => id.includes('#')).map((id) => `${id.split('#')[0]}.json`))];
  if (!files.length) return new Map();
  return new Map((await shelved.readAll(dir, files)).flatMap(([name, s]) => s.notes.map((n, i) => [idOf(name, i), { ...n, id: idOf(name, i) }] as const)));
}

/** The newest answer's flags, each with an id of its own (the file and its place in it); none when nothing was pasted. */
export async function latestScreening(dir: FileSystemDirectoryHandle): Promise<(Note & { id: string })[]> {
  // The newest that can be read: one half-written, or still being brought in by the shared folder, hides nothing.
  for (const name of (await shelved.names(dir)).reverse()) {
    const found = await shelved.read(dir, name);
    if (found) return found.notes.map((n, i) => ({ ...n, id: idOf(name, i) }));
  }
  return [];
}
