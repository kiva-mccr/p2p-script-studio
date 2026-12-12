# `src/screens/BigSettings.svelte`

Settings' Big example section (BX-2, mock-up agreed with the user): get the big example (with "X of Y MB", a bar and
Cancel), then Open, Start over and Remove. Getting it or starting it over never opens it (BX-6): Open breathes until
clicked. In the sealed app it shows the steps to download the zip from the
release instead.

- **Used by:** `screens/Settings.svelte`. **Tests:** `tests/e2e/bigexample.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- The work is in `lib/bigexample.ts`; Open, Remove, and Start over while it is open go through the App (`big` in
  `lib/help.svelte.ts`), which closes the open script first, as for the small example.
- Start over while it is closed runs here, with the same bar as Get and Undo in place of Start over for 10 s: it
  copies the old one for Undo and fetches 150 MB again, and done in the App it showed nothing for minutes, then opened
  it (bug, 2026-12-10). Undo shows a status too, so Open can't open it half put back.
- A failure shows in the page (`role="alert"`), never a browser dialog.
