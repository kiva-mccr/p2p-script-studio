# `src/screens/GripPicture.svelte`

The working picture of the `grip` helper in Settings › Help and helpers (AR-7c): two made-up rows and one file to carry
between them, with the helper's signs (`on`: the grip, the lit row, "Drop to use it here too") or without. The user's
standing rule (2026-12-10): every helper is tried in a working picture, Off beside On.

- **Used by:** `screens/HelperSettings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Nothing here touches a script: the file is `type: 'clip'`, never `'file'`, so the real rows behind Settings don't
  light up (lib/lift.svelte.md).
- Carried out of the rows the file comes off (the red bin shows in both pictures: it is not part of the helper). With
  none left, one comes back to row 1 after a second and a half, so there is always something to try (the user's ask).
- A double-click on the file never switches the helper (HelperSettings' `pick` leaves `.tile` alone).
- The words under the picture are the app's own, never `data-hide`.
