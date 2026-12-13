# `src/lib/knobs.ts`

`knob(key, fallback)`: a wait the e2e tests change through localStorage (`save-every`, `undo-for`, `away-after`,
`full-every`, `check-for`, `alone-every`, `takes-every`, `chapter-size`, `chapter-keep`, `skims-keep`; set in playwright.config.ts or
a spec). Made in CU-2 from eight copies of the same few lines.

- **Used by:** `lib/saving.svelte.ts`, `lib/undo.svelte.ts`, `lib/away.ts`, `lib/news.ts`, `screens/Editor.svelte`,
  `lib/pack.ts`, `lib/skims.ts`, `App.svelte`. **Tests:** `tests/unit/knobs.test.ts`.

## Rules and pitfalls

- A missing, empty or non-number value gives the real value; 0 is kept (`chapter-keep` 0 removes packed files at once).
- Read once where a module starts for a constant (saving, away, news), or on each call where the test sets it after
  the page loads; keep whichever the file did before.
