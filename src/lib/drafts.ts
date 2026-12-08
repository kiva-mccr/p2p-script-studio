// Comments started in Review and not sent yet (RV-32, the user's mock-up, 2026-12-02): each keeps its own words, so
// selecting other words opens a fresh box and the started one folds to a line, ready to go back to. Kept in this
// browser per script until you send it back or approve it.

import { dbName } from '../appname';
import type { Field } from './comments';
import { browserStore } from './versioncache';

export type Target = { row: string; field: Field; quote: string; on?: 'timeline' };
export type Draft = Target & {
  id: string;
  text: string; // the comment, or while suggesting the new words
  said: string; // the comment, kept while suggesting (UX-9)
  changed: string; // the new words, kept while back on Comment
  suggesting: boolean;
  why: string; // a suggestion's reason (RV-27)
  whyOpen: boolean;
  files: File[];
};

export const newDraft = (t: Target): Draft => ({ ...t, id: crypto.randomUUID(), text: '', said: '', changed: '', suggesting: false, why: '', whyOpen: false, files: [] });

// Anything written: a comment, changed words, a reason or a file. A draft with none is blank: never kept or folded.
export function wrote(d: Draft): boolean {
  const words = d.suggesting ? d.text !== d.quote || !!d.said.trim() : !!d.text.trim() || (!!d.changed && d.changed !== d.quote);
  return words || !!d.why.trim() || d.files.length > 0;
}

// Leaving the open draft: a blank one goes, a started one stays (folded).
export function leave(list: Draft[], open: string): Draft[] {
  return list.filter((d) => d.id !== open || wrote(d));
}

// A box opened on words (or a row): a blank open box moves to them; else a fresh one opens and the started one folds.
export function opening(list: Draft[], open: string, t: Target): { list: Draft[]; open: string } {
  const now = list.find((d) => d.id === open);
  if (now && !wrote(now)) {
    const moved = { ...newDraft(t), id: now.id };
    return { list: list.map((d) => (d === now ? moved : d)), open: now.id };
  }
  const fresh = newDraft(t);
  return { list: [fresh, ...list], open: fresh.id };
}

// Kept per script folder. Files are kept too (IndexedDB holds them); a private window keeps nothing.
const kept = browserStore<Draft[]>(dbName('drafts'), 1);

export async function recallDrafts(dir: FileSystemDirectoryHandle): Promise<Draft[]> {
  return (await kept.recall([dir.name])).get(dir.name) ?? [];
}

export function keepDrafts(dir: FileSystemDirectoryHandle, list: Draft[]): Promise<void> {
  return kept.keep([[dir.name, list.filter(wrote)]]);
}

// Sent back or approved: this round's drafts are over, kept and shown (Review listens for `FORGOTTEN`).
export const FORGOTTEN = 'studio-drafts-forgotten';
export function forgetDrafts(dir: FileSystemDirectoryHandle): Promise<void> {
  window.dispatchEvent(new CustomEvent(FORGOTTEN, { detail: dir.name }));
  return kept.keep([[dir.name, []]]);
}
