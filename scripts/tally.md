# `scripts/tally.cjs`

The core rebuild's tally (the user asked, 2026-12-08): the app's size at each commit given, for the News and the
final comparison. `node scripts/tally.cjs b5b5fc5 HEAD` (b5b5fc5: the last commit before the rebuild).

Counts `src/` only (`.ts` and `.svelte`, tests and notes apart): files, lines of code (not blank, not only a
comment), functions (TypeScript's own parser; a `.svelte` file's scripts and its `{… => …}` expressions), sensors
(`sense('…')` and `sensed('…')`), and tokens to read the code, its notes and `.claude/CLAUDE.md`, estimated at 4
characters a token.

`--header` and `--row <commit> "<message>"` print tally.csv's lines: on every merge to main, Speed (speed.yml) adds
one to `tally.csv` on the `speed-readings` branch, beside index.csv: date, commit, PR, the five numbers and the PR's
title (quoted, last). The roadmap's charts read it (the user picked this, 2026-12-11). A merge of only `.md` or
`docs/` files skips Speed, so it adds no line.

## Rules and pitfalls
- TypeScript is required inside `measure`, not at the top: Speed's save job prints `--header` with no node_modules.
- It reads commits with `git show`, so a change not committed isn't counted.
- Function counts in `.svelte` markup are an estimate (an arrow in braces); compare like with like across commits.
- A .svelte file is split into its parts with indexOf, not a regex over HTML: CodeQL reads such a regex as a broken
  HTML filter (PR 451). This script only counts; it never cleans anything.
