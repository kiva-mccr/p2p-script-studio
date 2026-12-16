// Quoting the script in a reply (CM-7, issue #786, the user's pick A): words copied from a row and pasted into a reply
// or comment become a quote of them, with a link to their row and column. In the note's text it is Markdown:
//   > the words
//   > — [Row 3 · Dialogue](#row/k3f9a)
// and NoteText draws it as a quote whose last line takes Write to the row.

import { fieldText, type Field } from './comments';
import type { Row } from './script';

const NAMES: Record<Field, string> = { dialogue: 'Dialogue', on_screen: 'On screen', files: 'Images & files' };
const FIELDS: Field[] = ['dialogue', 'on_screen', 'files'];
const SHORTEST = 3; // shorter pastes ("a", "is") are found everywhere: left as typed

/** The quote for pasted words found in a row (the first, in the rows' order), or null when they aren't the script's.
 *  `flat` gives what a cell reads as (lib/format.ts `plain`, which needs the page; tests pass their own). */
export function quoteFor(pasted: string, rows: Row[], flat: (text: string) => string): string | null {
  const words = pasted.replace(/\r\n?/g, '\n').trim();
  if (words.length < SHORTEST) return null;
  for (const [i, row] of rows.entries()) {
    for (const field of FIELDS) {
      if (!flat(fieldText(row, field)).includes(words)) continue;
      const lines = words.split('\n').map((l) => `> ${l}`);
      return `${lines.join('\n')}\n> — [Row ${i + 1} · ${NAMES[field]}](#row/${row.id})\n`;
    }
  }
  return null;
}

/** A quote's last line, with the row it links to; null for any other line. */
export function quoteFrom(line: string): { label: string; row: string } | null {
  const m = /^> — \[([^\]\n]+)\]\(#row\/([\w-]+)\)\s*$/.exec(line);
  return m ? { label: m[1], row: m[2] } : null;
}
