# `src/lib/skims.ts`

A video's skim stills in Reuse a file (AS-14b, Kiva's go 2026-12-12): `skimOf` makes them once (through `stillsAt`,
lib/frames.md) and keeps them while the app is open; `nearest` gives the still nearest a moment among those come.

- **Used by:** `screens/SharedFiles.svelte`. **Tests:** `tests/unit/skims.test.ts`, `tests/e2e/shared.spec.ts` (the skim tests).

## Rules and pitfalls
- The moment under the pointer is asked for first, alone, and the other nine in one ask after it: before, all ten
  came together 1.5 to 2 s after the pointer arrived (AS-14's run), on every opening.
- Keyed by the file's place, size and date, so a changed file is skimmed afresh.
- The last 24 videos are kept (at most 480 px wide: about 5 MB a video); the oldest is dropped and its stills closed.
  A still that comes for a video dropped meanwhile is closed at once. So a caller asks `skimOf` each time and never
  keeps a skim itself (KP-28: Reuse a file drew closed stills). Tests set `skims-keep` to keep fewer.
- A skim whose first still comes back null (no worker) is marked `failed` and dropped, so the next ask tries again;
  before, it was kept empty for the rest of the sitting.
- The stills belong here, not to the window: SharedFiles never closes them; it only stops hearing `changed` when it closes.
