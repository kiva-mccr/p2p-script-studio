// Quoting the script in a reply (CM-7, issue #786, the user's pick A): words copied from a row and pasted into a reply
// or comment become a quote of them, with a link to their row and column. In the note's text it is Markdown:
//   > the words
//   > — [Row 3 · Dialogue](#row/k3f9a)
// and NoteText draws it as a quote whose last line takes Write to the row.
// RL-1 (Kiva's picks 2026-12-18): words from one line go in as the words themselves, a link in the sentence:
//   Can we slow down [some of the water rises](#row/k3f9a)?
// NoteText draws them as words that show their row on hover and take Write there on a click (screens/RowLink).

import { fieldText, type Field } from './comments';
import type { Row } from './script';

const NAMES: Record<Field, string> = { dialogue: 'Dialogue', on_screen: 'On screen', files: 'Images & files' };
const FIELDS: Field[] = ['dialogue', 'on_screen', 'files'];
const SHORTEST = 3; // shorter pastes ("a", "is") are found everywhere: left as typed

/** The quote for pasted words found in a row (the first, in the rows' order), or null when they aren't the script's.
 *  `flat` gives what a cell reads as (lib/format.ts `plain`, which needs the page; tests pass their own). */
export function quoteFor(pasted: string, rows: Row[], flat: (text: string) => string): string | null {
  const words = pasted.replace(/\r\n?/g, '\n').trim();
  const at = foundIn(words, rows, flat);
  if (!at) return null;
  const lines = words.split('\n').map((l) => `> ${l}`);
  return `${lines.join('\n')}\n> — [Row ${at.n} · ${NAMES[at.field]}](#row/${at.row.id})\n`;
}

// The first row (in the rows' order) and cell whose words hold `words`.
function foundIn(words: string, rows: Row[], flat: (text: string) => string) {
  if (words.length < SHORTEST) return null;
  for (const [i, row] of rows.entries()) {
    for (const field of FIELDS) if (flat(fieldText(row, field)).includes(words)) return { row, field, n: i + 1 };
  }
  return null;
}

/** What pasted words become in a comment or reply (RL-1): words from one line, a link to their row in the sentence;
 *  words over several lines, CM-7's quote; null when they aren't the script's. */
export function linkFor(pasted: string, rows: Row[], flat: (text: string) => string): string | null {
  const words = pasted.replace(/\r\n?/g, '\n').trim();
  if (words.includes('\n')) return quoteFor(pasted, rows, flat);
  const at = foundIn(words, rows, flat);
  return at ? `[${words.replace(/[\\[\]]/g, '\\$&')}](#row/${at.row.id})` : null;
}

export type RowLinkPart = { words: string; row: string };
const ROW_LINK = /\[((?:\\.|[^\]\\\n])+)\]\(#row\/([\w-]+)\)/g;

/** A line cut into its own words and its links to rows (RL-1), in order; a line with none is one piece. */
export function rowLinkParts(line: string): (string | RowLinkPart)[] {
  const out: (string | RowLinkPart)[] = [];
  let from = 0;
  for (const m of line.matchAll(ROW_LINK)) {
    if (m.index > from) out.push(line.slice(from, m.index));
    out.push({ words: m[1].replace(/\\(.)/g, '$1'), row: m[2] });
    from = m.index + m[0].length;
  }
  if (from < line.length || !out.length) out.push(line.slice(from));
  return out;
}

/** A quote's last line, with the row it links to; null for any other line. */
export function quoteFrom(line: string): { label: string; row: string } | null {
  const m = /^> — \[([^\]\n]+)\]\(#row\/([\w-]+)\)\s*$/.exec(line);
  return m ? { label: m[1], row: m[2] } : null;
}

/** What a link's hover card shows (RL-1): the row's number and its three columns as they read; null for a row no
 *  longer in the script. */
export type RowPeek = { n: number; cells: { name: string; words: string }[] };
export function peekAt(rows: Row[], id: string, flat: (text: string) => string): RowPeek | null {
  const i = rows.findIndex((r) => r.id === id);
  if (i < 0) return null;
  return { n: i + 1, cells: FIELDS.map((f) => ({ name: NAMES[f], words: flat(fieldText(rows[i], f)) })) };
}

/** The text with its row links (RL-1) as their plain words, for a place that shows a comment in one line. */
export const linkWords = (text: string) => rowLinkParts(text).map((p) => (typeof p === 'string' ? p : p.words)).join('');

/** The text with a quote's `> ` marks taken off and its last line as `— Row 3 · Dialogue` (KP-100), for a place that
 *  shows a comment in one line (History's comment under a change). */
export const flatQuotes = (text: string) =>
  text.split('\n').map((l) => { const from = quoteFrom(l); return from ? `— ${from.label}` : l.replace(/^> /, ''); }).join('\n');
