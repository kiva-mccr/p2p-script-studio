# `src/lib/portrait.ts`

A person's picture (ME-1b, the user's Go 2026-12-12): the photo they choose in Settings › You is cut to a square and
shrunk here to a 128 px JPEG, and kept as a data: address in their file among the folder's people. `portrait(photo)`
keeps the middle square; `portrait(photo, area)` the part they placed (`screens/PlacePicture.svelte`).

- **Used by:** `screens/YouSettings.svelte`. **Tests:** `tests/e2e/you.spec.ts`.

## Rules and pitfalls

- Only the small square is kept, in the team's folder: never the photo, and nothing on GitHub or in the browser's
  storage (`who` leaves pictures out of what it keeps, lib/who.svelte.md).
- `createImageBitmap` turns the photo as its EXIF says, the same way the `<img>` in the placing view shows it, so
  the placed area's pixels fit. Unseen with a real phone photo (docs/known-gaps.md).
- A file the browser can't read (HEIC from an iPhone, a PDF) throws; the screen says so in words.
- A see-through PNG is drawn on white: JPEG has no see-through.
- About 5 KB a picture. `isPicture` (lib/people.ts) drops anything over 60,000 letters or not a JPEG, PNG or WebP
  data: address when the people are read: the file is anyone's to edit.
- No library: one `drawImage`. pica (1.2 MB) was looked at and is not needed for a 128 px square.
