// One click or two (AR-7): a name whose click does something (goes to a branch, opens a link) and whose double-click
// edits it. The click waits DOUBLE ms to see whether a second one is coming; a double-click never does the click's job.
const DOUBLE = 260;
let waiting: ReturnType<typeof setTimeout> | undefined; // one for the page: only one click can be waiting for its second

/** A click on such a name: `act` runs after the wait, or at once from the keyboard (Enter, Space). */
export function click(e: MouseEvent, act: () => void): void {
  e.preventDefault();
  clearTimeout(waiting);
  if (e.detail === 0) act();
  else if (e.detail === 1) waiting = setTimeout(act, DOUBLE);
}

/** The double-click: the waiting click is dropped, and `edit` runs. */
export function double(e: MouseEvent, edit: () => void): void {
  e.preventDefault();
  clearTimeout(waiting);
  edit();
}
