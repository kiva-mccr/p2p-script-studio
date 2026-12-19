# `src/lib/who.svelte.ts`

Who everyone is now (ME-1): the open folder's people with their own colour and earlier names, for the screens
(`who.colour(name)` and `drawn(colour)` for a person's dot, `who.change` and `who.refused` for Settings › You), and
handed to `lib/renamed.ts` so records show under today's names. `COLOURS` names the eight set colours ("1" to "8",
`--person-1` … in tokens.css).

- **Used by:** `App.svelte` (`who.sit` when a folder opens, `who.renamedTo`), `screens/PersonDot.svelte`,
  `screens/YouSettings.svelte`, `screens/WhoAreYou.svelte`. **Tests:** `tests/unit/renamed.test.ts`,
  `tests/e2e/you.spec.ts`.

## Rules and pitfalls

- The people who have a colour or an earlier name are kept in this browser (`people-now:<folder's name>` in localStorage,
  names only: listed in For IT; per folder, so another team's folder never borrows them), so the names are right from the first record read on the next visit, before the folder's
  people are read. The example's people are never kept: its folder is not the team's.
- `sit` starts from the kept people at once and reads the folder behind; `read` says when that came in. Nothing
  waits for it (a script opens without it), so "Is that you?" shows only after `read`.
- You are found among the people by the name you have now (`nowNamed(me)`): a tab still open under an earlier
  name changes the same person, never a second one. With no file about you yet, the first colour or name change adds you
  (no role, no contact details): People then lists you with "On 0 scripts".
- `change` reads the people afresh before writing, so a colour picked on another computer a moment ago is kept.
- A colour before anyone picks comes from the name (`fromName`), always the same, so dots differ from day one.
  `pick(name)` is only the person's own pick ('' for none): their comments' marks take it, and `line(name)` a card's
  quote line (ME-2, lib/markcolours.md).
- `picture(name)` is the person's picture, or '' for their letter. Pictures are left out of what this browser keeps
  (faces stay in the team's folder), so a dot shows its letter until the folder's people are read.
- `refused`: a name another person has, or had, can't be taken, nor one someone wrote under in a script read this
  visit (`wasMet`); your own earlier names can. Someone who only wrote in a script not opened this visit is not
  seen (docs/known-gaps.md).
- `change` takes a colour only as "1" to "8" or `#rrggbb`; anything else keeps the colour before.
- A new name sets `renamedTo`; the App keeps it in the browser (`saveName`, or the example's tab) and loads the page
  again. Never change `me` under an open script: its session was started with the old name.
