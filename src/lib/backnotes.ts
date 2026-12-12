// Notes for the writer from several reviewers (#248, board 84): `.studio/notes/`, one file per note, change or tick
// (docs/studio-folder.md). The newest file about a note counts.

import { announce } from './news';
import { randomId } from './files';
import { shelf } from './records';
import { asNow } from './renamed';

// `by` wrote the note; `who` wrote this file (a tick in Write is the writer's). `made`: when the note was first added.
export type BackNote = { v: 1; id: string; by: string; who: string; when: string; made: string; text: string; removed?: true };
// A note as a send back carries it in its History entry (`notes`).
export type SentNote = { id: string; by: string; made: string; text: string };

// Every note, newest file each. A file still being written is skipped; the next read finds it.
export async function readBackNotes(dir: FileSystemDirectoryHandle): Promise<Map<string, BackNote>> {
  const notes = new Map<string, BackNote>();
  // Names sort by time: the last one counts. Each under the names its people have now (ME-1, lib/renamed.md).
  for (const [, note] of await shelved.readAll(dir)) notes.set(note.id, asNow(note, 'by', 'who'));
  return notes;
}

// A new file about a note: added, changed, ticked or deleted (`removed`).
export async function writeBackNote(dir: FileSystemDirectoryHandle, note: Omit<BackNote, 'v' | 'when'>, now = new Date()): Promise<BackNote> {
  const when = now.toISOString();
  const file: BackNote = { v: 1, ...note, when };
  await shelved.write(dir, `${when.replace(/[-:.]/g, '')}_${note.id}_${randomId()}.json`, file);
  await announce(dir, 'note');
  return file;
}

// Notes added since the round began (`since`, the newest "Sent for review"; '' for any time), not deleted, oldest first.
export function waiting(notes: Map<string, BackNote>, since: string): BackNote[] {
  const from = since ? Date.parse(since) : 0;
  return [...notes.values()].filter((n) => !n.removed && Date.parse(n.made) >= from).sort((a, b) => a.made.localeCompare(b.made));
}

export function newId(): string {
  return randomId();
}

// `.studio/notes/`: <time>_<note's id>_<random>.json, indented.
const shelved = shelf<BackNote>({ folder: 'notes', whole: (n) => n.v === 1 && !!n.id && typeof n.text === 'string' });
