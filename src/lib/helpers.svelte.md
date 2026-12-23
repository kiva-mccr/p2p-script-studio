# `src/lib/helpers.svelte.ts`

Helpers (AR-7, the user 2026-12-10): signs for people new to the app, each with a switch in Settings › Help and helpers
(`screens/HelperSettings.svelte`) and on until switched off. `helpers.on(id)`, `helpers.set(id, on)`, and
`applyHelpers` (run once in `main.ts`), which puts `no-<id>` on `<html>` for each helper switched off or faded.

- **Used by:** `main.ts`, `screens/HelperSettings.svelte`; the pencils by `app.css` (`:root.no-pencils .pencil`); the
  file grip (AR-7c) by `app.css` (`:root.no-grip .file-grip`) and `screens/FilesCell.svelte` (the lit rows); the
  equation helper (`visual-equations`, EQ-1) by `screens/WriteRow.svelte` and
  `screens/HelperEquations.svelte`; the join signs (`join`, AR-7d) by `screens/HistoryTree.svelte` and
  `screens/JoinPicture.svelte`; `dots` (the ⋯ on a thing with a menu, HP-1) by `screens/ActMenu.svelte`; `row-keys` (HP-2)
  by `app.css` (`:root.no-row-keys .row-keys`); `row-hold` ("Hold to move" and the faint row grip, HP-4) by
  `screens/Lift.svelte` and `screens/WriteRow.svelte`; `drop-cells` ("Drop here" on every row while a file is dragged, HP-3) by
  `screens/FilesCell.svelte`; `speaker-list` (the ▾ on a row's speaker and "Type a letter to pick", HP-5, starts off) by
  `screens/WriteRow.svelte` and `screens/SpeakerList.svelte`; `wheel-zoom` (the words beside − +, HP-5) by `screens/Timeline.svelte`; `row-length` (a pencil in the length's place on a
  voice-lane box, SB-30) by `screens/TimelineTracks.svelte` (`penned`; `used` when a box opens its length); `row-add` (a row's
  Add in Write is the Add dropdown, off the plain grey + Add with its form; AS-19, Kiva 2026-12-17) by
  `screens/FilesCell.svelte`. `wiki-add` (the wiki page's Add dropdown) and `wiki-dots` (a ⋯ by
  the page's title, on to begin with since Kiva's "I like the 3 dots"; WK-2, Kiva 2026-12-17 "A and B, pair of helpers") by `screens/WikiPage.svelte`. These
  three change a control rather than add a sign: no `used` (they never fade) and no intro;
  `replies-ask` (CM-5, Kiva 2026-12-17) is only an intro: the one-time card on the script list's Replies to you that
  asks where they show (`choose` in lib/intros.ts), so off it never asks. `review-select` (RM-2, Kiva 2026-12-23) is
  only an intro too: Review's old line on how to comment, a one-time card on the first row's words; `used` by
  `screens/Review.svelte` when words are selected.
  **Tests:** `tests/unit/helpers.test.ts`, `tests/e2e/settings.spec.ts`.

## Rules and pitfalls

- `met(id)` / `meet(id)` (HP-8, `helpers-met`, this browser's own): the helpers that have introduced themselves.
  `did` is the last gesture used, a new object each time `used` runs, so an intro on screen for it can end.
- One switch for every helper (HP-7): `helpers.all`, `setAll(on, offerUndo)`, kept as `helpers-all-off` (a setting).
  Off, `on(id)` is false for all of them and each keeps its own tick. The welcome's link does
  offer Undo (`helpers.undo`, shown by screens/Welcome.svelte); Settings' switch does not.
- `helpers.welcome` ('first', 'back' or null) is worked out once as the app opens, before the open is noted;
  `welcomed()` ends it (`welcome-seen`, this browser's own).
- Learning mode (HP-6, the `learning` helper, lib/learning.md): `switched(id)` is the switch as set in Settings,
  `faded(id)` says Learning mode has hidden the sign, and `on(id)`, what everything else asks, is the two together.
  Settings shows `switched`, never `on`, or a faded helper would look switched off.
- `used(id)` is called where a helper's gesture happens, with or without its sign: the menu opened (`dots`,
  ActMenu), a name's double-click (`pencils`, lib/clicks.ts), a row moved (`row-hold`), a file carried (`grip`) and a
  row key (`row-keys`) in Write, a file dropped (`drop-cells`, FilesCell), a first letter (`speaker-list`, WriteRow),
  a wheel zoom (`wheel-zoom`, TimelineTracks), a join (`join`, HistoryTree). A new helper needs its call, or it never
  fades; the equation helpers are tools, not signs, and have none. A picture in Settings never counts.
- What Learning mode keeps (`learning`: the first and last day opened, each gesture's count and day) is this
  browser's own and not a setting (lib/localsettings.ts): it is about one person in one browser.
- A helper in `STARTS_OFF` (HP-5: `speaker-list`) is off until switched on. For those the ones switched on are kept
  (`helpers-on`, a setting too), apart from `helpers-off`, so both lists only ever name what the person changed.
  A test that wants one on sets `helpers-on`.
- What is kept (`helpers-off`, a setting: lib/localsettings.ts) is the helpers switched off, never the ones on: a
  helper added later is on for everyone, and a name the app no longer knows is carried along unharmed.
- A helper only ever adds a sign. What it points at (double-click to edit, a drag) works the same with it off, by
  keyboard too (F2 renames; CR-12 found the pencil had been the only keyboard way): a
  test for a helper checks the gesture with the helper off too.
- Before a new helper is built, the user tries it in a mock-up (the user's rule, 2026-12-10): its switch and its
  two working pictures, off and on, agreed first. Then: a new helper is one name in `HELPERS`, its switch and its two working pictures in HelperSettings (the user's
  standing rule: every helper is shown with a picture of what it adds, off and on), and, when it only hides
  something, a class on the thing and one rule in app.css. A pencil that opens an edit gets `class="pencil"`.
