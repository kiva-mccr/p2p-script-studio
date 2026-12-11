// What carrying does to the script (AR-7c, screens/Lift.md): a row's place among the blocks while it is carried, and
// a row's Files lines when a file is put down on another row or outside the rows. Write calls these; nothing here
// knows the screen.
import { setFileOption, withLine } from './fileline';
import { moved } from './lift.svelte';

/** One list whose things are carried to new places: `list` reads it now, `put` writes it, `key` names a thing. */
export class Carry<T> {
  // The thing being carried and the place it started from. Only that is kept, never a copy of the list: the list
  // can be replaced under a carry (someone else's change folded in), and an old copy put back would undo it.
  private start: { id: string; from: number } | null = null;

  constructor(private list: () => readonly T[], private put: (next: T[]) => void, private key: (thing: T) => string) {}

  private at(id: string): number {
    return this.list().findIndex((thing) => this.key(thing) === id);
  }

  /** A new carry: whatever an unfinished one left is forgotten. */
  begin(): void {
    this.start = null;
  }

  /** The carried thing is over another: it takes that place at once, so the others make room. */
  over(source: string, target: string): void {
    const from = this.at(source);
    const next = moved(this.list(), from, this.at(target));
    if (!next) return;
    if (this.start?.id !== source) this.start = { id: source, from };
    this.put(next);
  }

  /** Put down (`dropped`) or called off, which takes it back to where it started. True when the list was changed
   *  during the carry, even if it ends where it began: a save may have run meanwhile, so the script is told. */
  end(dropped: boolean): boolean {
    const start = this.start;
    this.start = null;
    if (!start) return false;
    if (!dropped) {
      const back = moved(this.list(), this.at(start.id), Math.min(start.from, this.list().length - 1));
      if (back) this.put(back);
    }
    return true;
  }
}

/** A row's Files lines with the carried one taken off: the line at `i`, or the first like it if the lines changed
 *  meanwhile. Only that one, never its twins. Null when it is no longer there. */
export function takenOff(files: readonly string[], i: number, line: string): string[] | null {
  const at = files[i] === line ? i : files.indexOf(line);
  return at < 0 ? null : files.filter((_, k) => k !== at);
}

/** Another row's Files lines with the carried file used there too, as a file of its own (never only for the
 *  timeline). Null when the row already has it. */
export function usedToo(files: string[], line: string): string[] | null {
  const next = withLine(files, setFileOption(line, 'timeline', null));
  return next === files ? null : next;
}
