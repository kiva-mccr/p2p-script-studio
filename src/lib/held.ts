// A window is open (PW-1): the page behind it is held still by app.css (`html:has(…)`, the same selector), so a
// wheel, a touch or a scroll key while one is open never moves the script, and nothing should act as though it did.
export const WINDOWS = 'dialog[open], [role="dialog"][aria-modal="true"]';

export const pageHeld = (): boolean => document.querySelector(WINDOWS) !== null;
