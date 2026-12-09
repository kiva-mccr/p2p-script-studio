// Only the rows near the screen are in the page (CR-10, the user's pick after the slowed-laptop run). In a script of
// more than `window-from` rows (80), a row more than 1,500 px from the window is drawn as an empty box of the height
// it last had (180 px until it has been drawn once), with its `data-row` and `data-block`, so places, jumps and
// `reveal` still find it. A row holding the cursor or an open window stays drawn. Code that needs a far row's fields
// (Find, a jump that puts the cursor in it, Ctrl+Z far away) calls `draw` first. The window itself is
// lib/nearwindow.svelte.ts, shared with the comment cards (AR-1b).
import { knob } from './knobs';
import { NearWindow } from './nearwindow.svelte';

const rows = new NearWindow({ attr: 'row', near: 1500, guess: 180, first: 40 });

// The script's blocks ('' for a section), from the screen showing them (Write or Review), on opening and whenever
// they change. A new script starts with only its first rows.
export const rowsAre = (ids: string[], fresh: boolean): void => rows.are(ids, knob('window-from', 80), fresh);

// Draws a row (by id) or a block (by index) now, if it is a box.
export const { isFar, heightOf, draw, near } = rows;
