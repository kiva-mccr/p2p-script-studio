# `src/screens/DotsPicture.svelte`

The working picture of the `dots` helper in Settings › Help and helpers (HP-1, mock-up
https://claude.ai/artifact/MhkcGstbeqCUbZvrvqb5Hq): a made-up row with a file in it, a timeline block and a comment,
each with a real right-click menu of made-up actions, shown with the ⋯ (`on`) or without.

- **Used by:** `screens/HelperSettings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- `data-dots="on"` or `"off"` on the picture tells the app's one menu (ActMenu.md) which way it is, so each picture
  is as it says whatever the switch says. Nothing else in the app sets `data-dots`.
- The actions only change the words under the picture. Nothing here touches a script.
- Each thing has the class `thing`: HelperSettings' `pick` leaves a double-click on one alone.
- The words are the app's own, never `data-hide`.
