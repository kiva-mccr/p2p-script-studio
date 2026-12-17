# `src/screens/PictureAdd.svelte`

The timeline panel's Add (#846, Kiva 2026-12-17: "Doesn't have a reuse???"): the `AddMenu` dropdown with Choose a
file… and Reuse a file…, as a row's Images and files has. It sits at the end of the row's picture line, and in the
panel's bar while no picture is picked.

- **Used by:** `screens/TimelinePanel.svelte`. **Tests:** `tests/e2e/inset.spec.ts` (the picture line's Add),
  `tests/e2e/layers.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Choose a file… only clicks the panel's own file input (`onChoose`): the panel copies the files in.
- Reuse a file… shows only where Write passes `root`; the window (`SharedFiles`) has already copied a file from another
  script when `onReused` gets its lines. The panel adds them as it adds chosen ones: on the timeline only, last.
