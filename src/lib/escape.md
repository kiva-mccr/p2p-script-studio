# `src/lib/escape.ts`

`escapeHtml`: text made safe to put in HTML or XML (SE-3), one of each (CR-8 part 4; five copies before).

- **Used by:** `lib/format.ts` (`toHtml`), `lib/cite.ts`, `lib/share.ts` (the Teams message), `lib/fdx.ts` (Final
  Draft), `lib/editxml.ts` (Resolve and Premiere). **Tests:** `tests/unit/time.test.ts` (and the attacks in
  `tests/unit/untrusted.test.ts`).

## Rules and pitfalls

- The browser has an old global called `escape()` that URL-encodes instead. Removing a file's own `escape` once left a
  `.map(escape)` calling it, so the Teams message showed "5%20rows" and stopped escaping (caught by a test while
  building). `time.test.ts` now fails any file that calls a bare `escape` it doesn't declare, or escapes by hand.
