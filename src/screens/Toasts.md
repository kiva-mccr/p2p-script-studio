# `src/screens/Toasts.svelte`

The script's messages at the bottom of the window (seen wherever you have scrolled to, above the timeline's drawer):
the Undo offer (UX-1, `lib/undo.svelte.ts`; its words are `UndoMessage.svelte`) and a notice (a problem, with Copy details and OK). Split out of
`Editor.svelte` (CU-1).

- **Used by:** `screens/Editor.svelte`. **Tests:** many e2e tests find them by `.toasts` and `[data-undo]` (keep both).

## Rules and pitfalls

- PB-27's notice (the browser paused a take: headphones gone) is a notice like any other; the Editor clears it when
  the script plays again. AR-8 may move notices elsewhere: it's the one `STOPPED` line in Editor.svelte.
- It sits `--drawer` higher than the window's bottom, so the drawer never covers it (`use:room` in Timeline.svelte).
- An Undo offer's `name` is a file's or a person's name: in `data-hide` for Feedback's Cover.
