// One click or two (AR-7): a name whose click does something (goes to a branch, opens a link) and whose double-click
// edits it. The click waits DOUBLE ms to see whether a second one is coming; a double-click never does the click's job.
import { helpers } from './helpers.svelte';

const DOUBLE = 260;
let waiting: ReturnType<typeof setTimeout> | undefined; // one for the page: only one click can be waiting for its second
let pressed = 0; // counts first clicks
let ran = -1; // the first click whose job last ran

/** A click on such a name: `act` runs after the wait, or at once from the keyboard (Enter, Space). */
export function click(e: MouseEvent, act: () => void): void {
  e.preventDefault();
  clearTimeout(waiting);
  if (e.detail === 0) act();
  else if (e.detail === 1) {
    const mine = ++pressed;
    waiting = setTimeout(() => ((ran = mine), act()), DOUBLE);
  }
}

/** The double-click: the waiting click is dropped, and `edit` runs. A slow one, whose first click already did its
 * job, does nothing more: never both. */
export function double(e: MouseEvent, edit: () => void): void {
  e.preventDefault();
  clearTimeout(waiting);
  if (ran !== pressed) (helpers.used('pencils'), edit()); // Learning mode counts it (HP-6); else its own first click already did the job (the browser allows a longer gap than DOUBLE)
}
