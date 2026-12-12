# `src/screens/ScreenChoices.svelte`

Settings › the six sections that list the choices other screens remember (AR-8b, the user's pick: every choice in the
one window): Print, Teleprompter, Review, Side panels, Script list, Assets. One file for the six (`of` says which),
because each is only a list of keys: a tick, a pick of a few, or a number. They are the same keys as the switches on
those screens, so nothing moved away from where it is used.

- **Used by:** `screens/Settings.svelte` (its `SCREENS` names the sections). **Tests:** `tests/e2e/settingslist.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Read and write only through `choices` (lib/choices.svelte.md): a screen open behind the window follows at once.
- A new choice kept by a screen gets a line in `LISTS` here, with the screen's own words for it, and its key in
  `SETTINGS` (lib/localsettings.md) so the folder on this computer keeps it too.
- A tick's stored values are the screen's own (`'1'`/`''`, or `''`/`'off'` for one that starts on): never change
  them, or a choice saved by an older copy reads wrong.
- A number is held within the screen's own limits here too; the screen still copes with a bad value itself.
- Side panels write `side-left`, `side-left-open` and `planning-open`; the Editor's `Docks` reads its keys again on
  any change (`choices.told`).
