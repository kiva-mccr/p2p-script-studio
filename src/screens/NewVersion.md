# `src/screens/NewVersion.svelte`

"A new version of the studio is live." with Reload (KP-11), at the top centre over
everything but Feedback, once `lib/newversion.ts` finds a newer version live. It stays until the reload.

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/newversion.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Reload goes through the App (`reloadNew`): `saved()` (lib/leaving.ts) has every open script save what is waiting,
  then the page reloads. A plain `location.reload()` lost typing (the test fails that way). The script stays open
  meanwhile, not closed as Start over does: a failed save or a lost OK then still has the browser hold the page
  (`Session.unload`), where closing it first would have reloaded over the unsaved text.
