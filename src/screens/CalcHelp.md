# `src/screens/CalcHelp.svelte`

The Build a calculator window (WK-1), from a wiki page's tools: the brief (`CALC_BRIEF`, lib/calcstarter.md) with Copy
the brief, and Get the starter file, which downloads `calculator-starter.html`.

- **Used by:** `screens/WikiPage.svelte`. **Tests:** `tests/e2e/wiki.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- It holds none of the team's words (the brief is the app's), so nothing here is `data-hide`.
- A failed copy says so beside the button; no dialog.
- It works in the sealed app too (calculators don't run there, but the brief and the file are still of use).
