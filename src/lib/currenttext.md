# `src/lib/currenttext.ts`

`currentText(dir)`: script.md with the changes it doesn't hold yet folded in, for a script (or a branch's working copy)
that isn't open.

- **Used by:** `lib/awayfolder.ts`, `lib/sendback.ts`. **Tests:** `tests/unit/awayfolder.test.ts`.

## Rules and pitfalls

- It folds as opening a script does (lib/saving.svelte.ts `#sync`): a change there goes for one here.
- Apart from lib/changefiles.ts, which is in the start-up download and must not bring the merge with it.
