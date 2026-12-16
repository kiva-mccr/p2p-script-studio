// A suggestion that undoes an earlier one (CM-8, issue #787, the user's pick A): while a suggestion is written, the
// accepted suggestion it would take back, and the cell's earlier wordings of the selected words for "Pick from before".

import { fieldText, type Field, type Thread } from './comments';
import { parseVersion } from './script';
import type { Version } from './history';

// `text` with its first `from` changed to `to`, as accepting a suggestion does (Editor's apply); null if it isn't there.
function swap(text: string, from: string, to: string): string | null {
  const at = text.indexOf(from);
  return !from || at < 0 ? null : text.slice(0, at) + to + text.slice(at + from.length);
}

/** `cell` as it reads (plain), as quotes are. The accepted suggestion on this cell that `replace` (for `quote`) takes back: with it the cell reads exactly as it
 * did before that one was accepted. The newest such, or none. */
export function undoes(list: Thread[], cell: string, row: string, field: Field, quote: string, replace: string): Thread | undefined {
  const after = replace === quote ? null : swap(cell, quote, replace);
  if (after === null) return;
  return list
    .filter((t) => t.decision === 'accepted' && !t.deleted && t.comment.row === row && (t.comment.field ?? 'dialogue') === field)
    .sort((a, b) => ((b.done ?? '') < (a.done ?? '') ? -1 : 1))
    .find((t) => swap(cell, t.comment.replace ?? '', t.comment.quote ?? '') === after);
}

export type Wording = { text: string; who: string; when: string; now: boolean };

/** `cell` as it reads (plain). The selected words as each version (oldest first) wrote them, where the rest of the cell read as it does now;
 * each wording once, with who first wrote it and when. The words as they are now come last, marked `now`. */
export function wordings(versions: Version[], row: string, field: Field, cell: string, quote: string, look: (text: string) => string): Wording[] {
  const at = cell.indexOf(quote);
  if (!quote || at < 0) return [];
  const head = cell.slice(0, at), tail = cell.slice(at + quote.length);
  const found = new Map<string, Wording>();
  let last = '';
  for (const v of versions) {
    if (v.text === last) continue; // a send or a note saves the same text again: read once
    last = v.text;
    let old: string;
    try {
      const r = parseVersion(v.text).blocks.find((b) => b.type === 'row' && b.id === row);
      if (!r || r.type !== 'row') continue;
      old = look(fieldText(r, field)); // as the cell reads (`plain`), as quotes are
    } catch {
      continue; // a version that can't be read has no wording to offer
    }
    if (old.length < head.length + tail.length || !old.startsWith(head) || !old.endsWith(tail)) continue;
    const words = old.slice(head.length, old.length - tail.length);
    if (words.trim() && words !== quote && !found.has(words)) found.set(words, { text: words, who: v.who, when: v.when, now: false });
  }
  return [...found.values(), { text: quote, who: '', when: '', now: true }];
}
