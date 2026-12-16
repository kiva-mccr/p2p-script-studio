// A comment's quoted words followed through typing (CM-4, issue #785): while a field is typed in, each quote's place in
// the box's text is moved along with every change, so its faint highlight stays on its words.

export type Span = { start: number; end: number };

// Where each quote is in the box's text when typing starts (the first match, as a click on a quote finds it), or null.
export const findQuotes = (text: string, quotes: string[]): (Span | null)[] =>
  quotes.map((q) => {
    const start = q ? text.indexOf(q) : -1;
    return start < 0 ? null : { start, end: start + q.length };
  });

// The quote's place after the text changed from `before` to `after`. The change is the stretch between what the two
// share at the start and at the end. A change wholly before the words moves them; typing at their end joins them (like
// a tracked change); a change over them stretches or shrinks them, and deleting them all leaves an empty place.
export function follow(span: Span, before: string, after: string): Span {
  let p = 0;
  while (p < before.length && p < after.length && before[p] === after[p]) p++;
  let a = before.length;
  let b = after.length;
  while (a > p && b > p && before[a - 1] === after[b - 1]) a--, b--;
  const by = b - a;
  let { start, end } = span;
  if (a <= start) return { start: start + by, end: end + by };
  if (p > end || (p === end && a > end)) return span;
  if (p === end) return { start, end: end + by }; // typed at the end
  end = Math.max(p, end + by);
  start = Math.min(start, p);
  return { start, end: Math.max(start, end) };
}
