# `src/screens/SealedUpdated.svelte`

The card after Update… (SE-13) reloads the tab: "Updated to PR #N (from PR #M)", and Remove the downloaded copy / Keep it
when the copy's handle is known. Shown once. If the open build isn't the one written, it says the update didn't take.

- **Used by:** `App.svelte` (when `__SEALED__`). **Tests:** `tests/e2e/sealedupdate.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Removing asks Chrome's Allow for the copy, then `remove()`; a Chrome without `remove()` says to delete it by hand.
- Either answer forgets the copy's handle (`saveFile('download', null)`).
