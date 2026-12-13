# `src/screens/YouSettings.svelte`

Settings › You (ME-1, the user's picks 2026-12-12: in Settings, older work follows a new name, any colour with a
real picker): your name with Change name, and your colour: eight set ones (a radio group) and Any colour, which
opens svelte-awesome-color-picker in the page (`ColourPicker.svelte`, fetched on the first press). And your picture
(ME-1b): Choose a picture…, Place it… (`PlacePicture.svelte`, fetched on the first press) and Remove.

- **Used by:** `screens/Settings.svelte` (only with a folder open). **Tests:** `tests/e2e/you.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Everything here is kept in the team's folder through `who.change` (lib/who.svelte.md), never in the browser: the
  window's foot says so for this section.
- A set colour is kept on its click. The picker tells every move (`trying` draws it on the big dot); the colour is
  kept once the hand lets go (pointer up, key up, or a typed value), so a drag writes one file, not hundreds.
- A chosen photo is kept at once as its middle square (the user: "default centered but let people place it if they
  want"). Place it… shows only while that photo is in hand (this visit): only the small square is ever kept, so there
  is nothing to place later. The file chooser offers only the kinds that can be dealt with (`OPENS`; the user,
  2026-12-13: "when uploading only display what it can deal with"). Why a file gave no picture is said in a `Notice`
  (`WHY`, by `Unread`'s reason).
- The file box's value is emptied after each choice, so choosing the same photo again is heard.
- A name that is refused (empty, or another person's) is said in a `Notice`; the form is `novalidate`.
- Change name is off until the name differs. After it the App loads the page again, so the window closes by itself.
