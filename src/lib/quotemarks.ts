import { rangeOf } from './format';
import type { Thread } from './comments';
import { onWords } from './quotehit';

// The open comments' quotes marked yellow in Write (RV-13) and Review, and Review's drafts (RV-32), kept per field so
// typing redoes only what changed (PF-5).
// Each field's marks are kept with the drawn text they were found in (its `.shown` element, first node and text);
// a build reuses them while all three still match, and finds the quotes again only in the fields that changed.
// Marks are StaticRanges: unlike Ranges, the page doesn't keep them up to date on every change, so old ones cost
// nothing once they are replaced.
type Field = { shown: HTMLElement; first: Node | null; text: string; marks: Map<string, StaticRange> };
// Words to mark: whose they are (a comment's or a draft's id), and where.
export type Quote = { id: string; row: string; field: 'dialogue' | 'on_screen' | 'files'; quote: string };
// The comments' quoted words.
export const quotesOf = (threads: Thread[]): Quote[] =>
  threads.map(({ comment: c }) => ({ id: c.id, row: c.row ?? '', field: c.field ?? 'dialogue', quote: c.quote ?? '' }));
// How a screen is marked: where a field's drawn text is, and which of the highlights (`names`) each quote goes in.
type Look = {
  cell: (table: HTMLElement, row: string, field: Quote['field']) => HTMLElement | null;
  name: (id: string) => string;
  names: string[];
  // Where marks in different highlights share words, the higher is drawn there (ME-2: the newest comment, the one
  // being read above all); without it, the later in the list.
  rank?: (id: string) => number;
  // Where a quote's words are in the drawn text (`rangeOf`, the exact words, without it).
  find?: (shown: HTMLElement, quote: string) => Range | null;
  priority?: number; // against another QuoteMarks' highlights on the same words: the higher is on top (0 without it)
};

export class QuoteMarks {
  #fields = new Map<string, Field>(); // "row field" → its marks
  #cells = new Map<HTMLElement, Field>(); // the same, by the drawn text
  #timer: ReturnType<typeof setTimeout> | undefined;
  #stopped = false;
  #painted = new Set<string>(); // the highlights set last time, the people's colours among them (ME-2)
  #table: () => HTMLElement | undefined;
  #list: () => Quote[];
  #look: Look;
  readonly wait: number;

