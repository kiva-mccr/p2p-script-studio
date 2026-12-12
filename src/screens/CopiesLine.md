# `src/screens/CopiesLine.svelte`

The top bar's quiet line "Getting 14 new files…" (LF-1d), shown beside Saved and the length while big files of the open
script wait to be copied to the folder on this computer (`copies.waiting`, `lib/localcopies.svelte.ts`). Nothing shows
when nothing waits, or with no folder on this computer.

- **Used by:** `screens/Header.svelte`. **Tests:** `tests/e2e/localcopies.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It holds a number only, never a file's name, so it needs no `data-hide` (Feedback's Cover, AP-65).
- The mock-up's two other lines are not built: "Up to date" would always be there (the bar is one line at 1280), and
  "Can't reach the team's folder" belongs to level C, which the user did not pick.
- The Header leaves it out while a red message shows (Not saved, Couldn't save), as it does the length.
- It shrinks to "…" before the title does; Settings › This computer says the same count in full.
