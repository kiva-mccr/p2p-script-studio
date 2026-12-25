# `src/lib/prescreenhides.ts`

"Doesn't apply" on a pre-screen match (WL-2a): the lesson is set aside for that row, for everyone who opens the
script. One file per match set aside in the script's `.studio/prescreen/` (docs/studio-folder.md).

- **Used by:** `lib/pastlessons.svelte.ts`. **Tests:** `tests/unit/prescreen.test.ts`, `tests/unit/studiofolder.test.ts`,
  `tests/e2e/prescreen.spec.ts`.

## Rules and pitfalls

- Undo removes the file (`removeHide`); nothing else ever takes one out. A row deleted leaves its files behind,
  harmlessly: they name a row no longer there.
- The file names the comment the lesson came from, not the lesson's page: renaming the page keeps it set aside.
