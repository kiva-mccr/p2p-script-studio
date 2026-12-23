# `src/screens/Toasts.svelte`

The script's messages at the bottom of the window (seen wherever you have scrolled to, above the timeline's drawer):
the Undo offer (UX-1, `lib/undo.svelte.ts`; its words are `UndoMessage.svelte`) and a notice (a problem, with Copy details and OK). Split out of
`Editor.svelte` (CU-1).

- **Used by:** `screens/Editor.svelte`. **Tests:** many e2e tests find them by `.toasts` and `[data-undo]` (keep both).
- **Tour:** none.

## Rules and pitfalls

- Both are a `Notice` (AR-8, screens/Notice.md), `lifted` and in a `row`: the look is there, only the place is here.
- It sits `--drawer` higher than the window's bottom, so the drawer never covers it (`use:room` in Timeline.svelte).
- An Undo offer's `name` is a file's or a person's name: in `data-hide` for Feedback's Cover.
- It is centred over the script, between the side panels (`left`, `right`: `Docks.taken`), never over an open panel
  (KP-116: an Undo toast lay over Comments' Accept).
