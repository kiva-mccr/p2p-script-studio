# The folder on this computer (LF-1)

Optional, and beside the team's folder, never in place of it. The team's folder (see [the .studio folder](studio-folder.md))
is where scripts live and what everyone shares. The folder on this computer holds what is only this computer's, so it
stays out of the browser's storage: Chrome, Edge and the sealed file share it, and clearing a browser's data doesn't
lose it. Nothing in it is shared with the team but edits made while the drive was down, sent when it is back.

```
P2P Script Studio/        any empty folder the person picks, not one that is synced
  settings.json           the person's settings and keyboard shortcuts
  copies/                 the big files of scripts this person opened, as the team's folder had them
    Episode 03/
      assets/
        leaf-closeup.jpg/             a folder named as the file
          1765250000000-2400000.jpg   its one copy, named by the file's date (ms) and size (bytes)
      voice/
        k3f9a.webm/
          1765251000000-310000.webm
  scripts/                the scripts this person opened, laid out as in the team's folder
    Video Scripts/        the team's folder, by its name
      .studio/            people, layouts and the pages to screen against
      .kept/              what is kept of each script, and as of when
        Episode 03.json
      .edits/             what was changed here while the drive was down, until it is sent
        Episode 03.json
      Episode 03/
        script.md
        assets/           files under 64 KB
        .studio/          comments, History, branches …
```

## Picking it

Offered once, after the team's folder first opens ("Skip for now" goes on without it), and in Settings › This computer
afterwards: Choose a folder…, Change folder…, Stop using it (the files stay). It can't be the team's folder, a folder
inside it, or one that holds it. The browser remembers the pick beside the team's folder and asks for its OK the same
way: Welcome back's click asks for both, and with no Welcome back the first click in the app asks. While it hasn't
got it, the app works from the browser's storage as before and Settings shows Allow.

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

## copies/: the open script's big files (LF-1c)

While a script is open, each file of 64 KB or more that the app reads from its folder (pictures, videos, takes, files
on comments) is copied here a moment later, one at a time. From then on the app still asks the team's folder for the
file (its name, size and date, which is quick) and reads the bytes from the copy while its date and size are still
the copy's name. So only the first visit reads a big file over the network, and a changed file is never read stale:
its new date or size is another name, the old copy is removed and a new one made.

- Only the open script's files are copied: the list, the asset browser and the example copy nothing. A copy already
  made is used wherever the file is read.
- Not copied: small files (looking a copy up costs as much as reading them), `script.md`, and `.studio/`'s records,
  which the browser already keeps once read (docs/studio-folder.md). Files on comments (`.studio/files/`) are copied.
- A copy whose size isn't the file's (cut short by a closed tab) is ignored and replaced.
- Settings › This computer shows what the copies take and sets the limit (10 GB to start, 0 turns copying off and
  removes them). Over the limit, the copies made longest ago go first. Clear removes them all; nothing here is ever
  the only copy of anything.
- Nothing is ever written from here to the team's folder.

## scripts/: the scripts you opened (LF-2a)

A script opened here is kept here, and stays in step while it is open: your own saves within seconds, others' when the
app sees them. It is what opens while the drive is down (below).

- Everything in the script's folder but files of 64 KB or more (those are in `copies/`), who is editing now and the
  script list's summaries. A script never opened on this computer isn't kept (Kiva's pick, 2026-12-28).
- `.kept/<script>.json` lists each file with its date (ms) and size in the team's folder, and when all of it was last
  the same: `{ "v": 1, "when": "2026-12-28T16:52:00.000Z", "files": { "script.md": "1766940000000-2310" }, "big": {} }`.
  `big` lists the files left to `copies/`.
- A file removed from the team's folder goes from here too, and so does a script that is no longer in it.
- Clear, or a limit of 0, removes it all, but for a folder's scripts while edits to them wait to be sent. Its size isn't counted in the limit: a script's text and records are small
  beside its videos.

### While the drive is down (LF-2b, LF-2c)

When the team's folder can't be read or saved to and doesn't answer, the app works from here: the list says so, scripts
not kept here are grey, and a script says "Saved on this computer". Renaming and deleting files, joining branches,
the wiki and the Published video page wait for the drive.

- Edits are saved in the same files, and noted in `.edits/<script>.json`: the files written, the takes removed, and the
  text as it was before the first edit. `{ "v": 1, "files": ["script.md"], "gone": [], "base": { "script.md": "…" } }`
- When the drive answers again the edits are sent by themselves: text row by row, like any save; comments, versions,
  takes and new files copied. A place someone else changed too is asked about when the script is opened. The list is
  removed once all of it is there.
- This folder can't be changed in Settings while edits wait in it.
- The app closed meanwhile: they are sent the next time it opens with the drive there.

## What stays in the browser

Small pictures, History and comments already read, and unsaved typing stay in the browser's own storage (the user's
pick, 2026-12-09): it is already on the computer and faster than files, and only it can save typing as a tab closes.
