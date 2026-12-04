# `src/lib/visitmarks.svelte.ts`

What changed since you last looked (RV-15, board 45), while a script is open: `VisitMarks` holds the rows others
changed (worked out once on opening by `sinceVisit`, `lib/visit.ts`), the marks still to see, the row stepped to and
Show the edits, and gives Write and Review their `marks`. Split out of `Editor.svelte` (CU-1).

- **Used by:** `screens/Editor.svelte` (and through it `VisitBar.svelte`, Write and Review). **Tests:**
  `tests/e2e/visit.spec.ts`.

## Rules and pitfalls

- Seen marks and Got it last until the script is left; nothing is written to the shared folder.
- Show the edits is this browser's (`review-edits`), shared with Review's (RV-4): set through `edits`, which keeps it.
- A changed row that is no longer in the script is left out of the marks and of ‹ ›.
