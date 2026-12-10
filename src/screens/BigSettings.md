# `src/screens/BigSettings.svelte`

Settings' Big example section (BX-2, mock-up agreed with the user): get the big example (with "X of Y MB", a bar and
Cancel), then Open, Start over and Remove. In the sealed app it shows the steps to download the zip from the
release instead.

- **Used by:** `screens/Settings.svelte`. **Tests:** `tests/e2e/bigexample.spec.ts`.

## Rules and pitfalls

- The work is in `lib/bigexample.ts`; Open, Start over and Remove go through the App (`big` in
  `lib/help.svelte.ts`), which closes the open script first, as for the small example.
- A failure shows in the page (`role="alert"`), never a browser dialog.
