# `src/lib/fileinfo.ts`

A file's facts for the List view (AS-16c): its size, its pixels and its length, and `bytesText` for the size.

- **Used by:** `screens/SharedFiles.svelte`, `screens/FileList.svelte`. **Tests:** `tests/unit/fileinfo.test.ts`,
  `tests/e2e/shared.spec.ts`.

## Rules and pitfalls

- Libraries, not our own parsing (Kiva, 2026-12-13: "make sure we are using libraries"): image-size (MIT) reads a
  picture's header, Mediabunny (already in) a video's or a sound's container. Neither decodes the picture or video.
- A length is the container's own (`getDurationFromMetadata`); only without one is it worked out
  (`computeDuration`, which can read a whole MP3 or a WebM without cues: slow on the network drive).
- A picture's first 256 KB is read; only when its size isn't there (a big EXIF block) is the whole file read, and
  never past 40 MB.
- A photo turned by its EXIF orientation (5 to 8) is said as it shows, wide and high swapped, as browsers draw it.
- Nothing here throws: a file that isn't what its name says gives only its size. Kept per file version
  (name, size, date) while the app is open.
