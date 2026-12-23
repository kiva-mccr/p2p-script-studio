# `src/lib/intros.ts`

A helper's first-time intro (HP-8): for each helper with a sign, where the sign is (`sign`, a selector) and what its
card says, in the order they are looked for; and `seen`, whether a sign can be seen now.

- **Used by:** `screens/Intro.svelte`, `playwright.config.ts` (the tests start with every intro met).
  **Tests:** `tests/e2e/intro.spec.ts`.

## Rules and pitfalls

- The first three (the ⋯, the row's keys, the wheel's words) are the ones the user tried in the mock-up; the others'
  words are Claude's, in the same voice.
- A new helper with a sign gets a line here, or it never introduces itself (the tour's last part, HP-9, has its own
  list: the cards declared for `'helpers'`, lib/tour.md). `drop-cells` has none: its sign shows only while a file is in the air, when a card would be in the
  way. Learning mode and the equation helpers have no sign.
- `review-select` (RM-2) is Review's old hint line "Select any text to comment or suggest a change…" as a card on
  the first cell (`.review .cell`, row 1's dialogue); Review calls `used` when words are selected, which ends it.
- `replies-ask` (CM-5) is a card that asks (`choose`: a choice key and its options) rather than tells; its sign is
  the script list's `section.replies`, so it shows only once someone has a reply waiting.
- A selector must not match inside Settings' pictures; `Intro.svelte` skips `.pic` to be sure.
