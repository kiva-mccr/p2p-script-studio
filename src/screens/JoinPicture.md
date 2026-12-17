# `src/screens/JoinPicture.svelte`

The working picture of the `join` helper in Settings › Help and helpers (AR-7d): four made-up versions on a line and the
filled one (the base) to carry onto another, with the helper's signs (`on`: the dot grows under the pointer, a hand,
"Drag the ring to go to a save", a line that follows, the other dots glow) or without (the yellow ring follows, as in
History). The user's standing rule (2026-12-10): every helper is tried in a working picture, Off beside On.

- **Used by:** `screens/HelperSettings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Nothing here touches a script or History: the dot lands where it is dropped, so it can go back and forth.
- Its own few lines of pointer code, as History's base drag is (HistoryTree.md), not dnd-kit: the picture shows
  that drag, which never moved to Lift.
- The dots take no Tab stop (`tabindex="-1"`): the drag is the only thing to try here.
- The words under the picture are the app's own, never `data-hide`.
