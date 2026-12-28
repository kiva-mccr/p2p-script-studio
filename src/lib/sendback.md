# `src/lib/sendback.ts`

The drive is back (LF-2c): each script's edits (lib/journal.ts) go to the team's folder. `sendBack` hands back, for
each script, how many edits went, whether a place must be picked, and why it couldn't be sent.

- **Used by:** `lib/drive.svelte.ts` (fetched when the drive goes). **Tests:** `tests/unit/awayfolder.test.ts`,
  `tests/e2e/drivedown.spec.ts`.

## Rules and pitfalls

- script.md from here never replaces the drive's, and change files from here are never copied there: one over a minute
  older than script.md is taken to be in it already, so it would be dropped where it matters. The text goes the way
  unsaved typing does instead (`Backup`, `unsentKey` in lib/saving.svelte.ts): folded in row by row, saved now, with its
  History entry.
- The same place changed by two people is never picked here. The whole text waits in this browser
  under a key of its own (`unsent:`) until the script is opened, which asks. The versions made here are in History by then, so the words are there too.
- It must be safe to run twice: a file with the same bytes is there already, one of a
  person's own records that differs was cut short on its way and is written again, a take's note that can't be read is no
  take, a new branch's text once sent is the base of what is added to it, and a script's own folder has no script.md until it is whole. The list of edits goes last.
- "Not there" is asked by listing a folder, never by looking a name up: on a drive that is gone both say NotFoundError,
  and a script would be taken for deleted and written again.
- A script made here, or deleted from the team's folder meanwhile, goes whole (under the next free name if taken).
- Names are compared without capitals (`sameName`): Windows would open "leaf" for "Leaf" and write over it.
- `beat` at every step: after 5 minutes with none the sending is given up on, and what was waiting stops at its next step.
- Takes: the newest recording of a row stays, as with the drive up. A take removed here goes from there only if it is
  still the one that was removed.
- One script that can't be sent doesn't hold up the others; its edits stay noted and are tried when the app next opens.
