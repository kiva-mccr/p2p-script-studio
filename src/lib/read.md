# read.ts

The one way a file is read from a folder (CR-8 part 5): the shared folder, a script's folder, `.studio/`, the
example's folder in memory, or a file the person picked. `readFile(dir, name)` gives the file, `readText(dir, name)`
its text, and `fileOf(handle)` the file behind a handle already in hand (from a folder's listing, a picker, a drop).
`filesRead()` counts them since the page opened (`sensors.filesRead()` in the console).
`listing(dir)` lists a folder once (files and folders): the one way a folder is listed. Each read and listing is timed
while the sensors are on ("readFile": ending and bytes; "listFolder": entries; lib/sense.md).

## Rules and pitfalls
- Nothing else calls `.getFile()` (`tests/unit/read.test.ts` holds it; lib/memfolder.ts only defines its own).
- All three throw as the browser does when the file isn't there or can't be read. The caller decides what that
  means (`readJson` gives null, `assetFile` gives null, `readScript` tries again): don't catch here.
- `readThrough(hook)` (LF-1c) lets lib/localcopies.svelte.ts hand back a big file from its copy on this computer:
  same name, size, date and type, only the bytes come from the local disk. The hook must never throw and never
  change what a caller can see. `plainFile` is for the copier alone.
- It keeps nothing, on purpose. A kept handle does not follow a file that was removed and written again (the
  example's folder in memory makes a new one each time), and sharing a read in flight could hand a reader what was
  there before a write that finished in between. What is worth keeping is kept by what knows when it goes stale
  (lib/thumbs.md, lib/videokeep.svelte.md, lib/versioncache.md).
- It imports nothing, so anything may import it. The sensors reach it through `timeReads`, set by lib/sense.ts.
- Nothing else lists a folder with `for await` (`read.test.ts` holds it), except lib/localcopies.svelte.ts on this
  computer's own disk, like `plainFile`. A test's fake folder needs `values()` with handles that have a `name`.
- The count holds a number only: never a name or a path (lib/sense.md).
