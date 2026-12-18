# `src/screens/ThumbnailPick.svelte`

The window that chooses the published video's thumbnail (YT-1): the pictures in the script's Images & files, each a
button; "No thumbnail" takes the choice away.

- **Used by:** `screens/ExportPublished.svelte`. **Tests:** `tests/e2e/published.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Only files in the script's folder that a browser shows as a picture (`fileKind` 'image', lib/filekinds.ts); no upload from here.
- A `<Window>` (CR-8); the file names are the person's: `data-hide`.
