// The words Past lessons' cards are about, marked in Write's rows (WL-2e): screens/PastLessons.svelte says which
// (`noteMarks`), screens/Write.svelte marks them through QuoteMarks with `wordsIn` as its finder. See notemarks.svelte.md.
import { loose } from './assist';
import type { Flag } from './pastlessons.svelte';
import type { Match } from './prescreen';
import type { Quote } from './quotemarks';

/** A card's name here: a match's lesson and row, or a flag's own id. */
export const cardOf = (m: Match | Flag): string => ('past' in m ? `${m.past.id} ${m.row}` : m.id);

class NoteMarks {
  quotes = $state.raw<Quote[]>([]); // the words to mark; `cardIn` of a quote's id is its card
  rows = $state.raw<ReadonlySet<string>>(new Set()); // rows a note is on as a whole
  on = $state(''); // the card clicked: its words are marked stronger

  /** The open list's cards; none when it is folded or gone. */
  show(found: Match[], flags: Flag[], on: string): void {
    this.quotes = [...found.flatMap((m) => m.on.flatMap((word) => both(cardOf(m), m.row, word))), ...flags.flatMap((f) => (f.words ? both(cardOf(f), f.row, f.words) : []))];
    this.rows = new Set(flags.filter((f) => !f.words).map((f) => f.row));
    this.on = on;
  }
}
export const noteMarks = new NoteMarks();

// Nothing says which column the words were in: they are looked for in both.
const both = (card: string, row: string, quote: string): Quote[] =>
  (['dialogue', 'on_screen'] as const).map((field) => ({ id: `${card}\n${quote}\n${field}`, row, field, quote }));
export const cardIn = (id: string): string => id.slice(0, id.indexOf('\n'));

type Spot = { from: [Node, number]; to: [Node, number] };
const LETTER = /[\p{L}\p{N}]/u;

/** A Range over `words` in a field's drawn text, read as loosely as an answer's words are (`hasWords`, lib/assist.ts):
 *  case, spacing and quote marks aside, past a citation's label, an equation by its TeX. Whole words only ("it" is
 *  never the middle of "with"); null when they aren't there. */
export function wordsIn(el: HTMLElement, words: string): Range | null {
  let text = '';
  const spots: Spot[] = []; // where each letter of `text` is on the page
  const add = (letter: string, from: Spot['from'], to: Spot['to']) => {
    const read = /\s/.test(letter) ? (text.endsWith(' ') ? '' : ' ') : loose(letter);
    for (let i = 0; i < read.length; i++) spots.push({ from, to });
    text += read;
  };
  const visit = (node: Node) => {
    if (node instanceof HTMLElement && node.matches('.cite')) return;
    if (node instanceof HTMLElement && node.dataset.tex !== undefined) {
      const at = [...node.parentNode!.childNodes].indexOf(node);
      for (const letter of node.dataset.tex) add(letter, [node.parentNode!, at], [node.parentNode!, at + 1]);
    } else if (node.nodeType === Node.TEXT_NODE) {
      let at = 0;
      for (const letter of node.textContent!) add(letter, [node, at], [node, (at += letter.length)]);
    } else node.childNodes.forEach(visit);
  };
  visit(el);
  const find = loose(words);
  if (!find) return null;
  for (let at = text.indexOf(find); at >= 0; at = text.indexOf(find, at + 1)) {
    const end = at + find.length;
    if (LETTER.test(find[0]) && LETTER.test(text[at - 1] ?? '')) continue;
    if (LETTER.test(find.at(-1)!) && LETTER.test(text[end] ?? '')) continue;
    const range = document.createRange();
    range.setStart(...spots[at].from);
    range.setEnd(...spots[end - 1].to);
    return range;
  }
  return null;
}
