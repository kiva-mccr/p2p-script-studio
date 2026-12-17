import { diffWordsWithSpace } from 'diff';
import { toHtml } from './format';

// A cell's change in History as one line with only the changed words marked (UI-6, board C of the version detail
// mock-up): removed words struck in red, added words in green. Null when the line reads better as before and after.

// Stand-ins for the marks while the text goes through `toHtml`, from Unicode's private area so no script holds them.
const CUT = ['', ''];
const PUT = ['', ''];
const STANDINS = /[-]/;

// A changed stretch holding one of these could split a formatting mark, a link or a citation; an equation anywhere
// would be drawn from its code with the stand-ins in it. Either way the line shows before and after.
const MARKUP = /[*~<>[\]@\n]/;

// The share of the words that may change before the marks turn into noise.
const MOST = 0.5;

const count = (text: string) => text.replace(/\s/g, '').length;

// An unchanged stretch cut to `n` words beside each change (CM-3), "…" for the rest. `first`, `last`: it opens or ends the line.
function cut(text: string, first: boolean, last: boolean, n: number): string {
  const lead = /^\s*/.exec(text)![0];
  const words = text.slice(lead.length).split(/(?<=\s)(?=\S)/); // each word with the space after it
  if (first && words.length > n) return '… ' + words.slice(-n).join('');
  if (last && words.length > n) return lead + words.slice(0, n).join('').trimEnd() + ' …';
  if (!first && !last && words.length > 2 * n + 1) return lead + words.slice(0, n).join('') + '… ' + words.slice(-n).join('');
  return text;
}

/** `around`: when above 0, the unchanged words are cut to that many beside each change (a resolved comment's card). */
export function wordChanges(was: string, now: string, around = 0): string | null {
  if (!was || !now || was.includes('$') || now.includes('$') || STANDINS.test(was + now)) return null;
  const parts = diffWordsWithSpace(was, now);
  const changed = parts.filter((p) => p.added || p.removed);
  if (!changed.length || changed.some((p) => MARKUP.test(p.value))) return null;
  if (changed.reduce((n, p) => n + count(p.value), 0) > MOST * (count(was) + count(now))) return null;
  const last = parts.length - 1;
  const same = (value: string, i: number) => (around > 0 ? cut(value, i === 0, i === last, around) : value);
  const marked = parts.map((p, i) => (p.removed ? CUT[0] + p.value + CUT[1] : p.added ? PUT[0] + p.value + PUT[1] : same(p.value, i))).join('');
  return toHtml(marked)
    .replaceAll(CUT[0], '<del>')
    .replaceAll(CUT[1], '</del>')
    .replaceAll(PUT[0], '<ins>')
    .replaceAll(PUT[1], '</ins>');
}
