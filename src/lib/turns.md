# `src/lib/turns.ts`

Write and Review take turns (RF-1, issue #782, the user's pick A, mock-up https://claude.ai/artifact/Vns17jX9rXaM8H7kEFYwRG):
`closedTab` says which tab the script's step closes. The Editor keeps you off it; the Header draws it locked, and a
click on it shows the cue (screens/Header.md).

Quick fix (RF-1b): the cue's "Just a typo? Make a quick fix" opens Write while in review, with an amber bar and Done.
History titles an edit saved while in review "Quick fix during review: …" (`duringReview`, from the texts' status),
and Review tags the rows changed since this round's send "Changed during review".

- **Used by:** `screens/Editor.svelte`, `screens/History.svelte`. **Tests:** `tests/unit/turns.test.ts`, `tests/e2e/turns.spec.ts`.

## Rules and pitfalls

- In review: Write closed. Draft: Review closed. Approved, published: neither (published has `lock`).
- The try-it examples (small and big, `tour` given to the Editor) never close a tab: the user's pick, 2026-12-16, so
  the tour can walk through both.
- e2e tests run with `take-turns` set to 0 (playwright.config.ts): about 45 specs type in Write on the example's
  text, which is in review. A spec about the turns sets it to 1 first.
- Until the script is read its status is unknown: the Editor closes nothing then, or a shared link to Review would be
  sent to Write before the status came in.
- A quick fix writes nothing new in the format: its saves are plain edits, and History knows them by both texts
  being in review. Only where the tabs take turns (`turnsOn`): the examples' History has edits made in review.
- The fix ends on Done, on leaving Write, or when the status changes (the Editor's effect); then Write closes again.
