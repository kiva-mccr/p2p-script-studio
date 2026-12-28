# `src/lib/isaway.ts`

`isAway(dir)`: whether a folder is the one kept on this computer, the drive being down (LF-2b, lib/awayfolder.md), and
`WAITS`, what is said when something must wait for the drive.

- **Used by:** `lib/awayfolder.ts` (fills it), `lib/saving.svelte.ts`, `lib/scriptlist.svelte.ts`, `lib/prune.ts`.
  **Tests:** `tests/unit/awayfolder.test.ts`.

## Rules and pitfalls

- Apart from lib/awayfolder.ts so the start-up download doesn't carry what it needs (the merge, the change files).
