# `src/screens/NewVersion.svelte`

"A new version of the studio is live." with Reload (KP-11), at the top centre over
everything but Feedback, once `lib/newversion.ts` finds a newer version live. It stays until the reload.

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/newversion.spec.ts`.

## Rules and pitfalls

- Reload goes through the App (`reloadNew`): the screens close first (`reloading`) and `closed()` (lib/leaving.ts) is
  awaited, so typing not yet saved is written before the page goes. A plain `location.reload()` lost it (the test
  fails that way).
