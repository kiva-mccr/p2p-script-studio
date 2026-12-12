# `src/screens/Thumbnail.svelte`

A picture from a script's own files, filling its box (YT-1): the published video's thumbnail, wherever it shows.

- **Used by:** `screens/ExportPublished.svelte`, `ThumbnailPick.svelte`, `List.svelte`. **Tests:** `tests/e2e/published.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Never loaded from another site: only a path in the script's folder (`assetFile`).
- `small` takes this browser's kept small copy (PF-21, lib/thumbs.md); without it the file itself is read, for the
  one large preview.
- The blob URL is revoked when the path changes or the picture goes.
