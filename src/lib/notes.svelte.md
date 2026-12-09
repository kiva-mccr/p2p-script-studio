# `src/lib/notes.svelte.ts`

An open script's comments and flags, out of `Editor.svelte` (CR-6): a `Notes` holds the notes read from
`.studio/comments/` (`list`), their threads (`threads`, `open`, `held`), the flagged rows (`flagged`) and writes new
ones (`add`, `flag`). Reading and writing the files is `lib/comments.ts`.

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/unit/notes.test.ts`, `tests/e2e/comments.spec.ts`,
  `review.spec.ts`, `flags.spec.ts`.

## Rules and pitfalls

- `refresh` replaces `list` only when a note came or went, so Review isn't redrawn at every check; a failed read
  keeps what is there. `load` (on opening) gives [] instead.
- `add` puts the note on the screen without listing the folder again (slow on a far drive); the check brings
  others' notes. It is dropped if another script was opened meanwhile (`dir` changed).
- `ends` (sends for review and official versions, RV-19) is set by the Editor when it reads History for Review.
- `saved` is the saver's hook (`file.saved`, RV-24): a save that deleted or replaced what a comment is on resolves
  it; one that brings it back reopens it (lib/autoresolve.ts).
- `flag` hands its Ctrl+Z step to the caller (`file.steps.act`), only when the flag really changed.
