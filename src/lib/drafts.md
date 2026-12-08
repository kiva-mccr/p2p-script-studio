# `src/lib/drafts.ts`

Comments started in Review and not sent yet (RV-32, the user's mock-up, 2026-12-02). Each draft keeps its own words,
text, files, Comment or Suggest choice and reason; `opening` decides what a new selection does (a blank open box moves
to it, else a fresh draft opens and the started one folds), `leave` drops a blank open box, `wrote` says whether
anything was written. Kept in this browser (IndexedDB `p2p-script-studio-drafts`, by the script folder's name) until the
script is sent back or approved (`forgetDrafts`, from Editor's `setStatus`).

- **Used by:** `screens/Review.svelte` (holds the list, keeps it, marks the words), `screens/ReviewComments.svelte`
  (the box and the folded lines), `screens/Editor.svelte` (forgets). **Tests:** `tests/unit/drafts.test.ts`,
  `tests/e2e/drafts.spec.ts`.

## Rules and pitfalls

- Blank drafts are never kept or folded. A suggestion with its words unchanged is blank (UX-9's `said` and `changed`
  count as written).
- Files are kept with the draft (IndexedDB stores File objects); every keep writes them again, so Review keeps 0.3 s
  after the last change, and at once when it is left (`onDestroy`), or the last change would be lost.
- `forgetDrafts` also tells an open Review (`FORGOTTEN`, a window event) to empty its list. Only this person's own Send
  back or Approve forgets: another reviewer's send back (RV-28) leaves your drafts alone.
- Keyed by the script folder's name, like History's cache (`nameKey`).
