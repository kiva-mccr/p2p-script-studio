// The guided tour in the example (AP-34, board 53; brought up to date by AP-47, board 66): a few steps per tab, each pointing at a part of the page marked
// with data-tour="…". Only the example shows it. Each tab's tour plays once by itself; Skip tour stops them all.

import type { Helper } from './helpers.svelte';
import { keep, recall } from './remember';

export type Tab = 'write' | 'review' | 'history' | 'assets';
// unfold: the timeline's drawer opens for the step and folds again after it, if it was folded (Tour.svelte).
// show: the ? menu held open, or Feedback mode shown in use, for the step only (issue #202, lib/help.svelte.ts).
// wiki: the side panel shows its Wiki tab for the step, and goes back as it was after it (Planning.svelte).
// The helpers part (HP-9) adds: helper, whose card it is; sign, a selector for the helper's sign, ringed in place of a
// marked part; dots, the ⋯ held on the first row for the step; drop, every Images & files cell lit as if a file were
// dragged over the page.
export type Step = { target?: string; title: string; text: string; unfold?: true; show?: 'menu' | 'feedback'; wiki?: true;
  helper?: Helper; sign?: string; dots?: true; drop?: true };

export const TABS: Record<Tab, string> = { write: 'Write', review: 'Review', history: 'History', assets: 'Assets' };

// Keep these in step with the app: when a feature named here moves or changes, change its step (tests/e2e/tour.spec.ts
// plays every tour and fails if a step's part is gone).
export const TOURS: Record<Tab, Step[]> = {
  write: [
    { target: 'row', title: 'A row is one moment', text: 'What is said, what is on screen, and its pictures and files, side by side. Click any cell to type; hover for its tools: move, flag, add, delete, or § to make a section.' },
    { target: 'take', title: 'Record the voice-over', text: 'The microphone records a take of this line. This example has takes already: Play in the top bar plays the whole script with them.' },
    { target: 'files', title: 'Pictures and files', text: 'Drop a file here, paste a link, note something still to find, or pick a file from another script. Click one to preview it; ✎ Edit on a video cuts, speeds up or crops it.' },
    { target: 'timeline-bar', title: 'Holds and placeholders', text: 'A bar between rows: hold the last picture 2 s, or keep 3 s for a shot still to come. Click it to change the seconds or the words.' },
    { target: 'side', title: 'Planning and comments', text: 'Planning holds the goals and an outline with tick boxes; Comments lists what reviewers asked for, to sort or put On hold. Drag a tab to the left side to see two at once.' },
    { target: 'side', title: 'The team\'s wiki', text: 'Pages, sources and small calculators the whole team shares. Cite, on a box\'s toolbar, adds a source or a page to a line, like the [3] in row 5; a "Needs a source" flag clears once its row has one.', wiki: true },
    { target: 'timeline', title: 'The storyboard timeline', text: 'The video in rough: every row\'s pictures in order, timed by its take. It folds away at the bottom of the screen: click its bar, or scroll past the bottom, to open it. Click a block to pick its pictures or cut on a word; a video longer than its row runs on under the next. While the script plays, a small preview shows beside the tracks; ⤢ makes it big, to move and resize. View sets the playback speed and puts the words over the preview.', unfold: true },
    { target: 'presence', title: 'Saved, and who was here', text: 'Every change saves as you type, beside how long the script runs. "Ana · 3 h ago" is who was here last: click it to see everyone who opened the script.' },
    { target: 'actions', title: 'Play, share and export', text: 'Play the script, copy a link, print, or export. ⋯ has Find and replace, Teleprompter, Credits and Settings, where you can change the keyboard shortcuts or hide help text like this.' },
    { target: 'help', title: 'Tell us what you think', text: '? holds Feedback… and the app\'s version. Anything odd, missing or confusing, or an idea: we want to hear it, from everyone who uses the app.', show: 'menu' },
    { target: 'feedback', title: 'Feedback mode', text: 'Feedback… turns the pointer into a picker: click the part it\'s about (outlined in orange), write what\'s wrong, and send it with a picture of that part, the script\'s words covered.', show: 'feedback' },
  ],
  review: [
    { target: 'review-note', title: 'The note from the writer', text: 'What Sam asked when sending it for review again. The number on the Review tab was the rows changed since it was sent back.' },
    { target: 'review-changed', title: 'What\'s changed', text: 'Rows changed since the last review are marked in blue, with what they said before.' },
    { target: 'review-row', title: 'Select text to comment', text: 'Select any words, or double-click one, and the comment box opens on them: comment, or suggest new words. Comment on a row works too.' },
    { target: 'review-folds', title: 'Fold a column', text: '‹ folds a column you don\'t need right now; a grey dot shows a row has something in it.' },
    { target: 'review-cards', title: 'Comments and suggestions', text: 'Reply, resolve, accept a suggestion, or put a comment On hold. Sort them by line, time or type.' },
    { target: 'review-timeline', title: 'The timeline, to look at', text: 'The same timeline as Write, read only. Comment on a block and it lands on its row, "on the timeline".', unfold: true },
    { target: 'actions', title: 'Approve or send back', text: 'When you are done, approve the script, or send it back to the writer with a note.' },
  ],
  history: [
    { target: 'versions', title: 'Every version', text: 'Each save is a version, newest first, with who made it, when, and the note sent with it.' },
    { target: 'changes', title: 'What changed', text: 'Old words struck through, new ones in green. Restore this version brings back any older one.' },
    { target: 'publish', title: 'Official versions', text: 'Publish a named version, w1, w2 …, when a draft is signed off. The small saves between them fold away.' },
  ],
  assets: [
    { target: 'assets-list', title: 'Everything the video needs', text: 'Every file, link and "still to find" note in the script, grouped by what needs doing.' },
    { target: 'assets-jump', title: 'Go to the row', text: 'A row number takes you to that row in Write. A name opens the file or link.' },
    { target: 'assets-order', title: 'Two ways to list', text: 'By what needs doing, or row by row under the section names.' },
    { target: 'assets-unused', title: 'Files no row uses', text: 'Files left in assets/ that no row names gather here. Move them out to removed/ in one go; Undo brings them back.' },
  ],
};

