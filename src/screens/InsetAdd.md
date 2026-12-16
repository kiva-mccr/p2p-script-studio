# `src/screens/InsetAdd.svelte`

Add for the inset clips (the clips on top of the picture), at the playhead: `AddMenu` small with Choose a file… and
Reuse a file… (Kiva 2026-12-14), and the hidden file input behind Choose a file….

- **Used by:** `screens/TimelineTracks.svelte` (the slim Inset line under the voice-over) and `screens/InsetStack.svelte`
  (the open stack's corner). **Tests:** `tests/e2e/inset.spec.ts`, `tests/e2e/layers.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Choose a file… takes several (`multiple`, Kiva 2026-12-16): onAdd gets them all; the timeline puts them at the
  playhead, each in its own small corner (TimelineTracks `spotOf`), as Reuse a file does.

- It adds nothing itself: the chosen file goes to `onAdd`, Reuse to `onReuse`; the tracks copy and place it.
- Two can be on the page at once (the slim line's and the open stack's): `what` gives each its own name
  ("Add to the inset track", "Add a clip on top"), so a test or a screen reader can tell them apart.
- `busy` (bindable) is true while its menu or the file picker it opened is up (the picker's `cancel` ends it), so the
  open stack stays open meanwhile; the stack keeps it on the page, only hidden, while closed (InsetStack.md).
