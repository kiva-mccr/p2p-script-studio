// Two versions of a script cut down to the rows where they differ (AR-2, lib/rowspan.md). Versions of a long script
// mostly differ in a row or two: comparing only that stretch spares reading 300 rows twice for every version in
// History. Everything outside the stretch is the same text in both, so it is the same rows, in the same order.

export type Span = {
  before: string; // the old text's differing stretch: whole lines, starting at a heading (or empty)
  after: string;
  rows: number; // rows above the stretch, the same in both
};

const HEADING = /^##? (?!#)/; // a row or a section, as lib/script.ts reads them
const ID = /<!--\s*id:\s*([a-z0-9]+)\s*-->/;

// null when the stretch can't be trusted alone: either text has \r, the front matter or the lines above the first
// heading differ, or a row has no id or one another row has too. Callers then read both whole.
export function rowSpan(a: string, b: string): Span | null {
  if (a.includes('\r') || b.includes('\r')) return null;
  const top = bodyStart(a);
  if (top < 0 || top !== bodyStart(b) || a.slice(0, top) !== b.slice(0, top)) return null;
  if (!ownIds(a, top) || !ownIds(b, top)) return null;
  const short = Math.min(a.length, b.length);
  const p = common(short, (i, n) => a.slice(i, i + n) === b.slice(i, i + n));
  if (p === a.length && p === b.length) return { before: '', after: '', rows: 0 };
  const s = common(short - p, (i, n) => a.slice(a.length - i - n, a.length - i) === b.slice(b.length - i - n, b.length - i));
  // Start: the last heading on a whole line before the line the texts first differ on.
  const line = a.lastIndexOf('\n', p - 1) + 1;
  const start = lastHeading(a, top, line);
  if (start < 0) return null;
  // End: the first heading on a whole line inside the common end, or the end of the text.
  const from = a.indexOf('\n', a.length - s) + 1; // a line start whose newline is in the common end, so in b too
  const end = from <= 0 ? a.length : firstHeading(a, from);
  const endB = end - a.length + b.length;
  // Without the newline before the next heading, so the stretch splits into the same lines as the whole text.
  const cut = end < a.length ? 1 : 0;
  return { before: a.slice(start, end - cut), after: b.slice(start, endB - cut), rows: countRows(a, top, start) };
}

// How far two texts agree, up to `most`: `same(i, n)` says whether the n characters at i agree. Compared a block at
// a time (the engine compares a block far faster than a loop of characters), then halved to the character.
function common(most: number, same: (i: number, n: number) => boolean): number {
  let at = 0;
  for (let n = 4096; n >= 1; n >>= 1) while (at + n <= most && same(at, n)) at += n;
  return at;
}

// Where the lines after the front matter start (0 with none); -1 for front matter that never ends, as a parse then
// reads it as lines (kept whole, to be safe).
function bodyStart(text: string): number {
  if (!text.startsWith('---\n')) return 0;
  const end = text.indexOf('\n---\n', 3);
  if (end >= 0) return end + 5;
  return text.endsWith('\n---') ? text.length : -1;
}

function lastHeading(text: string, top: number, before: number): number {
  for (let at = before; at > top; ) {
    const prev = text.lastIndexOf('\n', at - 2) + 1;
    if (prev < top) return -1;
    if (HEADING.test(text.slice(prev, prev + 4))) return prev;
    at = prev;
  }
  return -1;
}

function firstHeading(text: string, from: number): number {
  for (let at = from; at < text.length; ) {
    if (HEADING.test(text.slice(at, at + 4))) return at;
    const next = text.indexOf('\n', at);
    if (next < 0) break;
    at = next + 1;
  }
  return text.length;
}

function countRows(text: string, top: number, end: number): number {
  let n = top === 0 && end > 0 && text.startsWith('## ') && text[3] !== '#' ? 1 : 0;
  for (let at = text.indexOf('\n## ', top - 1); at >= 0 && at + 1 < end; at = text.indexOf('\n## ', at + 1)) if (text[at + 4] !== '#' && at + 1 >= top) n++;
  return n;
}

// Every row has an id of its own. A whole read matches rows by id across the script, so with a missing or doubled id
// rows far from the stretch can read as changed: then the caller reads whole, to give the same answer.
// Kept by text: each version is looked at by its title, its comments and the timeline, as the one before and after.
// The texts are History's own (versions are never changed); forgotten past 5,000, as a long History holds 2,000.
const idsKept = new Map<string, boolean>();
function ownIds(text: string, top: number): boolean {
  let ok = idsKept.get(text);
  if (ok === undefined) {
    if (idsKept.size >= 5000) idsKept.clear();
    idsKept.set(text, (ok = idsOwn(text, top)));
  }
  return ok;
}
function idsOwn(text: string, top: number): boolean {
  const seen = new Set<string>();
  for (let at = text.indexOf('\n## ', top - 1); at >= 0; at = text.indexOf('\n## ', at + 1)) {
    if (text[at + 4] === '#' || at + 1 < top) continue;
    const id = text.slice(at, text.indexOf('\n', at + 1) >>> 0).match(ID)?.[1];
    if (!id || seen.has(id)) return false;
    seen.add(id);
  }
  return !(top === 0 && text.startsWith('## ') && text[3] !== '#');
}
