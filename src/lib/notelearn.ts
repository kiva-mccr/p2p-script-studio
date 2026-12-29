// What an assistant's notes teach (WL-5, Kiva's picks and Go 2026-12-28), the same way comments do: a note can be saved as
// a lesson, one whose swap was used counts as an accepted suggestion, and what was set aside with "Doesn't apply" goes
// into the next copied text so it isn't raised again. See notelearn.md.
import { hasWhole, hasWords, loose, type Aside, type Note } from './assist';
import type { Thread } from './comments';
import { hideKey, pastFrom, type Past } from './prescreen';
import { addHide, readHides, type Decided, type Hide } from './prescreenhides';
import { latestScreening, notesOf } from './screening';
import type { Row } from './script';
import { shown } from './shown';

export type Flag = Note & { id: string };
/** A note as its card shows it. `gone`: the row no longer has its words. `how` is '' while it is open. `applied`: said to apply (WL-7), open or not. */
export type Judged = Flag & { how: '' | 'resolved' | 'used'; gone: boolean; end?: Hide; applied?: Hide };

/** The notes to show, open or resolved: none for a row that is gone or a note set aside. One whose words were edited
 *  away is resolved by that alone, as a comment is; it is open again if they come back. */
export function judge(flags: Flag[], rows: Row[], ends: ReadonlyMap<string, Decided>): Judged[] {
  const by = new Map(rows.map((row) => [row.id, row]));
  return flags.flatMap((f) => {
    const row = by.get(f.row);
    const said = ends.get(hideKey(f.id, f.row));
    if (!row || (said && !said.how)) return [];
    const end = said?.how === 'applies' ? undefined : said; // one that applies stands as if nothing was said
    const swap = !!f.words && !!f.swap && hasWhole(row, f.swap);
    // With the swap there, the old words left only inside a longer word ("art" in "starts") are gone too.
    const gone = !!f.words && (!hasWords(row, f.words) || (swap && !hasWhole(row, f.words)));
    // A used swap whose old words are back (typed back, or another branch) is open here again.
    const how = end?.how === 'used' ? (gone ? 'used' : '') : ((end?.how as 'resolved' | undefined) ?? (gone ? (swap ? 'used' : 'resolved') : ''));
    return [{ ...f, how, gone, end, applied: said?.applied }];
  });
}

/** A note as the comment it is like, for saving it as a lesson. One an edit resolved names nobody: who typed it isn't
 *  known, only whose computer saw it. */
export function threadOf(f: Flag & Partial<Judged>, row: Row | undefined): Thread {
  const seen = !!row && !!f.words && [f.words, f.swap].some((w) => w && loose(shown(row).seen).includes(loose(w)) && !loose(shown(row).said).includes(loose(w)));
  const when = f.end?.when ?? '';
  const swap = !!f.words && !!f.swap;
  return {
    comment: { v: 1, id: f.id, kind: swap ? 'suggestion' : 'comment', who: 'The assistant', when, row: f.row, field: seen ? 'on_screen' : 'dialogue', quote: f.words, text: f.note, ...(swap ? { replace: f.swap } : {}) },
    replies: [],
    resolved: !!f.how,
    ...(f.how && when ? { done: when } : {}),
    ...(f.how === 'resolved' && f.end ? { by: f.end.who } : {}),
    ...(f.how && !(f.how === 'resolved' && f.end) ? { gone: { v: 1, id: '', kind: 'resolve', who: '', when, why: 'replaced', ...(f.how === 'used' ? { was: f.words, now: f.swap } : {}) } } : {}),
  };
}

/** What the used swaps among these notes teach: the same as suggestions accepted. */
export const usedOf = (notes: Judged[], script: string, numbers?: Map<string, number>): Past[] =>
  notes.filter((f) => f.how === 'used').flatMap((f) => pastFrom({ ...threadOf(f, undefined), decision: 'accepted' }, script, numbers?.get(f.row) ?? 0) ?? []);

type Said = Aside & { when: string; id: string; done?: boolean }; // `done`: said to apply, and resolved since
export type Learnt = { used: Past[]; aside: Said[]; applied: Said[] };

/** What a script's notes have taught so far, whichever answer they came in: the swaps used, what was set aside,
 *  and what was said to apply (WL-7). */
export async function learntIn(dir: FileSystemDirectoryHandle, script: string): Promise<Learnt> {
  const ends = [...(await readHides(dir)).values()];
  const notes = await notesOf(dir, ends.map((h) => h.lesson));
  const learnt: Learnt = { used: [], aside: [], applied: [] };
  for (const h of ends) {
    // On another row it is the lesson saved from the note that was set aside, not the note.
    const f = notes.get(h.lesson)?.row === h.row ? notes.get(h.lesson) : undefined;
    if (h.how === 'used' && f) learnt.used.push(...usedOf([{ ...f, how: 'used', gone: true, end: h }], script));
    const said = h.applied ?? (h.how ? undefined : h);
    if (said) (h.applied ? learnt.applied : learnt.aside).push({ id: h.lesson, row: h.row, words: f?.words ?? said.words ?? '', note: f?.note ?? said.title ?? '', lesson: f ? '' : h.lesson, why: said.why ?? '', when: said.when, ...(h.applied && h.how !== 'applies' ? { done: true } : {}) });
  }
  return learnt;
}

/** Keeps the used swaps of the newest answer not kept yet: before another answer takes its place, or it is discarded. */
export async function keepUsed(dir: FileSystemDirectoryHandle, rows: Row[], who: string): Promise<void> {
  const used = judge(await latestScreening(dir), rows, await readHides(dir)).filter((f) => f.how === 'used' && !f.end);
  for (const f of used) await addHide(dir, f.id, f.row, who, new Date(Math.max(Date.now(), (Date.parse(f.applied?.when ?? '') || 0) + 1)), 'used'); // after what was said, whatever the clocks
}
