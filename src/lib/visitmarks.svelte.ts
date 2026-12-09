
// What changed since you last looked (RV-15, board 45), while the script is open: worked out once on opening
// (`visit`, from lib/visit.ts), then the marks still to see, the row stepped to, and Show the edits. Seen marks and
// Got it last until the script is left; Show the edits is this browser's, shared with Review's (RV-4).
import { keep, recall } from './remember';
import { reveal } from './reveal';
import { rows, type Script } from './script';
import type { Marks, Visit } from './visit';

export class VisitMarks {
  visit = $state<Visit | null>(null);
  seen = $state(new Set<string>());
  on = $state(''); // the changed row stepped to
  #edits = $state(!!recall('review-edits'));

  constructor(private script: () => Script | null) {}

  get edits() {
    return this.#edits;
  }
  set edits(on: boolean) {
    this.#edits = on;
    keep('review-edits', on ? '1' : '');
  }

  // What Write and Review draw, or null when there is nothing (left) to show.
  marks = $derived.by((): Marks | null => {
    const visit = this.visit, script = this.script();
    if (!visit || !script) return null;
    const here = new Set(rows(script).map((row) => row.id));
    const changed = new Map([...visit.changed].filter(([id]) => here.has(id) && !this.seen.has(id)));
    if (!changed.size && !visit.removed.length) return null;
    return { ...visit, changed, on: this.on, edits: this.#edits, onSeen: (id) => (this.seen = new Set([...this.seen, id])) };
  });
  ids = $derived.by(() => {
    const script = this.script(), marks = this.marks;
    return script && marks ? rows(script).map((row) => row.id).filter((id) => marks.changed.has(id)) : [];
  });

  // The next (1) or previous (-1) changed row, brought into view.
  step(by: number) {
    const count = this.ids.length;
    if (!count) return;
    const at = this.ids.indexOf(this.on);
    this.on = this.ids[at < 0 ? (by > 0 ? 0 : count - 1) : (at + by + count) % count];
    const el = document.querySelector(`[data-visit="${this.on}"]`);
    if (el) void reveal(el);
  }

  // Got it: the bar and the marks go.
  done() {
    this.visit = null;
    this.on = '';
  }
}
