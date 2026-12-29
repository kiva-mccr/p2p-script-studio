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
// on (BX-24c): the card belongs to Part 2 or 3 of the tour, played on that small example's script; without it, to Part 1.
export const DEMOS = ['select', 'hold', 'drag', 'wheel', 'menu', 'drop', 'fold'] as const;
export type Demo = (typeof DEMOS)[number];
export type Step = { target?: string; title: string; text: string; unfold?: true; show?: 'menu' | 'feedback' | 'play'; wiki?: true;
  on?: 2 | 3; helper?: Helper; sign?: string; dots?: true; drop?: true; demo?: Demo; tab?: Tab; peek?: 'replies' };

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

// The three parts of the tour, each on its own small example (BX-24c, Kiva 2026-12-29: "different smaller examples for
// different things or parts of the tutorial"), by the script's folder name, with the words under its name on the list.
export const PARTS: Record<string, { n: 1 | 2 | 3; what: string }> = {
  'Episode 03 - How Photosynthesis Works': { n: 1, what: 'Part 1: Write and review' },
  'Episode 04 - Follow One Raindrop': { n: 2, what: 'Part 2: Build the timeline' },
  'Short - Why Is the Sky Blue': { n: 3, what: 'Part 3: Finish and publish' },
};
// 0: any other script of the example (the big example's episode, one made to try), whose tour is Parts 1 and 2 at once.
export type PartNo = 0 | 1 | 2 | 3;
export const partOf = (folder: string | undefined): PartNo => PARTS[folder ?? '']?.n ?? 0;
// The tabs that have cards in each part (tour.test.ts holds it to what the screens declare).
export const TOURED: Record<PartNo, Tab[]> = { 0: ['write', 'review', 'history', 'assets'], 1: ['write', 'review', 'history'], 2: ['write', 'assets'], 3: ['write'] };
export const inPart = (step: Step, n: PartNo) => (n ? (step.on ?? 1) === n : step.on !== 3);

export function tourSteps(part: Part, n: PartNo = 0): Step[] {
  return [...declared.values()].filter((d) => d.part === part && (part === 'helpers' || inPart(d.step, n))).sort((a, b) => a.order - b.order).map((d) => d.step);
}

// The last card of each tab: hands the page over. A small example's last tab names the next part.
const ENDS: Record<Tab, string> = {
  write: 'Press Play to watch the timeline play along, or try anything: nothing leaves this browser, and Start over puts the example back. Review, History and Assets each have a short tour too.',
  review: 'Try a comment or a suggestion, then see it from the writer\'s side in Write.',
  history: 'Change a word in Write, then come back here to see it as a new version.',
  assets: 'That is the tour. Take the tour, in the Example menu at the top, plays a tab\'s tour again; Meet the helpers shows the small signs.',
};
const PART_ENDS: Record<PartNo, Partial<Record<Tab, string>>> = {
  0: {},
  1: {
    write: 'Try anything: nothing leaves this browser, and Start over puts the example back. Review and History each have a short tour too.',
    history: 'Change a word in Write, then come back here to see it as a new version. Part 2 is about the timeline: open Follow One Raindrop from the script list.',
  },
  2: {
    write: 'Press Play and watch the pictures change on their words, or try a cut of your own. Assets has a short tour too.',
    assets: 'Part 3 is about finishing: open Why Is the Sky Blue? from the script list.',
  },
  3: { write: 'That is the whole tour. Take the tour, in the Example menu at the top, plays a tab\'s tour again.' },
};
export const yourTurn = (tab: Tab, n: PartNo): string => PART_ENDS[n][tab] ?? ENDS[tab];

const TAKEN = 'tour-taken';
const SEEN = 'tour-seen';

// Whether a tab's tour should play by itself: only once Take the tour was pressed (KP-114: never on a first visit by
// itself), and not seen yet in this browser.
export function tourDue(tab: Tab, n: PartNo): boolean {
  return recall(TAKEN) === 'yes' && TOURED[n].includes(tab) && !seenTabs().includes(seenAs(tab, n));
}

export function tourSeen(tab: Tab, n: PartNo): void {
  if (!seenTabs().includes(seenAs(tab, n))) keep(SEEN, [...seenTabs(), seenAs(tab, n)].join(' '));
}

// Each part is seen on its own, and so is the big example's tour (0), which has more cards; Part 1 keeps the tab's plain name, as browsers have kept it since AP-34.
const seenAs = (tab: Tab, n: PartNo) => (n === 1 ? tab : `${tab}-${n}`);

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
