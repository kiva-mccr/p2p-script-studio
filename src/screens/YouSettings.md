# `src/screens/YouSettings.svelte`

Settings › You (ME-1, the user's picks 2026-12-12: in Settings, older work follows a new name, any colour with a
real picker): your name with Change name, and your colour: eight set ones (a radio group) and Any colour, which
opens svelte-awesome-color-picker in the page (`ColourPicker.svelte`, fetched on the first press).

- **Used by:** `screens/Settings.svelte` (only with a folder open). **Tests:** `tests/e2e/you.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Everything here is kept in the team's folder through `who.change` (lib/who.svelte.md), never in the browser: the
  window's foot says so for this section.
- A set colour is kept on its click. The picker tells every move (`trying` draws it on the big dot); the colour is
  kept once the hand lets go (pointer up, key up, or a typed value), so a drag writes one file, not hundreds.
- A name that is refused (empty, or another person's) is said in a `Notice`; the form is `novalidate`.
- Change name is off until the name differs. After it the App loads the page again, so the window closes by itself.
