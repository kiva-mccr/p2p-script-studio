// The Write cell being typed in (CM-2, issue #784): a comment whose words are typed over there is resolved only when
// the cell is left, and until then its card stays in place, faded, showing what it will be resolved with.
import type { Field } from './comments';

export type Cell = { row: string; field: Field; was: string }; // `was`: the cell's text when typing started
type Leave = (cell: Cell, now: string) => void;

class TypingCell {
  cell = $state<Cell | null>(null);
  #leave: Leave | null = null;

  start(row: string, field: Field, text: string) {
    this.cell = { row, field, was: text };
  }

  // Left with `now` in it: the screen that opened the script resolves what lost its words (lib/notes.svelte.ts).
  stop(now: string) {
    const cell = this.cell;
    this.cell = null;
    if (cell) this.#leave?.(cell, now);
  }

  is(row: string | undefined, field: Field | undefined) {
    return !!this.cell && this.cell.row === row && this.cell.field === (field ?? 'dialogue');
  }

  // Set by the script's screen while it is open; returns the call that takes it off again.
  onLeave(leave: Leave) {
    this.#leave = leave;
    return () => {
      if (this.#leave === leave) this.#leave = null;
    };
  }
}

export const typing = new TypingCell();
