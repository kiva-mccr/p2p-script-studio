# `src/lib/madepics.ts`

Pictures made once and shared (Kiva, 2026-12-21: "the reloading of assets between views seems unoptimized"): a
file's preview with a `key` (lib/preview.ts) and a storyboard frame (lib/storystills.ts) are kept by what they were
made from, so Write, Review, Assets, History, the timeline and the Storyboard show the same blob URL again instead of
reading the file and decoding a new picture each time they open. `madeOnce(key, make, free)`, `isShared`, `stampOf`,
`forgetMade`. The newest 500 are kept by quick-lru (MIT, about 1 KB); the Editor forgets them all when a script is left.

- **Used by:** `lib/preview.ts`, `lib/storystills.ts`, `lib/thumbs.ts` (`stampOf`), `screens/Editor.svelte`.
  **Tests:** `tests/unit/madepics.test.ts`, `tests/e2e/madepics.spec.ts`.

## Rules and pitfalls

- Each key carries the file's size and time (`stampOf`): a changed file is a new key, made again; the old one ages out.
- A shared value is never freed by a view: `revokePreview` leaves it (`isShared`), and nothing calls
  `URL.revokeObjectURL` on a shared URL. Before this a view freed its URLs on closing, so the next one made new ones.
- `isShared` is marked before any caller sees the value (promise reactions run in the order added).
- A failed make, or one that came back empty (null: a read over the network drive that failed once), is forgotten
  (only if its entry is still the one kept), so the next ask tries again (KP-97: an empty one was kept, and its chip
  showed in every view until the script was closed).
- quick-lru keeps between 500 and 1,000 (its old and new halves); one dropped is freed. A view still showing a dropped
  picture keeps it drawn; only a script with more than 500 pictures can reach that.
