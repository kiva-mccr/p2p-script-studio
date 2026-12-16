# `src/lib/filedrag.svelte.ts`

Files dragged in from Explorer (#262, board 81): `fileDrag.on` is true while files are over the page. Every row's
Images & files then shows a dashed outline and "Drop here" (the `drop-cells` helper, HP-3; off, none do), and the one under the pointer turns solid ("Drop to add to row 7").

- **Used by:** `screens/FilesCell.svelte`, `screens/InsetStack.svelte` (a drop on the clips on top ends with the drag). **Tests:** `tests/e2e/shared.spec.ts` (drop files onto a row, drag a tile to another row).

## Rules and pitfalls

- One listener on the window, added when the module is first imported. It only looks at drags carrying files
  (`types` has `Files`), never text or a row being moved.
- `on` follows dragenter / dragleave pairs on the window (at 0 the drag left the window; Esc sends a dragleave too),
  never a timer: dragover isn't sent while the pointer is still, and the old 250 ms timer turned the outlines off and
  on, which made the page blink (2026-12-04). A mouse move ends it too, in case an element removed mid-drag kept its
  dragleave. `at` is the element under the pointer: a cell is solid when it contains `at` (no per-cell dragleave,
  which Chrome sends with no `relatedTarget`).
- Outlines must never change the layout (the old `min-height` on outlined cells moved the rows and the timeline
  under a still pointer, so drops missed and the file opened in a new tab).
- dragenter is cancelled on the window, and a drop no target took is refused there too, so a file never opens in a
  tab of its own.
- Outside a drop target the drop is refused (`dropEffect = 'none'`), so a file dropped beside a row isn't opened by
  the browser in place of the app. A target that takes files calls `preventDefault` first (bubbling reaches the
  window after it), and is left alone.
- A file of a row is no longer dragged by the browser at all (AR-7c): it is carried by `screens/Lift.svelte`, and
  FilesCell refuses its dragstart. Real Chrome handed the dragged picture over as a file, the preview's small .webp,
  which was copied in as a duplicate (2026-12-07). Any other blob:/data: picture (the timeline, Assets, Reuse a
  file…) has its dragstart cancelled here. Headless test Chromium's mouse drag carries no file, and a made-up DataTransfer ignores
  `dropEffect`: shared.spec.ts checks the result (lines and files), not the effect.
