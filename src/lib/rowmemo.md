# `src/lib/rowmemo.ts`

`perRow(make, from)`: a row's own small results (CR-3). What `make` made from a row is kept with that row (a WeakMap,
so it goes when the row does) and handed back while everything `from` lists is the same. A key press then makes one
row's results again and every whole-script figure is added up from kept ones.

- **Used by:** `lib/voice.svelte.ts` (`rowLength`: a row's seconds and when each word is said), `lib/timeline.ts`
  (`layout`: a row's choices, pictures and shots). **Tests:** `tests/unit/rowmemo.test.ts`, `tests/unit/layoutmemo.test.ts`.

`rowsMade()` counts results made by every `perRow` since the page opened; the speed guard (`tests/e2e/speedguard.spec.ts`,
CR-9) reads it through `sensors.rowsMade()` and holds a key press to about one row's worth.

## Rules and pitfalls

- `from` must list everything `make` reads, or a stale result is shown. A list (Files) goes in joined, since the app
  changes it in place as well as replacing it. When in doubt add it: a miss only costs the work.
- One result is kept per row: two callers that ask with different extras (another speed, other takes) take turns
  making it again. Still right, only slower; give each its own `perRow` if both run on every key.
- What comes back is shared between calls: never change it. `layout` copies a row's shots before it lengthens one.
- Rows are the page's own objects (Svelte proxies) and stay the same object while a row lives (`settle` keeps them),
  which is what makes this work; a copy of the script (`$state.snapshot`) has new rows and makes everything again.
- Reading the row inside `from` is what a `$derived` depends on, so nothing is missed by keeping results.
