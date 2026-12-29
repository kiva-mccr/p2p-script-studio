# `src/lib/published.ts`

The published video (YT-1): `video.md` beside script.md (docs/script-format.md) holds the video's title, description,
link and thumbnail, with when it was published and in which branch. `parseVideo`/`videoText` read and write it,
`readVideo`/`saveVideo` do so in a folder, `webLink` says whether a link may be opened, and `chapterLines`,
`creditLines`, `withLines` make what "Add chapters from the sections" and "Add the credits" put in the description.

- **Used by:** `lib/videopage.svelte.ts`, `screens/Export.svelte`, `ExportPublished.svelte`, `History.svelte`,
  `lib/statusage.ts`. **Tests:** `tests/unit/published.test.ts`, `tests/e2e/published.spec.ts`.

## Rules and pitfalls

- Nothing is sent to a video site or fetched from one, and no site is named anywhere in the app (Kiva, 2026-12-10):
  the link can be any http(s) link. A link reaches an `href` only through `webLink` (SE-3).
- video.md is every branch's (it is in the script's own folder, never a branch's working copy).
- It is written whole, not written once like `.studio/`: `saveVideo` reads it first and keeps anyone else's change to
  a field you didn't touch (`mergeVideo`). A file that can't be read is an error, never an empty page to write over.
- Front matter lines this copy doesn't know are kept (`more`), as script.md's are.
- A value that starts and ends with the same quote is written inside another pair, or `frontValue` would drop them.
- Whether the script is published is its `status` in script.md and History's "Published" entry; `published` here is
  the date the list and the top bar show.
- `videoNow` is `readVideo` for anyone about to write: "not there" is checked by listing the folder, which fails when the
  drive is gone (KP-119). `readVideo` alone is for showing.
