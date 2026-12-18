# `src/lib/storyhow.svelte.ts`

The storyboard's settings (BD-1, BD-2): which details show under each frame and the frame size (S/M/L = 5/4/3 to a
line), kept in this browser under `export-storyboard`.

- **Used by:** `screens/ExportStoryboard.svelte` and `screens/TimelineBoard.svelte`. **Tests:**
  `tests/e2e/storyboard.spec.ts`, `tests/e2e/timelineboard.spec.ts`.

## Rules and pitfalls

- One set for both places (Kiva's mock-up, 2026-12-18): a tick changed in the timeline's Storyboard is the same in
  Export / Share's. Each place reads it when it opens; the two are never on screen together.
- A setting added later gets its default (`kept` merges the saved JSON over the defaults).
