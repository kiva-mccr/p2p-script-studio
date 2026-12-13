# `src/screens/LearningPicture.svelte`

The working picture of Learning mode in Settings › Help and helpers (HP-6): a made-up row with a real right-click menu and its
⋯, and a count of the times the menu was used. `on`: the ⋯ fades at the third use; without, it stays.

- **Used by:** `screens/HelperSettings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Nothing here is counted or kept: the count is the picture's own, and `data-dots` keeps the real Learning mode from
  counting its menu (screens/ActMenu.md).
- It fades at once so the difference can be seen; in the app a sign goes the next time the app opens
  (lib/learning.md). The label in Settings says so.
- A use is a pick from the menu, so the count moves where the eye is; "Start again" puts it back to nothing.
- The row has class `thing` and "Start again" is a button, so a double-click on them never switches the helper.
- The made-up row must not use the example script's words (see KeysPicture.md).