  // table: the screen's rows; list: the words to mark; look: where and in which highlight; wait: the pause in ms.
  constructor(table: () => HTMLElement | undefined, list: () => Quote[], look: Look, wait = 400) {
    [this.#table, this.#list, this.#look, this.wait] = [table, list, look, wait];
  }

  // Look again now (the comments, the columns drawn or the rows' order changed).
  now() {
    clearTimeout(this.#timer);
    if (!this.#stopped) this.#build();
  }

  // Look again once typing has paused (a field's text changed), or a moment after rows were drawn (`wait` ms).
  soon(wait = this.wait) {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#build(), wait);
  }

  // Each mark into its highlight again (the one being read changed), with the marks already found. Where two
  // comments in different highlights share words (ME-2: two people's colours), the higher `rank` is drawn there: the
  // browser would pick by when each highlight was first set, so the lower one is cut away from it.
  paint() {
    if (this.#stopped) return;
    const rank = this.#look.rank ?? ((listed) => (id: string) => listed.get(id) ?? -1)(new Map(this.#list().map((q, i) => [q.id, i])));
    const marks = new Map<string, StaticRange[]>(this.#look.names.map((name) => [name, []]));
    for (const field of this.#fields.values()) {
      const ids = [...field.marks.keys()].sort((a, b) => rank(a) - rank(b));
      ids.forEach((id, i) => {
        const name = this.#look.name(id);
        let pieces = [field.marks.get(id)!];
        for (const later of ids.slice(i + 1)) if (this.#look.name(later) !== name) pieces = pieces.flatMap((piece) => cut(piece, field.marks.get(later)!));
        marks.set(name, [...(marks.get(name) ?? []), ...pieces]);
      });
    }
    for (const name of this.#painted) if (!marks.has(name)) CSS.highlights.delete(name);
    for (const [name, ranges] of marks) CSS.highlights.set(name, Object.assign(new Highlight(...ranges), { priority: this.#look.priority ?? 0 }));
    this.#painted = new Set(marks.keys());
  }

  // The quotes whose marked words are under a point (a mouse event's clientX, clientY) in a field's drawn text.
  under(cell: HTMLElement, x: number, y: number): string[] {
    const ids: string[] = [];
    for (const [id, mark] of this.#cells.get(cell)?.marks ?? []) {
      if (!mark.startContainer.isConnected) continue;
      const range = document.createRange(); // a StaticRange has no place on the page: a Range for the moment
      range.setStart(mark.startContainer, mark.startOffset);
      range.setEnd(mark.endContainer, mark.endOffset);
      if (onWords(range, x, y)) ids.push(id);
    }
    return ids;
  }

  // Leaving the screen: nothing more is marked, and a look waiting for a pause is dropped (Write and Review use the
  // same names).
  stop() {
    this.#stopped = true;
    clearTimeout(this.#timer);
    this.#fields.clear();
    this.#cells.clear();
    new Set([...this.#look.names, ...this.#painted]).forEach((name) => CSS.highlights.delete(name));
    this.#painted.clear();
  }

  #build() {
    const table = this.#table();
    if (!table || this.#stopped) return;
    const groups = new Map<string, Quote[]>();
    for (const q of this.#list()) {
      if (!q.quote || !q.row) continue;
      const key = `${q.row} ${q.field}`;
      groups.set(key, [...(groups.get(key) ?? []), q]);
    }
    const fields = new Map<string, Field>();
    const cells = new Map<HTMLElement, Field>();
    for (const [key, quotes] of groups) {
      const shown = this.#look.cell(table, quotes[0].row, quotes[0].field);
      if (!shown) continue; // folded away, far from the screen (lib/rowwindow.md), or the row is gone
      const was = this.#fields.get(key);
      const text = shown.textContent ?? '';
      const same = was && was.shown === shown && was.first === shown.firstChild && was.text === text;
      // Unchanged text keeps its marks (a comment closed since drops its own); only new comments are looked for.
      const ids = new Set(quotes.map((q) => q.id));
      const marks = new Map(same ? [...was.marks].filter(([id]) => ids.has(id)) : []);
      for (const q of quotes) {
        if (marks.has(q.id)) continue;
        const range = (this.#look.find ?? rangeOf)(shown, q.quote);
        if (range) marks.set(q.id, new StaticRange(range));
      }
      const field = { shown, first: shown.firstChild, text, marks };
      fields.set(key, field);
      cells.set(shown, field);
    }
    this.#fields = fields;
    this.#cells = cells;
    this.paint();
  }
}

// Where one point in the page is against another: below 0 before it, 0 the same, above 0 after it.
function where(node: Node, offset: number, other: Node, otherOffset: number): number {
  const at = document.createRange();
  at.setStart(node, offset);
  return -at.comparePoint(other, otherOffset);
}

// A mark with the words of another taken out of it: itself if they don't meet, else what is left before and after.
function cut(mark: StaticRange, out: StaticRange): StaticRange[] {
  if (!mark.startContainer.isConnected || !out.startContainer.isConnected) return [mark];
  if (where(mark.endContainer, mark.endOffset, out.startContainer, out.startOffset) <= 0) return [mark];
  if (where(mark.startContainer, mark.startOffset, out.endContainer, out.endOffset) >= 0) return [mark];
  const left = where(mark.startContainer, mark.startOffset, out.startContainer, out.startOffset) < 0
    ? [new StaticRange({ startContainer: mark.startContainer, startOffset: mark.startOffset, endContainer: out.startContainer, endOffset: out.startOffset })] : [];
  const right = where(out.endContainer, out.endOffset, mark.endContainer, mark.endOffset) < 0
    ? [new StaticRange({ startContainer: out.endContainer, startOffset: out.endOffset, endContainer: mark.endContainer, endOffset: mark.endOffset })] : [];
  return [...left, ...right];
}
