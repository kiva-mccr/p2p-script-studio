# `src/screens/RowLengthPicture.svelte`

The working picture of the `row-length` helper in Settings › Help and helpers (SB-30): a made-up voice lane whose
boxes open − and + and really change their row's length. `on`: under the pointer a pencil takes the length's place,
as on the real timeline (screens/TimelineTracks.svelte, `penned`).

- **Used by:** `screens/HelperSettings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The lane has class `thing`, so a double-click on it never switches the helper (HelperSettings' `pick`).
- Nothing here touches a script or the real timeline.
