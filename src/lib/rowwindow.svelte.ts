// Only the rows near the screen are in the page (CR-10, the user's pick after the slowed-laptop run). In a script of
// more than `window-from` rows (80), a row more than 1,500 px from the window is drawn as an empty box of the height
// it last had (180 px until it has been drawn once), with its `data-row` and `data-block`, so places, jumps and
// `reveal` still find it. A row holding the cursor or an open window stays drawn. Code that needs a far row's fields
// (Find, a jump that puts the cursor in it, Ctrl+Z far away) calls `draw` first. The window itself is
// lib/nearwindow.svelte.ts, shared with the comment cards (AR-1b).
import { knob } from './knobs';
import { NearWindow } from './nearwindow.svelte';

// Write and Review each have their own (TS-1): Write stays alive, put aside, while another tab is shown, so its rows'
// heights and boxes must outlive Review's. A long script opens with the 12 rows that fill a screen (AR-10d).
function rowWindow() {
  const rows = new NearWindow({ attr: 'row', near: 1500, guess: 180, first: 12 });
  return {
    // The script's blocks ('' for a section), on opening and whenever they change. A new script starts with only
    // its first rows.
    rowsAre: (ids: string[], fresh: boolean): void => rows.are(ids, knob('window-from', 80), fresh),
    isFar: rows.isFar,
    drawing: rows.drawing,
    heightOf: rows.heightOf,
    near: rows.near,
    draw: rows.draw,
    pause: rows.pause,
  };
}

export const writeRows = rowWindow();
export const reviewRows = rowWindow();

/** Rows near the view, in either screen, still waiting to be drawn (`reveal` watches until there are none). */
export const drawing = (): boolean => writeRows.drawing() || reviewRows.drawing();

/** Draws a row (by id) or a block (by index) now, if it is a box, in whichever screen holds it. */
export const draw = async (at: string | number): Promise<void> => void (await Promise.all([writeRows.draw(at), reviewRows.draw(at)]));
