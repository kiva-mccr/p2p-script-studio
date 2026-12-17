// A suggestion that undoes an earlier one (CM-8, issue #787, the user's pick A): while a suggestion is written, the
// accepted suggestion it would take back, and the cell's earlier wordings of the selected words for "Pick from before".

import { diffWordsWithSpace } from 'diff';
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

/** A change an earlier comment or suggestion brought into the line (#787): `from` the words it took out, `to` the ones
 * it put in, and the words it put in, one by one stretch (`added`). */
export type Undone = { thread: Thread; from: string; to: string; added: string[] };

// What a hand Resolve's line change (CM-3) did, as the page shows it: the stretch from the first change to the last.
function stretch(was: string, now: string): { from: string; to: string; added: string[] } {
  const parts = diffWordsWithSpace(was, now);
  const first = parts.findIndex((p) => p.added || p.removed);
  let last = parts.length - 1;
  while (last >= 0 && !parts[last].added && !parts[last].removed) last--;
  const mid = first < 0 ? [] : parts.slice(first, last + 1);
  return {
    from: mid.filter((p) => !p.added).map((p) => p.value).join('').trim(),
    to: mid.filter((p) => !p.removed).map((p) => p.value).join('').trim(),
    added: mid.filter((p) => p.added && p.value.trim()).map((p) => p.value.trim()),
  };
}

/** The earlier comments and suggestions, anyone's (the user's pick), whose change put in words that `quote` (on this
 * row and field, plain as quotes are) is on: a comment resolved by hand with its line's change (CM-3), one resolved
 * by its words being typed over (RV-24), or an accepted suggestion. Newest first. `look` reads a cell as the page
 * shows it (`plain`; tests pass their own). */
export function mayUndo(list: Thread[], row: string, field: Field, quote: string, look: (text: string) => string): Undone[] {
  const on = (words: string) => !!words && !!quote && (quote.includes(words) || words.includes(quote));
  const found: Undone[] = [];
  for (const t of list) {
    const c = t.comment;
    if (t.deleted || !t.resolved || c.row !== row || (c.field ?? 'dialogue') !== field) continue;
    let hit: Omit<Undone, 'thread'> | null = null;
    if (t.change) hit = stretch(look(t.change.was), look(t.change.now));
    else if (t.gone?.why === 'replaced' && t.gone.now) hit = { from: t.gone.was ?? '', to: t.gone.now, added: [t.gone.now] };
    else if (t.decision === 'accepted' && c.replace) hit = { from: c.quote ?? '', to: c.replace, added: [c.replace] };
    if (hit && hit.added.some(on)) found.push({ thread: t, ...hit });
  }
  return found.sort((a, b) => ((b.thread.done ?? '') < (a.thread.done ?? '') ? -1 : 1));
}
