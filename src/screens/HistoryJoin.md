# `src/screens/HistoryJoin.svelte`

The rows to join (HI-4b): shown in History in place of a version's changes while more than one dot is lit. Only the
base's rows that differ are listed; in each, every cell that differs lays out each version's text as a button, the
base's first. The solid outline is what the join will use. It only draws: `History.svelte` holds what is lit and
taken (`lib/joining.ts`).

- **Used by:** `screens/History.svelte`. **Tests:** `tests/e2e/history.spec.ts` (Join Lines), `cover.spec.ts`
  ("History, rows to join").
- **Tour:** none.

## Rules and pitfalls

- Script words are untrusted (SE-3): they are written as text, never as HTML; the join test plants a tag in a
  version and looks for it as words.
- A cell's words and the person on an offer are in `data-hide` (Cover); "base" and a version's name ("Edited row 4",
  "w1") are the app's own words and are not.
- An offer's `aria-label` starts "Take …" so no test looking for Write's "Dialogue, row 4" box finds it.
- A cell every lit version agrees on is grey text, not a button.
