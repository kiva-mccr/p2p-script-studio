// Write and Review take turns (RF-1, issue #782, the user's pick A): the script's step closes one of them, so the
// version reviewed stays the version. In review, Write is closed (Send back to writer opens it); a draft has Review
// closed (Send for review opens it). Approved and published close neither (published has its own lock). The try-it
// examples close neither (the user's pick, 2026-12-16): their tour walks through both tabs.

import { knob } from './knobs';

export type Turn = 'write' | 'review';

/** The tab the script's `status` closes, or '' for none. `take-turns` 0 turns it off (e2e tests type in Write on the
 * example's text, which is in review; the RF-1 tests turn it back on). */
export function closedTab(status: string, example: boolean): Turn | '' {
  if (example || !knob('take-turns', 1)) return '';
  return status === 'in review' ? 'write' : status === 'draft' ? 'review' : '';
}

/** Whether the tabs take turns at all here: off in the examples and in e2e tests (`take-turns` 0). */
export const turnsOn = (example: boolean): boolean => closedTab('draft', example) !== '';

// Quick fix (RF-1b, the mock-up's "Just a typo?"): Write opened for a moment while in review. Its saves are ordinary
// saves; History names an edit made while in review (the text before and after both in review) a quick fix, worked
// out from the text, so nothing new is written in the format.
export const QUICK = 'Quick fix during review';
const inReview = (text: string) => /^status: in review$/m.test(text.slice(0, text.indexOf('\n---', 3) + 1));
/** An edit saved while the script was in review: both its text and the one before are in review. */
export const duringReview = (v: { kind: string; text: string }, before: { text: string } | undefined): boolean =>
  v.kind === 'edit' && !!before && inReview(before.text) && inReview(v.text);
