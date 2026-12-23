// The guided tour in the example (AP-34, board 53; brought up to date by AP-47, board 66): a few steps per tab, each pointing at a part of the page marked
// with data-tour="…", and declared by the screen that draws that part (TR-1). Only the example shows it. Each tab's
// tour plays once by itself; Skip tour stops them all.

import type { Helper } from './helpers.svelte';
import { keep, recall } from './remember';

export type Tab = 'write' | 'review' | 'history' | 'assets';
// unfold: the timeline's drawer opens for the step and folds again after it, if it was folded (Tour.svelte).
// show: the ? menu held open, Feedback mode shown in use, or the script played without sound (TR-5), for the step only
// (issue #202, lib/help.svelte.ts).
// wiki: the side panel shows its Wiki tab for the step, and goes back as it was after it (Planning.svelte).
// The helpers part (HP-9) adds: helper, whose card it is; sign, a selector for the helper's sign, ringed in place of a
// marked part; dots, the ⋯ held on the first row for the step; drop, every Images & files cell lit as if a file were
// dragged over the page.
// demo (TR-2): the gesture a ghost pointer acts out on a copy drawn over the page while the card shows (lib/tourdemo.ts);
// fold (TR-5) presses the page's own ‹ and opens the column again when the card goes.
// tab (TR-4): a helper's card shown on another tab (Join on History's timeline); the next card goes back to Write.
// peek (TR-4): a picture in the card of a page the tour can't open (the script list's replies, RepliesPeek.svelte).
export const DEMOS = ['select', 'hold', 'drag', 'wheel', 'menu', 'drop', 'fold'] as const;
export type Demo = (typeof DEMOS)[number];
export type Step = { target?: string; title: string; text: string; unfold?: true; show?: 'menu' | 'feedback' | 'play'; wiki?: true;
  helper?: Helper; sign?: string; dots?: true; drop?: true; demo?: Demo; tab?: Tab; peek?: 'replies' };

export const TABS: Record<Tab, string> = { write: 'Write', review: 'Review', history: 'History', assets: 'Assets' };

// A screen declares its own cards (TR-1, the user: "adaptive to the features themselves rather than hardcoded"), in
// its module script, on one line each: `tourStep('write', 30, { target: 'files', title: '…', text: '…' })`. The tour
// of a tab is whatever is declared for it, in the order of the numbers (left in tens, so a new card fits between);
// 'helpers' is Meet the helpers (HP-9), one card per helper, played on Write. A screen that goes takes its cards with
// it; a part that isn't on the page when its card comes is left out (Tour.svelte).
export type Part = Tab | 'helpers';
const declared = new Map<string, { part: Part; order: number; step: Step }>();

export function tourStep(part: Part, order: number, step: Step): void {
  declared.set(`${part} ${order}`, { part, order, step }); // by its place: a screen loaded again (the dev server) says it once
}

export function tourSteps(part: Part): Step[] {
  return [...declared.values()].filter((d) => d.part === part).sort((a, b) => a.order - b.order).map((d) => d.step);
}

// The last card of each tab: hands the page over.
export const YOUR_TURN: Record<Tab, string> = {
  write: 'Press Play to watch the timeline play along, or try anything: nothing leaves this browser, and Start over puts the example back. Review, History and Assets each have a short tour too.',
  review: 'Try a comment or a suggestion, then see it from the writer\'s side in Write.',
  history: 'Change a word in Write, then come back here to see it as a new version.',
  assets: 'That is the tour. Take the tour, in the strip at the top, plays a tab\'s tour again; Meet the helpers shows the small signs.',
};

const TAKEN = 'tour-taken';
const SEEN = 'tour-seen';

// Whether a tab's tour should play by itself: only once Take the tour was pressed (KP-114: never on a first visit by
// itself), and not seen yet in this browser.
export function tourDue(tab: Tab): boolean {
  return recall(TAKEN) === 'yes' && !seenTabs().includes(tab);
}

export function tourSeen(tab: Tab): void {
  if (!seenTabs().includes(tab)) keep(SEEN, [...seenTabs(), tab].join(' '));
}

// Skip tour: no tab plays its tour by itself again (Take the tour still does).
export function skipTours(): void {
  keep(TAKEN, '');
}

// Take the tour on the welcome: every tab's tour plays by itself once, as it comes, as on a first visit.
export function tourAfresh(): void {
  tourTaken();
  keep(SEEN, '');
}

// Take the tour on an open tab: that tab's tour plays, and the tabs not seen yet play theirs as they open.
export function tourTaken(): void {
  keep(TAKEN, 'yes');
}

function seenTabs(): string[] {
  return recall(SEEN).split(' ').filter(Boolean);
}
