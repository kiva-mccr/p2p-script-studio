# `scripts/bigexample/diskfolder.ts`

A folder on disk with the part of the File System Access API the app's functions use (as `lib/memfolder.ts`), so
`build.test.ts` can write the big example's `.studio/` in Node.

## Rules and pitfalls

- A handle method the app's functions start using must be added here, or the build fails with "is not a function".
- `createWritable` writes the file only on `close()`, as the browser does.
