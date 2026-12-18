# `src/lib/route.ts`

Turns the link's `#/…` part into the path of a script inside the picked folder, and back. Shared links (RV-10:
Copy link, Copy for Teams) come from `shareLink` and end in `?review`, which `opensReview` reads.

- **Used by:** `App.svelte`, `Header.svelte`, `Editor.svelte`, `ListReplies.svelte`. **Tests:** `tests/unit/route.test.ts`, `tests/e2e/app.spec.ts`.

## Rules and pitfalls

- `.` and `..` are dropped, so a link can never reach outside the picked folder.
- `?review` is cut off before the path is read, so it never becomes part of a folder name.
- `?review&row=<id>` (IM-3, `rowLink`, `opensRow`): Copy link to this row. `opensReview` also reads it, so it opens
  Review; `shareLink` of a row link drops the row (`parseRoute` stops at `?`). Links from before keep working.
  `&branch=<id>` follows when the row was copied in a branch (none: script.md): the link opens there.
- Every part is decoded by `decode`, never `decodeURIComponent` alone: a link cut short (`%E`) threw and blanked the
  page. Such a part is read as written.
- `?comment=<id>` (CM-5, `commentLink`, `opensComment`): from the script list's Replies to you, opens Write at that
  comment. App drops the mark from the address once read, like `?review`.
- `?find=<words>&row=<id>` (IM-2, `findLink`, `opensFind`): a row found by the script list's search. Write opens at
  that row with Find holding the words, in script.md (the list searched it). App drops the mark once read.
  `opensRow` reads only `?review&row=`, so the two never mix.
