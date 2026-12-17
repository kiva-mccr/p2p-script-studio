// How far through a review round the writer is (CM-1, issue #788, the user's pick A): the comments and suggestions
// made since the script was last sent for review, and how many of them are resolved. Held ones and ones from an
// earlier round don't count.

import type { Thread } from './comments';

export type Round = { done: number; of: number };

/** The round's threads since `since` (the last "Sent for review"), or null when there has been no send or no comment since. */
export function roundProgress(threads: Thread[], since: string): Round | null {
  if (!since) return null;
  const round = threads.filter((t) => !t.deleted && !t.held && !t.aside && t.comment.when >= since);
  if (!round.length) return null;
  return { done: round.filter((t) => t.resolved).length, of: round.length };
}

/** A few words of encouragement under the bar (the user kept them "for now", 2026-12-16): at the start, halfway, one
 * left and the end. Nothing in between, so it never nags. */
export function cheer({ done, of }: Round): string {
  if (done === of) return 'All resolved. Send it back for review when ready.';
  if (done === 0) return '';
  if (of - done === 1) return 'One left.';
  if (done === 1) return 'Nice start.';
  if (done * 2 === of || (done * 2 > of && (done - 1) * 2 < of)) return 'Halfway there.';
  return '';
}
