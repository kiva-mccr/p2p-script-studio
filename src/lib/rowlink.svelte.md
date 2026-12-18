# `src/lib/rowlink.svelte.ts`

Copy link to this row (IM-3): the action in a row's right-click menu, in Write (`WriteRow.svelte`) and Review
(`ReviewRow.svelte`). The link is `lib/route.ts`'s `rowLink`: the script's shared link (`?review`) plus `&row=<id>`.
`rowCopied` says which row shows the "Link copied" pill (`RowCopied.svelte`).

- **Used by:** `WriteRow.svelte`, `ReviewRow.svelte`, `RowCopied.svelte`. **Tests:** `tests/unit/route.test.ts`,
  `tests/e2e/rowlink.spec.ts`.

## Rules and pitfalls

- The link names the row by its id, never its number: the id stays with the row when rows move (docs/script-format.md).
- The link names the branch the row was copied in (`linkFrom`, set by Editor): Editor opens that branch first, or,
  when the link is followed with the script already open in another, opens it again there. A branch that is gone
  opens script.md once (no loop) and the row is looked for there.
- A link is used once: App clears its row (and a comment link's comment) on any other change of branch, or the
  script opened again in the new branch rang the row again, or said it was deleted.
- Opening one is `App.svelte` (`opensRow`), then `Editor.svelte` (finds the row, or says it is gone) and
  `Review.svelte` (the ring, until the next click).
