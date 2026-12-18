# `src/screens/EditSplat.svelte`

The Edit window of a Gaussian splat (GS-1, Kiva's Go 2026-12-18, mock-up
https://claude.ai/artifact/J1CLN6igcuvS3jYEQEF6tb): the splat drawn live on a 16:9 stage, dragged (or the arrow
keys on the focused stage) to look around, − / + (or the wheel, + and − keys) to come nearer, Use this view to keep
the view the row shows, Reset the view to go back to the first view (and keep none), and Done.

- **Used by:** `screens/FilesCell.svelte` (✎ Edit on a splat's tile, a click on the tile, or Edit view on its menu).
  **Tests:** `tests/e2e/splat.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Drawn by `Window` (CR-8): Done, ×, Esc or a click outside all hand the edit back; the row writes it on the file's
  line once (`withEdit`), so one Ctrl+Z takes it back. Only `view` is changed: the rest of the edit is kept.
- Looking around doesn't change the row: only Use this view does ("Look around, then press it", as in the mock-up).
  Its button says "This view is kept" while the stage looks from the kept view.
- The stage's size comes from its ResizeObserver, never read while the window is made (rules/screens.md); it draws
  at the size shown, twice that at most on a sharp screen.
- An `$effect` that hands `look` to a stage made later reads `look` first: `stage?.look($state.snapshot(look))`
  never read it while `stage` was null, so the effect never ran again and dragging did nothing (found in splat.spec).
- The file's name is in `data-hide` (Feedback's Cover); splat.spec checks it, as cover.spec can't make a splat.
- GS-2 (the camera move, Kiva's pick): Start: use this view and End: use this view (a start alone shows one view,
  like a photo; an end the same as the start is no move), the ready-made moves (from the start, or the stage's view
  with none; each plays at once), and a play button and scrubber under the stage over the row's length (4 s while
  it isn't known). Dragging, a key or − / + stops the play. Reset the view takes both views off.
- Start / End stop a playing move first: its next frame glided from the new start, a view never seen (review).
- GS-4: Turn it over turns the frame of the look, the start and the end views together, and keeps a view if none was
  kept (else the turn would be lost on Done).
