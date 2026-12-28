// "Pick from before" (CM-8, issue #787, the user's pick A): a cell's earlier wordings of the selected words, for a
// suggestion being written.

import { fieldText, type Field } from './comments';
import { parseVersion } from './script';
import type { Version } from './history';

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
