# `src/lib/readahead.ts`

A script read ahead while the pointer rests on it in the script list (TS-3, Kiva's pick, 2026-12-10: "Yes, after a
short rest"). `resting(read)` is the attachment on each list row: `read` runs once the pointer has stayed 150 ms
(`REST`). `readAhead(root, path)` finds the script's folders in `.studio/` (kept for the visit, lib/dirs.md) and reads
its newest History entries (kept, lib/versioncache.md), so opening it asks the drive less. On a drive at 150 ms a
call, opening went from 1.4 s to 1.0 s (script.md read once, lib/folder.md) and 0.9 s after a rest.

- **Used by:** `screens/List.svelte`. **Tests:** `tests/e2e/readahead.spec.ts`.

## Rules and pitfalls

- Only what can't go stale is read ahead: folders, and History files (written once). script.md and the change files
  are always read when the script opens, so nothing old is ever shown.
- Passing over a row reads nothing; a script read ahead isn't read again for a minute.
- It only finds the `.studio/` folders (`subpath`), never reads their records: those go through lib/records.ts
  (`records.test.ts` holds it, so not `studioFolder`).
- It never throws: a script that isn't there or can't be read is opening's to report.
