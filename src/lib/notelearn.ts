// What an assistant's notes teach (WL-5, Kiva's picks and Go 2026-12-28), the same way comments do: a note can be saved as
// a lesson, one whose swap was used counts as an accepted suggestion, and what was set aside with "Doesn't apply" goes
// into the next copied text so it isn't raised again. See notelearn.md.
import { hasWhole, hasWords, loose, type Aside, type Note } from './assist';
import type { Thread } from './comments';
import { hideKey, pastFrom, type Past } from './prescreen';
import { readHides, type Hide } from './prescreenhides';
import { notesOf } from './screening';
import type { Row } from './script';
import { shown } from './shown';

export type Flag = Note & { id: string };
/** A note as its card shows it. `gone`: the row no longer has its words. `how` is '' while it is open. */
export type Judged = Flag & { how: '' | Exclude<Hide['how'], undefined>; gone: boolean; end?: Hide };

/** Whether the row now says a note's swap: its new words are there, and the old ones aren't (or are part of the new). */
const swapped = (f: Note, row: Row, gone: boolean) => !!f.swap && !!f.words && hasWhole(row, f.swap) && (gone || loose(f.swap).includes(loose(f.words)));

/** How a note resolved by hand on this row ended. */
export const howOf = (f: Note, row: Row): 'resolved' | 'used' => (swapped(f, row, !hasWords(row, f.words)) ? 'used' : 'resolved');

/** The notes to show, open or resolved: none for a row that is gone or a note set aside. One whose words were edited
 *  away is resolved by that alone, as a comment is; it is open again if they come back. */
export function judge(flags: Flag[], rows: Row[], ends: ReadonlyMap<string, Hide>): Judged[] {
  const by = new Map(rows.map((row) => [row.id, row]));
  return flags.flatMap((f) => {
    const row = by.get(f.row);
    const end = ends.get(hideKey(f.id, f.row));
    if (!row || (end && !end.how)) return [];
    const gone = !!f.words && !hasWords(row, f.words);
    const used = swapped(f, row, gone);
    // A used swap whose old words are back (typed back, or another branch) is open here again.
    const how = end?.how === 'used' ? (gone || used ? 'used' : '') : (end?.how ?? (gone ? (used ? 'used' : 'resolved') : ''));
    return [{ ...f, how, gone, end }];
  });
}

/** A note as the comment it is like, for saving it as a lesson and for what a used swap teaches. */
export function threadOf(f: Flag & Partial<Judged>, row: Row | undefined, me: string): Thread {
  const seen = !!row && !!f.words && [f.words, f.swap].some((w) => w && loose(shown(row).seen).includes(loose(w)) && !loose(shown(row).said).includes(loose(w)));
  const used = f.how === 'used';
  const when = f.end?.when ?? '';
  const swap = !!f.words && !!f.swap;
  return {
    comment: { v: 1, id: f.id, kind: swap ? 'suggestion' : 'comment', who: 'The assistant', when, row: f.row, field: seen ? 'on_screen' : 'dialogue', quote: f.words, text: f.note, ...(swap ? { replace: f.swap } : {}) },
    replies: [],
    resolved: !!f.how,
    ...(f.how ? { by: f.end?.who ?? me, ...(when ? { done: when } : {}) } : {}),
    ...(used ? { decision: 'accepted' as const } : {}),
  };
}

/** What the used swaps among these notes teach: the same as suggestions accepted. */
export const usedOf = (notes: Judged[], script: string, numbers?: Map<string, number>): Past[] =>
  notes.filter((f) => f.how === 'used').flatMap((f) => pastFrom(threadOf(f, undefined, ''), script, numbers?.get(f.row) ?? 0) ?? []);

export type Learnt = { used: Past[]; aside: (Aside & { when: string })[] };

/** What a script's notes have taught so far, whichever answer they came in: the swaps used, and what was set aside. */
export async function learntIn(dir: FileSystemDirectoryHandle, script: string): Promise<Learnt> {
  const ends = [...(await readHides(dir)).values()];
  const notes = await notesOf(dir, ends.map((h) => h.lesson));
  const learnt: Learnt = { used: [], aside: [] };
  for (const h of ends) {
    // On another row it is the lesson saved from the note that was set aside, not the note.
    const f = notes.get(h.lesson)?.row === h.row ? notes.get(h.lesson) : undefined;
    if (h.how === 'used' && f) learnt.used.push(...usedOf([{ ...f, how: 'used', gone: true, end: h }], script));
    else if (!h.how) learnt.aside.push({ row: h.row, words: f?.words ?? '', note: f?.note ?? '', lesson: f ? '' : h.lesson, when: h.when });
  }
  return learnt;
}
