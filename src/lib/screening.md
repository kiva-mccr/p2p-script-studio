# `src/lib/screening.ts`

An assistant's pasted answer (WL-2f, lib/assist.md) kept in the script's `.studio/screening/`, one file per answer
(docs/studio-folder.md), so everyone who opens the script sees the same flags.

- **Used by:** `screens/Assistant.svelte` (adds, and removes on Undo), `lib/pastlessons.svelte.ts` (reads the newest).
  **Tests:** `tests/unit/assist.test.ts`, `tests/unit/studiofolder.test.ts` (the file's bytes), `tests/e2e/prescreen.spec.ts`.

## Rules and pitfalls

- Only the newest file is shown: a new answer takes the place of the one before, and nothing merges two answers.
- A flag's id is its file's name and its place in it. "Doesn't apply" keys on that id (lib/prescreenhides.md), so a
  flag set aside stays aside and a new answer's flags start fresh.
- A file whose notes aren't all plain strings isn't read at all (`whole`).
