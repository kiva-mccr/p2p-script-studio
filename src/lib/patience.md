# `src/lib/patience.ts`

A busy sign that waits before it shows and stays a while once shown (KP-44, Kiva's pick A, 2026-12-14). `patience(after,
stay, show)` gives `busy(on)` to say when the work starts and ends, and `stop()` to hide at once. Work that ends within
`after` ms shows nothing; a sign shown stays at least `stay` ms. The pattern of spin-delay, which is a React hook only.

- **Used by:** `lib/videokeep.svelte.ts` (`kept.slow`: the timeline bar's "Loading videos for smooth playing").
  **Tests:** `tests/unit/patience.test.ts`, `tests/e2e/videokeep.spec.ts`.

## Rules and pitfalls

- Before it, a video copied from this computer in about 13 ms flashed "Loading videos…" in beside View for one frame at
  each cut, and View, zoom and Fold jumped left and back (Kiva's report, 2026-12-14). Show a short-lived busy sign
  through this, never straight from the state.
- Busy again while the sign is still staying keeps it on (no flicker between two copies in a row).
