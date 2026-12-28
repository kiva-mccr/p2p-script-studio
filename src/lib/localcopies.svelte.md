# `src/lib/localcopies.svelte.ts`

Copies of the open script's big files in the folder on this computer (LF-1c, docs/local-folder.md). It is the hook
behind `lib/read.ts` (`readThrough`): every file read passes it, and a big one inside the team's folder comes back
read from its copy when there is one, or is queued for copying when its script is open. `copies` (`$state`) is what
Settings shows: files waiting, bytes taken, the limit.

- **Used by:** `lib/mirror.ts` (`watchCopies`: the team's folder and the open script; `copies`, `worthCopy`), `screens/LocalSettings.svelte`.
  **Tests:** `tests/e2e/localcopies.spec.ts`, `tests/unit/localcopies.test.ts`.

## Rules and pitfalls

- The hook never throws and never changes what a caller sees: the file handed back has the team's file's name, size,
  date and type (the script list's fingerprint and PF-12's summaries depend on the date), only its bytes are local.
- A copy is named by the file's date and size in the team's folder, in a folder named as the file: no index to keep
  or to go stale, and a changed file simply isn't found. The copy's size is checked too (a copy cut short).
- The team's folder is still asked for the file each time (`getFile`, which is the name, size and date). That is
  the price of never reading stale; skipping it for files that can't change is not done yet.
- Only the open script's files are queued (`open`, from the route): the list's fingerprint looks at every script's
  takes, and must not copy the whole drive (the user's pick: only scripts you open).
- Copying starts 2 s after a file is asked for and goes one file at a time in 4 MB pieces, so the reader that asked
  has the drive first. Tests shorten it (`copies-after`) and lower what counts as big (`copies-from`).
- It reads with `plainFile` (lib/read.ts), never `fileOf`: that would come back through the hook.
- `team.resolve(handle)` gives the file's path; a file from elsewhere (picked, dropped, the example) gives null and
  is left alone.
- The limit is `copies-limit-gb` (a setting, so it is in settings.json); tests set bytes with `copies-limit-bytes`.
