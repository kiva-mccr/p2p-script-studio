# `src/lib/calcstarter.ts`

Help for building a wiki calculator (WK-1): `CALC_BRIEF`, the rules as words to paste into an assistant or hand to a
person, and `CALC_STARTER`, a blank calculator that follows them (a slider, a canvas, Download picture).

- **Used by:** `screens/CalcHelp.svelte`. **Tests:** `tests/unit/calcstarter.test.ts` (the starter keeps the brief's
  rules), `tests/e2e/wiki.spec.ts` (the starter runs in the box and its Download is caught).

## Rules and pitfalls

- The brief is the box's rules (lib/sandbox.md) in plain words: a change to what the box allows or catches changes
  it here, and docs/wiki.md's copy.
- The starter is all the framework there can be: the box loads no file, so nothing can be shared between calculators.
  Keep it short enough to read in one go (about 50 lines).
- Its Download is a link with `download` and a blob: address pressed with `link.click()`, one of the three ways the
  box catches. It never takes the address back, so the box still holds the blob when it looks.
- The brief's example name ("tide-heights.png") is none of the example's files: Feedback's Cover sweep (cover.spec.ts)
  takes a file's name on the page for the team's own, and the brief is the app's words.
