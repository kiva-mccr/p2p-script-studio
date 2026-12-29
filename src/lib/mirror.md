# `src/lib/mirror.ts`

The scripts opened on this computer, kept in its own folder (LF-2a, docs/local-folder.md): `scripts/<team folder>/<script>/`
laid out as in the team's folder, with the text, comments, History, take notes and small files. It is what opens
while the drive is down (`keptOf`, lib/awayfolder.ts). `watchKept` is told the team's folder and the open script; `bring` brings one folder in step.

- **Used by:** `App.svelte` (`watchKept`), `lib/session.svelte.ts` (`looked`), `screens/LocalSettings.svelte`
  (`clearMirror`). **Tests:** `tests/unit/mirror.test.ts`, `tests/e2e/mirror.spec.ts`.

## Rules and pitfalls

- It only reads the team's folder, and never fails a reader: a drive that goes ends the look, and nothing is removed.
- When it looks: at opening and after a take or a file (`full`: every file's date), after any other write of this tab
  (`heard`, lib/news.ts) and after a look for others' changes (`looked`): only `.studio/` and the script's own top
  files, so `assets/` and `voice/` aren't listed on each save. At most every 5 s (`mirror-after`), one script at a time.
- What is kept is listed in `.kept/<script>.json` with each file's date and size in the team's folder: the copy's own
  date is this computer's. A file here that isn't on that list is never removed (LF-2c: it is an edit not sent yet).
- A `.studio/` file is written once, so a name on the list is never read again; one that is empty or isn't whole JSON
  yet is left for next time, or the half would be kept for good.
- Big files (64 KB and over) are left to lib/localcopies.svelte.ts and only noted (`big`). `script.md`, other `.md`
  files at the top and `.studio/` records are kept whatever their size.
- `when` moves on only when a full look read everything: it is what the app says the copy is up to date as of. The open
  script gets a full look every 2 minutes, so others' new pictures and takes come too. One that missed something (a
  record still being written as the script opened) is made again after a second, then 2, 4… up to those 2 minutes:
  before, the copy counted as never up to date for 2 minutes (drivedown.spec failed on it once in CI, 2026-12-29).
- What is about to be copied is written down first, with '' for its date: a copy cut short by a closed tab would
  otherwise look like an edit made here (found by the fresh-eyes review). '' means the file may not be here.
- Two folders of one name (two teams' "Video Scripts") are told apart by this browser's memory of the handle
  (`kept:<name>`); another browser on this computer takes the name as it finds it. A drive's top folder has no name a
  folder can have, so it is "Drive".
- A limit of 0 GB in Settings keeps nothing, and Clear removes these too. The size shown there is the big files' only.
- A script with edits not sent yet (lib/journal.ts) is left alone: not copied over, not pruned, not cleared. Nor is
  anything copied while a tab works from here (`AWAY`), asked before each file: a look begun before the drive went could
  still be going. `sentFrom` drops the change files made here and has everything copied again.
- One job at a time across this browser's tabs (`navigator.locks`): each would write the list without the other's files.
  The lock is taken only after the drive answered, and Clear takes it over after 5 s, so a drive that hangs can't hold it.
