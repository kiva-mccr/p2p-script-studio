// How far through a review round the writer is (CM-1, issue #788, the user's pick A): the comments and suggestions
// made since the script was last sent for review, how many are resolved and how many are on hold (the user's ask,
// 2026-12-22: held ones stay counted, a yellow stretch after the green). Ones from an earlier round don't count.

import type { Thread } from './comments';

export type Round = { done: number; held: number; of: number };

/** The round's threads since `since` (the last "Sent for review"), or null when there has been no send or no comment since. */
export function roundProgress(threads: Thread[], since: string): Round | null {
  if (!since) return null;
  const round = threads.filter((t) => !t.deleted && !t.aside && t.comment.when >= since);
  if (!round.length) return null;
  const done = round.filter((t) => t.resolved).length;
  return { done, held: round.filter((t) => !t.resolved && t.held).length, of: round.length };
}

/** Nothing left open: every comment of the round resolved or on hold (the user's pick, 2026-12-22: only holds left
 * counts as done). */
export const dealtWith = ({ done, held, of }: Round) => done + held === of;

/** A few words of encouragement under the bar (the user kept them "for now", 2026-12-16): at the start, halfway, one
 * left and the end. Nothing in between, so it never nags. */
export function cheer(round: Round): string {
  const { held, of } = round;
  const done = round.done + held; // a hold is dealt with, for now
  if (done === of) return held ? 'All dealt with. Send it back for review when ready.' : 'All resolved. Send it back for review when ready.';
  if (done === 0) return '';
  if (of - done === 1) return 'One left.';
  if (done === 1) return 'Nice start.';
  if (done * 2 === of || (done * 2 > of && (done - 1) * 2 < of)) return 'Halfway there.';
  return '';
}
