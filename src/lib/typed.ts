// A reply or an edit being typed in a comment card, kept while the card is out of the page (DK-3, lib/typed.md):
// the Comments tab carried to the other side, its side folded, or another tab of the app shown.
import type { Attachment } from './comments';

export type Typed = { replying: boolean; reply: string; replyFiles: File[]; editing: string; edit: string; editKept: Attachment[]; editFiles: File[] };

const kept = new Map<string, Typed>();

/** Keeps what a card has open, as it is typed; null once its boxes are closed. */
export function keepTyped(id: string, typed: Typed | null): void {
  if (typed) kept.set(id, typed);
  else kept.delete(id);
}

/** What the last card for this comment had open, for a new card to start from. */
export const typedOf = (id: string): Typed | undefined => kept.get(id);
