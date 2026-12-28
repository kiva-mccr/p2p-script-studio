# `src/screens/AssistantPages.svelte`

"Wiki pages to check against" in Screen with an assistant (WL-2g, Kiva's picks and Go 2026-12-28, mock-up
https://claude.ai/artifact/P65Y8Uz8v1mZGrvrRRuFBC): the picked pages as chips with their size in words, and Add a page,
which opens a box to find one by name.

- **Used by:** `screens/Assistant.svelte`. **Tests:** `tests/e2e/prescreen.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- A pick shows at once and is written after, for everyone in the folder (lib/screenpages.md); one that couldn't be
  written is taken back, with a Notice.
- Esc in the box closes the box, not the window. Enter adds the first page found.
- Saved lessons and the Screening guide aren't offered: both are copied anyway.
- A picked page that isn't there any more shows as "not found", and is left out of the copy until it is back.
- Pages' titles are people's words: `data-hide`.
