# `scripts/bigexample/diskfolder.ts`

A folder on disk with the part of the File System Access API the app's functions use (as `lib/memfolder.ts`), so
`build.test.ts` can write the big example's `.studio/` in Node.

## Rules and pitfalls

- A handle method the app's functions start using must be added here, or the build fails with "is not a function".
- `createWritable` writes the file only on `close()`, as the browser does, and starts from an empty file unless
  `keepExistingData` is set, as the browser does too. It once kept the old bytes: a shorter text written over a
  longer one kept the longer one's end (KP-22, the Shorter cut branch held row 19 twice and blanked Write).
- `build.test.ts` checks that every script.md it wrote reads back as written, with no row id twice.
