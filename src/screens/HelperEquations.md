# `src/screens/HelperEquations.svelte`

Settings › Help and helpers, the equation helper (EQ-1): "Type equations visually", with its tick box and two working
pictures, Off and On (the Helpers rule, `HelperSettings.md`). Each picture is a
real Write cell (`TextField` with `equations`) on made-up words kept nowhere.

- **Used by:** `HelperSettings.svelte`. **Tests:** `tests/e2e/equations.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- "Start equations from a sample" went on 2026-12-14 (the user's pick: MathLive's ☰ menu has Insert); a helper
  id left in someone's `helpers-off` is ignored.
- A picture typed in goes back to its start 2.5 s after the focus leaves it (the Helpers rule: a picture that can be
  emptied puts a fresh one back).
- In a picture the strip takes room (`position: static`) instead of floating out of it: floating,
  it ran past the Settings window's edge and made it scroll sideways.
- A double-click on a picture's ground switches the helper to it, but not in its cell, where it selects words.
- The cells' words are the app's own until typed in (`own`): Feedback's Cover leaves them, then hides them
  (cover.spec.ts fails either way round).
