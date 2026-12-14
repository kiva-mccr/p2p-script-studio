# `src/lib/words.ts`

A script's own words (SP-1, Kiva's pick 2026-12-14: "the script's shared word list"): names and terms added from
the spell check's card, never underlined again for anyone who opens the script. `.studio/words/`, one file per word
added, written once (docs/studio-folder.md).

- **Used by:** `lib/spell.svelte.ts`. **Tests:** `tests/unit/spell.test.ts`, `tests/unit/studiofolder.test.ts`,
  `tests/e2e/spell.spec.ts`.

## Rules and pitfalls

- A word is kept as typed (trimmed); the check skips it whatever its capitals.
- Nothing takes a word out yet: there is no list to manage them. A file deleted by hand takes its word out.
- A word added on another computer is read the next time the script is opened in Write.
