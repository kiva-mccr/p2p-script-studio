# `src/lib/inturn.ts`

`inTurn()` makes a queue: each piece of work starts once the ones asked before it have finished (or failed), in order.

- **Used by:** `lib/localsettings.ts` (settings.json), `lib/sources.svelte.ts` (citations.json).
  **Tests:** `tests/unit/inturn.test.ts`, `tests/unit/localsettings.test.ts`, `tests/e2e/citations.spec.ts`.

## Rules and pitfalls

- A file written whole more than once in quick succession needs it: two writes at once each create their own
  writable, and whichever closes last wins, which can be the older one (seen 2026-12-09 for settings.json and
  citations.json, as flaky tests).
- A failed piece doesn't stop the queue; its caller still gets the failure.
- Files in `.studio/` don't need it: each is a new file, written once.
