# `src/lib/portrait.ts`

A person's picture (ME-1b, the user's Go 2026-12-12): the photo they choose in Settings › You is cut to a square and
shrunk here to a 128 px JPEG, and kept as a data: address in their file among the folder's people. `working(file)`
reads the chosen file once into a smaller upright copy in memory; `portrait(copy)` keeps its middle square,
`portrait(copy, area)` the part they placed (`screens/PlacePicture.svelte`).

- **Used by:** `screens/YouSettings.svelte`. **Tests:** `tests/e2e/you.spec.ts`.

## Rules and pitfalls

- Only the small square is kept, in the team's folder: never the photo, and nothing on GitHub or in the browser's
  storage (`who` leaves pictures out of what it keeps, lib/who.svelte.md).
- The file is read once (`working`), never again (the user, 2026-12-13: a phone's .jpg "loaded but wouldn't save").
  A file handed over by a phone or a syncing folder can stop answering after its first read, and a 50-megapixel
  photo decoded a second time beside the placing view's `<img>` is heavy. Placing and cutting use the copy
  (1,600 px at most, already upright, so EXIF can't disagree between the view and the cut).
- What a file is comes from what is inside it (file-type 22, MIT), never its name or the type the browser reports:
  phones name a HEIC `.jpg`, Windows saves a JPEG as `.jfif`. The user asked for a library and for it to "just
  resolve itself".
- An iPhone's HEIC, which no desktop browser opens, is converted to a JPEG first (heic-to 1.6, its `/csp` build:
  libheif as WebAssembly, LGPL-3.0, used as published and unchanged). 3 MB, fetched only when a HEIC is chosen.
- Both libraries are `import()`ed inside `drawn`, so neither is in the site's first file.
- `Unread` says why no picture came: `gone` (the bytes couldn't be read), `heic` (couldn't be converted), `not`.
  The screen puts each in words.
- A see-through PNG is drawn on white: JPEG has no see-through.
- About 5 KB a picture. `isPicture` (lib/people.ts) drops anything over 60,000 letters or not a JPEG, PNG or WebP
  data: address when the people are read: the file is anyone's to edit.
- Shrinking is one `drawImage`, no library: pica (1.2 MB) was looked at and is not needed for a 128 px square.
