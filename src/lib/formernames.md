# `src/lib/formernames.ts`

Drops this browser's saved data under the app's earlier names (AP-70, src/appname.ts `FORMER_SLUGS`) on start, from
`main.ts`. Kept data is History and comment copies, drafts, subtitles, the example and the sealed app's speech models
(~150 MB), so a leftover copy is worth removing. The picked folder goes with it: people pick it again once.

- **Used by:** `src/main.ts`. **Tests:** `tests/unit/appname.test.ts`, `tests/e2e/formernames.spec.ts`.

## Rules and pitfalls

- Only names that are exactly an old slug or `<old slug>-<word>`: the sealed app's file:// pages share their storage
  with any other HTML file opened from the computer, so nothing else is touched.
- A tab of the old version still open keeps its database until it closes; the delete waits for it (not an error).
- An update of the sealed app from a copy made before the rename can't find the downloaded copy after the reload (it
  was kept under the old name), so that copy stays in Downloads; the next update removes its own as usual.
