---
paths:
  - "src/**"
  - "docs/studio-folder.md"
  - "docs/local-folder.md"
---
# The shared folder, `.studio/` and this computer's folder

Rules for reading and writing files, and for names kept in the browser. Learnt from earlier steps: add a rule here when a step teaches one, and a test for it when a
look at the files can hold it (`tests/unit/rules.test.ts`).

- Shared helpers (CU-1): write a file with `writeText`/`writeFile` and name new files and ids with `randomId`
  (lib/files.ts), keep records in `.studio/<name>` on a `shelf` (lib/records.ts; byte for byte, `studiofolder.test.ts`), name copies with `freeName` (lib/folder.ts).
  `noUnusedLocals` is on: an unused import or variable fails `npm run check`. A wait that tests shorten through
  localStorage is read with `knob(key, real)` (lib/knobs.ts, CU-2).
- The app's name and slug come from `src/appname.ts` (AP-70): never write "Script Studio", a sealed file name or an
  IndexedDB name out; use `APP_NAME`, `SEALED_FILE` (lib/sealedfile.ts) or `dbName('…')`.
- A file is read from a folder through lib/read.ts (CR-8 part 5): `readFile(dir, name)`, `readText`, or `fileOf(handle)`
  for a handle in hand; never `.getFile()` elsewhere (`read.test.ts` holds it). It keeps nothing, on purpose (lib/read.md).
- A folder is listed through `listing(dir)` in lib/read.ts (AR-11a), never `for await` over `keys()`, `values()` or
  `entries()` elsewhere (`read.test.ts` holds it), so every listing is timed.
- The folder on this computer (LF-1, docs/local-folder.md, lib/localfolder.svelte.md) is optional: nothing may wait on
  it or fail without it. A new setting kept with `keep` goes in `SETTINGS` (lib/localsettings.ts) unless it names a
  script or belongs to one browser. e2e specs start with its offer skipped (`local-folder` in playwright.config.ts).
  Big files of the open script are read from copies there (LF-1c, lib/localcopies.svelte.md), through `lib/read.ts`'s
  hook: a file read any other way gets no copy, and the hook must hand back the team's name, size and date.
- A branch's working copy (HI-4c, lib/branches.md) is a script folder in small: saving takes `file.work` for the text,
  change files and "… is editing", and `file.dir` for everything shared (History, comments, takes, assets). A new
  thing that is per branch reads `work`; never a second way of saving.
- People can change their name (ME-1, lib/renamed.md): a record keeps the name written that day, and its reader hands
  it to the screens through `asNow(record, 'who')`. A new kind of record with a person's name in it does the same in
  its list function (`once` for names deeper in it); what is cached or packed is the record as read from the file. A
  new file written about an old record (a branch closed, a note ticked) may carry today's names: it is today's.
- A person's file on its way into the folder goes through `usable` (FT-2, lib/usable.md; the user, 2026-12-13: "use
  the original assets when possible, but when not possible things need to be universal and simple"): the original,
  untouched, when the browser shows it; a JPEG for a HEIC. A new place that writes a chosen, dropped or pasted file
  calls it, one file at a time; never a converter of its own, never a change to a file browsers show, and never
  inside a function that also copies files already in the folder (`addAsset`, `addWikiFile`).