// Meet the helpers (HP-9, mock-up https://claude.ai/artifact/4ya8CvZ2UnPZSkbn9yTjN2): the tour's optional last part,
// on Write, one card per helper that is on. The words are the mock-up's; the speaker list's (off until switched on,
// so not in the mock-up) are in the same voice. A new helper with a sign gets a line here (rules.test.ts).
export const MEET: (Step & { helper: Helper })[] = [
  { helper: 'pencils', sign: '.pencil', title: 'A pencil means you can rename', text: 'Double-click any name with a pencil beside it to edit it. The pencil is only the sign: double-click works without it.' },
  { helper: 'dots', sign: '.act-dots', dots: true, title: '⋯ means there is a menu', text: 'Right-click a row, a file, a timeline block or a comment for its actions and keys. The ⋯ opens the same menu.' },
  { helper: 'row-keys', sign: '[data-row] .row-keys', title: 'Keys for the row you are in', text: 'A grey line under the row with the cursor lists its keys: add a row, move it, go row to row, delete.' },
  { helper: 'row-hold', sign: '[data-row] .grip', title: 'Hold a row to move it', text: 'Press and hold a row until the ring fills, then move it. The faint grip drags it at once.' },
  { helper: 'grip', sign: '.file-grip', title: 'Drag a file to another row', text: 'The grip on a file says it can be dragged to another row to use it there too. The rows that can take it light up.' },
  { helper: 'drop-cells', target: 'files', drop: true, title: 'Drop files on a row', text: 'Drag a file from your computer over the page: every Images & files cell lights with “Drop here”.' },
  { helper: 'speaker-list', sign: '.speaker .opens', title: 'Pick the speaker from a list', text: 'The ▾ on a row\'s speaker opens a list of who can say it. Click it, or select the speaker and type a first letter.' },
  { helper: 'wheel-zoom', sign: '.wheel-words', unfold: true, title: 'The wheel zooms the timeline', text: 'Turn the wheel on the timeline to zoom. Hold Shift to scroll along it.' },
  { helper: 'join', target: 'history-tab', title: 'Join versions in History', text: 'In History, the filled dot grows under the pointer: drag it onto another version to join them.' },
];

// The last card of each tab: hands the page over.
export const YOUR_TURN: Record<Tab, string> = {
  write: 'Press Play to watch the timeline play along, or try anything: nothing leaves this browser, and Start over puts the example back. Review, History and Assets each have a short tour too.',
  review: 'Try a comment or a suggestion, then see it from the writer\'s side in Write.',
  history: 'Change a word in Write, then come back here to see it as a new version.',
  assets: 'That is the tour. Take the tour, in the blue strip, plays a tab\'s tour again.',
};

const SKIPPED = 'tour-skipped';
const SEEN = 'tour-seen';

// Whether a tab's tour should play by itself: not skipped, and not seen yet in this browser.
export function tourDue(tab: Tab): boolean {
  return recall(SKIPPED) !== 'yes' && !seenTabs().includes(tab);
}

export function tourSeen(tab: Tab): void {
  if (!seenTabs().includes(tab)) keep(SEEN, [...seenTabs(), tab].join(' '));
}

// Skip tour: no tab plays its tour by itself again (Take the tour still does).
export function skipTours(): void {
  keep(SKIPPED, 'yes');
}

// Take the tour on the welcome (HP-7): every tab's tour plays by itself again, as on a first visit.
export function tourAfresh(): void {
  keep(SKIPPED, '');
  keep(SEEN, '');
}

function seenTabs(): string[] {
  return recall(SEEN).split(' ').filter(Boolean);
}
