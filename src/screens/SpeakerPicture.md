# `src/screens/SpeakerPicture.svelte`

The working picture of the `speaker-list` helper in Settings › Help and helpers (HP-5): three made-up rows whose speaker
opens the app's own list and takes a first letter. `on`: a ▾ on each speaker and "Type a letter to pick" atop the
list; without, the speaker looks as it always did and the list has no first line.

- **Used by:** `screens/HelperSettings.svelte`. **Tests:** `tests/e2e/settings.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Nothing here touches a script: the cast and the rows are its own.
- The list is the app's one (lib/speakerlist.md), asked with `hint`, so each picture shows its side whatever the
  switch says. Until the list has loaded a click steps to the next speaker, as a row's does.
- A speaker is a button, so a double-click on it never switches the helper (HelperSettings' `pick`).
- The made-up names and rows must not use the example script's (see KeysPicture.md): no Ana, no Sam, and a river.
