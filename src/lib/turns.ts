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
