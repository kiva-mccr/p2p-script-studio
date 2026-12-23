// A helper's first-time intro (HP-8, mock-up https://claude.ai/artifact/3BPw1VHVzixcNZxUEyqy1T): where each helper's
// sign is on the page and what its card says, in the order they are looked for. Plain data, so the tests' set-up
// (playwright.config.ts) can name them all. See intros.md.
import type { Helper } from './helpers.svelte';

// `choose`: a card that asks instead of telling (CM-5): its buttons set the choice `key` to their value, then it goes.
type Intro = { id: Helper; sign: string; title: string; text: string; choose?: { key: string; options: [value: string, label: string][] } };

export const INTROS: readonly Intro[] = [
  { id: 'dots', sign: '.act-dots', title: 'This has a menu',
    text: 'The ⋯ is a helper: it shows on things that have a menu. Click it, or right-click the thing itself.' },
  { id: 'row-keys', sign: '[data-row] .row-keys', title: 'Keys for this row',
    text: 'This grey line is a helper: it lists the keys for the row you are typing in. Try the first one for a new row.' },
  { id: 'wheel-zoom', sign: '.wheel-words', title: 'The wheel zooms here',
    text: 'These grey words are a helper. On the timeline, turn the wheel to zoom; hold Shift to scroll along.' },
  { id: 'row-hold', sign: '[data-row] .grip', title: 'Rows can be moved',
    text: 'The faint grip is a helper. Drag it, or press and hold the row until the ring fills, then move.' },
  { id: 'grip', sign: '.file-grip', title: 'This file can be carried',
    text: 'The grip is a helper. Drag it onto another row to use the file there too.' },
  { id: 'pencils', sign: '.pencil', title: 'This name can be changed',
    text: 'The pencil is a helper: it marks a name you can edit. Click it, or double-click the name.' },
  { id: 'speaker-list', sign: '.speaker .opens', title: 'Pick who says this row',
    text: 'The ▾ is a helper: the speaker opens as a list. Click it, or select it and type a first letter.' },
  { id: 'join', sign: '.signs .base', title: 'Versions can be joined',
    text: 'The filled dot grows under the pointer: that is a helper. Drag the dot onto another version to join the two.' },
  { id: 'review-select', sign: '.review .cell', title: 'Select words to comment',
    text: 'Select any text in the script to comment or suggest a change. The writer accepts or rejects each suggestion.' },
  { id: 'replies-ask', sign: 'section.replies', title: 'Where should replies show?',
    text: 'Replies to your comments can stay here above your scripts, have a tab of their own, or not show. Settings › Script list changes it later.',
    choose: { key: 'list-replies', options: [['', 'Keep here'], ['tab', 'Own tab'], ['off', 'Off']] } },
];

/** Whether a sign can be seen: drawn, not see-through, and inside the window. */
export function seen(el: Element, win: { innerWidth: number; innerHeight: number } = window): boolean {
  const box = el.getBoundingClientRect();
  if (!box.width || !box.height || box.bottom < 0 || box.right < 0 || box.top > win.innerHeight || box.left > win.innerWidth) return false;
  const style = getComputedStyle(el);
  return style.visibility !== 'hidden' && Number(style.opacity) > 0;
}
