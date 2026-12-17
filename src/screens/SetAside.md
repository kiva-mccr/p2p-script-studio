# `src/screens/SetAside.svelte`

The open comments and suggestions of a branch a join closed, set aside in the branch joined into (#780, Kiva's words:
"put them under a dropdown similar to the resolved tab. That way they are out of the way but not completely
forgotten"): one folded group per closed branch, "From closed Shorter cut · 1", under Open and On hold, above
Resolved. Unfolded, a card works as usual: reply, resolve (it then goes to Resolved), put on hold.

- **Used by:** `screens/ReviewComments.svelte`, `screens/Comments.svelte`. **Tests:** `tests/e2e/branchreview.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Which comments are set aside is `Thread.aside` (lib/comments.ts, from a `follow` with `aside`, lib/comealong.md); the
  parent hands only the open ones (not resolved, not on hold). They are left out of Open's count and of every other
  count through `isOpen`.
- The cards come from the parent (`slot`), so each keeps the parent's card window and slide.
