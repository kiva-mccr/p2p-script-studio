# lock.svelte.ts

Whether the script open here is locked, because its branch is the published one (YT-1c).

## Rules and pitfalls
- Only the Editor sets `lock.on` (the branch's status is `published`), and puts it back to false when it closes.
- It is a lock in the page, not in the folder: a copy of the app from before YT-1c, or a hand edit of script.md,
  still changes a published script (docs/known-gaps.md).
- Anyone can Unpublish; the lock keeps the script as the video was made, it is not a permission.
- A new way to change the script (a button, a key, a drop) has to read `lock.on` too: `tests/e2e/lock.spec.ts`
  lists what goes away.
