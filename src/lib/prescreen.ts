// The pre-screen (WL-2a, Kiva's picks 2026-12-25): each row's words are compared with what past reviews taught, the
// lessons saved in the wiki (lib/lessons.ts) and the suggestions accepted before, and a row that shares enough
// words with one points at it. Words only, no AI: MiniSearch finds them, fetched when first needed.

import { hasWhole } from './assist';
import type { Thread } from './comments';
import { frontOf, frontValue, type Row } from './script';
import { plain, shown } from './shown';

export type Past = {
  id: string; // the comment it came from: a lesson and its accepted suggestion are one
  title: string; // the lesson in one line, or what the suggestion changed
  watch: string; // the words looked for
  whole: boolean; // `watch` is a whole row (a lesson on a row), not words someone picked
  script: string; // the script it came from, by its title
  n: string; // its row there ('' when not known)
  path: string; // the lesson's page ("Lessons/one-idea-per-row"), '' for a suggestion
  fixed: string; // a suggestion's new words: a row that has them was already put right ('' for a comment)
  row: string; // the row it was made on, when that is in the script being looked at: never matched to itself
};
export type Match = { past: Past; row: string; on: string[] }; // `on`: the row's words it matched on

/** How a hidden match is named: the lesson's comment and the row. */
export const hideKey = (past: string, row: string) => `${past} ${row}`;

// Words too common to mean a match.
const STOP = new Set(
  'a an and are as at be but by for from had has have he her his i if in into is it its of on or our she so than that the their them then there these they this to too was we were what when which who will with you your not no do does did can could would should just very also more most some any all each how why don doesn didn isn aren wasn weren won wouldn couldn shouldn ll ve re'.split(' '),
);
// What can mean a match: not a common word, and not a lone letter (the "t" of "don't").
const tells = (word: string) => word.length > 1 && !STOP.has(word);
const words = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** The words of `text` that can mean a match, once each. */
export const telling = (text: string) => [...new Set(words(text).filter(tells))];

/** A lesson's page as something to look for; null for a page that isn't a lesson or has no words to go by. `head`
 *  may be only the page's start (lib/lessons.ts reads 4 KB): the row and the comment's first line come first. */
export function pastOf(head: string, path: string): Past | null {
  const front = frontOf(head);
  const id = front === null ? '' : frontValue(front, 'comment');
  const title = front === null ? '' : frontValue(front, 'lesson');
  if (!front || !id || !title) return null;
  const quoted = /^\*\*.*\*\* (?:suggested replacing “(.*)” with “(.*)” \(|commented on “(.*)” \()/m.exec(head);
  // Cut off before the comment (a very long row): nothing says which words it was about, so it is left out.
  if (!quoted && !/\n## The comment\n\n.+\n/.test(head)) return null;
  // The page keeps the row's formatting (lib/shown.md); rows are matched as plain words, so it is read plain too.
  const row = [...head.matchAll(/^- \*\*(?:Dialogue|On screen):\*\* (.*)$/gm)].map((m) => plain(m[1])).join(' ');
  const watch = quoted ? (quoted[1] ?? quoted[3]) : row;
  const n = frontValue(front, 'row');
  return telling(watch).length ? { id, title, watch, whole: !quoted, script: frontValue(front, 'script'), n: /^\d+$/.test(n) ? n : '', path, fixed: quoted?.[2] ?? '', row: '' } : null;
}

/** An accepted suggestion as something to look for: the words it replaced. Null for any other thread. */
export function pastFrom(t: Thread, script: string, n = 0): Past | null {
  const c = t.comment;
  if (c.kind !== 'suggestion' || t.decision !== 'accepted' || !c.quote || !telling(c.quote).length) return null;
  const title = c.replace?.trim() ? `Say “${c.replace.trim()}”, not “${c.quote}”` : `Take out “${c.quote}”`;
  return { id: c.id, title, watch: c.quote, whole: false, script, n: n ? String(n) : '', path: '', fixed: c.replace?.trim() ?? '', row: c.row ?? '' };
}

/** `lessons` and `accepted` as one list, each comment once: a suggestion saved as a lesson is the lesson (which
 *  keeps the suggestion's row: its own number is from the day it was saved), and a comment saved twice is its first page. */
export function pasts(lessons: Past[], accepted: Past[]): Past[] {
  const by = new Map<string, Past>();
  for (const p of lessons) if (!by.has(p.id)) by.set(p.id, p);
  for (const p of accepted) by.set(p.id, by.has(p.id) ? { ...by.get(p.id)!, row: p.row || by.get(p.id)!.row } : p);
  return [...by.values()];
}

const PER_ROW = 3; // the best few for a row: more is noise

/** The rows that match something past, in the rows' order. Words someone picked (a quote, a suggestion's words)
 *  match a row that has every telling one of them; a lesson on a whole row matches a row sharing at least three of
 *  its telling words and four in ten of them. Never the row it was made on, nor a row that already has a
 *  suggestion's new words. `hidden`: `hideKey`s set aside with "Doesn't apply". */
export async function matches(rows: Row[], past: Past[], hidden: ReadonlySet<string> = new Set()): Promise<Match[]> {
  if (!rows.length || !past.length) return [];
  const { default: MiniSearch } = await import('minisearch');
  const index = new MiniSearch<{ id: string; said: string; seen: string }>({
    fields: ['said', 'seen'],
    tokenize: words,
    processTerm: (term) => (tells(term) ? term : null),
  });
  const docs = rows.map((row) => ({ id: row.id, said: shown(row).said, seen: shown(row).seen }));
  index.addAll(docs);
  const byId = new Map(rows.map((row) => [row.id, row]));
  const found = new Map<string, { m: Match; score: number }[]>();
  for (const p of past) {
    const terms = telling(p.watch);
    if (terms.length < (p.whole ? 2 : 1)) continue;
    const need = p.whole ? Math.min(terms.length, Math.max(3, Math.ceil(terms.length * 0.4))) : terms.length;
    // A longer word also matches where it goes on ("simple" in "simpler").
    for (const hit of index.search(p.watch, { combineWith: p.whole ? 'OR' : 'AND', prefix: (term) => term.length > 3 })) {
      if (hit.queryTerms.length < need || hit.id === p.row || hidden.has(hideKey(p.id, hit.id))) continue;
      if (p.fixed && hasWhole(byId.get(hit.id)!, p.fixed)) continue;
      const list = found.get(hit.id) ?? found.set(hit.id, []).get(hit.id)!;
      list.push({ m: { past: p, row: hit.id, on: hit.terms }, score: hit.score });
    }
  }
  return rows.flatMap((row) => (found.get(row.id) ?? []).sort((a, b) => b.score - a.score).slice(0, PER_ROW).map((x) => x.m));
}
