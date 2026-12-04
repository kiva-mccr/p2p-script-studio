# `src/lib/samefile.ts`

No duplicate files (AS-4, the user, 2026-12-04; scope picked: new files only, ones already in assets/ stay):
`findSame` finds the file in a folder that is the same as one being added, by its bytes, or for JPEG and PNG by the
picture with its metadata left out (`jpegPicture`, `pngPicture`).

- **Used by:** `lib/folder.ts` (`addAsset`). **Tests:** `tests/unit/samefile.test.ts`, `tests/e2e/samefile.spec.ts`.

## Rules and pitfalls

- Only files of the same extension (jpg and jpeg are one) are looked at, and only of the same size, or within 1 MB
  for pictures: a folder of big videos costs one listing and no reads unless a size matches exactly.
- Same bytes are compared 4 MB at a time and stop at the first difference.
- JPEG: APP1 to APP15 (EXIF, XMP, ICC) and COM segments are left out; APP0 (JFIF) and everything from the scan on are
  kept. PNG: tEXt, zTXt, iTXt, eXIf and tIME chunks are left out. A picture edited at all (cropped, re-saved) is a
  new file, as it should be.
- A row that already has the file gets nothing new; nothing tells the person, as in the agreed pick ("they shouldn't
  be added at all").
