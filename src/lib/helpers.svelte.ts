// Helpers (AR-7): the small signs that show someone new what they can do, each switched on or off in Settings ›
// Helpers and on until switched off. What is kept is the list of helpers switched off, so a helper added later starts on.
// A helper that only hides something does it by a class on <html> and one rule in app.css, as Hide help text does.
import { keep, recall } from './remember';

// pencils (AR-7); grip (AR-7c): the grip on a file and the rows lit while one is carried; the two equation helpers
// (EQ-1): MathLive's field for an equation, and ∑ Equation's samples; join (AR-7d): History's signs that the base can
// be carried onto another dot; dots (HP-1): the ⋯ on a thing that has a menu; row-keys (HP-2): the
// keys under the row being typed in; drop-cells (HP-3): every Images & files cell outlined, with "Drop here", while
// files are dragged over the page.
const HELPERS = ['pencils', 'grip', 'dots', 'row-keys', 'row-hold', 'drop-cells', 'visual-equations', 'equation-samples', 'join'] as const;
export type Helper = (typeof HELPERS)[number];

const KEY = 'helpers-off';

class Helpers {
  private off = $state<string[]>(recall(KEY).split(' ').filter(Boolean));

  on(id: Helper): boolean {
    return !this.off.includes(id);
  }

  set(id: Helper, on: boolean): void {
    this.off = this.off.filter((h) => h !== id).concat(on ? [] : [id]);
    keep(KEY, this.off.join(' '));
    applyHelpers();
  }
}

export const helpers = new Helpers();

// Called once when the app starts, and on every change.
export function applyHelpers(): void {
  for (const id of HELPERS) document.documentElement.classList.toggle(`no-${id}`, !helpers.on(id));
}
