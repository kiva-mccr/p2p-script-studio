# The folder on this computer (LF-1)

Optional, and beside the team's folder, never in place of it. The team's folder (see [the .studio folder](studio-folder.md))
is where scripts live and what everyone shares. The folder on this computer holds what is only this computer's, so it
stays out of the browser's storage: Chrome, Edge and the sealed file share it, and clearing a browser's data doesn't
lose it. Nothing in it is shared with the team, and the app never copies it to the team's folder.

```
P2P Script Studio/        any empty folder the person picks, not one that is synced
  settings.json           the person's settings and keyboard shortcuts
```

Later steps add to it (copies of opened scripts, small pictures, unsaved typing, temp files); this page grows with them.

## Picking it

Offered once, after the team's folder first opens ("Skip for now" goes on without it), and in Settings › This computer
afterwards: Choose a folder…, Change folder…, Stop using it (the files stay). It can't be the team's folder, a folder
inside it, or one that holds it. The browser remembers the pick beside the team's folder and asks for its OK the same
way; while it hasn't got it, the app works from the browser's storage as before and Settings shows Allow.

## settings.json

```json
{ "v": 1, "when": "2026-12-09T03:40:00.000Z",
  "settings": { "studio.name": "Sam", "hide-help": "on", "play-speed": "1.5", "shortcuts": "{\"find\":\"Ctrl+G\"}" } }
```

Each key is one of the browser's own settings, with the value as the browser keeps it (the list is `SETTINGS` in
`src/lib/localsettings.ts`). Unlike the files in `.studio/`, this one is written again on each change: only this
computer writes it.

- A change to a setting is written within a second, that key only: the rest of the file stays as it is, so two
  browsers open at once don't undo each other's other choices.
- When the app opens, the file's settings go into the browser. If any differed (another browser changed one), the
  page loads once more so every screen starts with them. A setting the file has never held keeps the browser's value
  and is added to the file.
- Changed while the folder couldn't be written (the browser's OK ran out): the browser's settings are the newer ones
  and are written to the file at the next Allow, before anything is read back.
- A key this copy of the app doesn't know (a newer copy's setting) is kept as it is.
- Not in it: anything that names a script or the team's folder (unsaved typing, the list's lines, when you last
  looked), and the picked microphone (its id belongs to one browser).
