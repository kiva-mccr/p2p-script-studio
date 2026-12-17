# lock.svelte.ts

Whether the script open here is locked, because its branch is the published one (YT-1c), or because an older save
is looked at (HI-12: the History ring dropped on it; `OLDER` is its message), or because it is archived (AP-80,
`ARCHIVED_LOCK`).

## Rules and pitfalls
- Only the Editor sets `lock.on` (the branch's status is `published` or `archived`, or `viewing`), and puts it back to false when it
  closes. History's own steps (Restore, Delete) stop only when published: it reads `lock.on && !looking`.
- It is a lock in the page, not in the folder: a copy of the app from before YT-1c, or a hand edit of script.md,
  still changes a published script (docs/known-gaps.md).
- Anyone can Unpublish; the lock keeps the script as the video was made, it is not a permission.
- A new way to change the script (a button, a key, a drop) has to read `lock.on` too: `tests/e2e/lock.spec.ts`
  lists what goes away.
