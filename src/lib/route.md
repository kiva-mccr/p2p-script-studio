# `src/lib/route.ts`

Turns the link's `#/…` part into the path of a script inside the picked folder, and back. Shared links (RV-10:
Copy link, Copy for Teams) come from `shareLink` and end in `?review`, which `opensReview` reads.

- **Used by:** `App.svelte`, `Header.svelte`, `Editor.svelte`, `ListReplies.svelte`. **Tests:** `tests/unit/route.test.ts`, `tests/e2e/app.spec.ts`.

## Rules and pitfalls

- `.` and `..` are dropped, so a link can never reach outside the picked folder.
- `?review` is cut off before the path is read, so it never becomes part of a folder name.
- `?review&row=<id>` (IM-3, `rowLink`, `opensRow`): Copy link to this row. `opensReview` also reads it, so it opens
  Review; `shareLink` of a row link drops the row (`parseRoute` stops at `?`). Links from before keep working.
- `?comment=<id>` (CM-5, `commentLink`, `opensComment`): from the script list's Replies to you, opens Write at that
  comment. App drops the mark from the address once read, like `?review`.
