# `src/lib/preview.ts`

What preview a file gets (AP-19, mock-up 41), and making it: a blob URL for pictures, video and sound; a PNG of a
TIFF (UTIF) or of a PDF's page 1 (pdf.js) or a Word file's (docx-preview in the locked box, EX-32, lib/wordpage.md)
with its page count; the first 3 lines of a text file, or of a Word file that can't be drawn. (The chip's kind name, `kindName`, is in lib/filekinds.ts; lengths are written by `clock`, lib/time.ts.)

- **Used by:** `screens/Preview.svelte`, `lib/clipmedia.ts` and `lib/editmedia.ts` (`onFrame`, `frameThere`, for the fallback), `FilesCell.svelte`, `Attached.svelte`, `Assets.svelte`.
  **Tests:** `tests/unit/preview.test.ts`, `tests/e2e/previews.spec.ts`.

## Rules and pitfalls

- pdf.js (about 1.7 MB with its worker) and UTIF (about 80 KB) are imported dynamically, so they are fetched only
  when a PDF or TIFF is shown, never on the app's first load.
- A .docx is unzipped by fflate (MIT, AR-15), imported only then; only the wanted file is unpacked, and its CRC is
  checked.
- Text files: only the first 16 KB is read.
- The kind comes from lib/filekinds.ts (FT-1); a name it doesn't know (none, or `.dat`) is looked at inside with
  file-type, so a JPEG called `photo` still gets its picture.
- Anything that fails (a damaged file, a .pdf that isn't one) gives null: no preview, never an error.
- The caller revokes each preview's URL (`revokePreview`) when done; a video's still too. A preview made with a `key`
  is made once and shared by every view (lib/madepics.md, Kiva 2026-12-21): `revokePreview` leaves it, and nothing may
  `URL.revokeObjectURL` its URLs directly.
- AP-39: pictures and TIFFs bigger than 240 × 640 px become a small WebP copy (`shrink`); SVG and GIF stay as they
  are. A video becomes a still from 0.1 s plus its length (`videoStill`, 15 s at most); the file's URL is kept for ▶.
  One the browser can't decode gives null. Camera photos shown as themselves made scrolling crawl.
- AS-14a: the still is made in the frames worker (`stillAt`, lib/frames.md) 640 px wide and only shrunk on the page:
  drawing a whole frame (4K too) on the page for each video froze Reuse a file's first look 127 times slowed 4×.
- RL-1: the still is decoded by Mediabunny (now `stillAt`, lib/frames.md), the length read with it; the `<video>` below
  (and `onFrame`) only when WebCodecs can't decode the file.
- (The fallback) On a busy page `seeked` can come before the sought frame is there, and createImageBitmap then calls the video "not
  usable": a video got only its chip (clipedit and previews e2e tests, about 1 run in 8 under load, 2026-12-10). The
  still then waits for the next frame shown (`onFrame`, `requestVideoFrameCallback`) and is taken again. Waiting
  for a frame every time hung instead: the sought frame had often been shown before `seeked`, and none came after.
- `onFrame` and `frameThere` are shared: the filmstrip (lib/clipmedia.ts) and a video's frame in exports
  (lib/editmedia.ts `picture`) wait the same way (PB-7b, tested with `slowFrames` in tests/e2e/folder.ts).
- PB-9: a video's still (and its length) is kept with a `key` as a picture's small copy is, and `warmThumbs` makes
  them too: each took 1.4 to 1.9 s on Kiva's computer, every time the timeline opened. `url` is still the file's own.
- PF-21: given a `key` (`thumbKey`: script folder name and path), a picture's or TIFF's small copy is kept in this
  browser (lib/thumbs.ts) and the next preview is made from it without reading the file; a kept copy doesn't wait its
  `turn`. A picture small already is shown as itself and not kept. `warmThumbs` makes an open script's copies in the
  background, one at a time (Editor, stopped when the script is left).
- At most two previews are made at a time (`turn`): many rows coming near at once held up the page for a second.
  A PowerPoint or web page (drawn in the locked box, up to 20 s) has a lane of its own, one at a time (KP-98): in the
  shared turns a few of them stalled every other thumbnail, Write's included.
- `UTIF` has no types: the few used are declared in `src/globals.d.ts`.
- In the sealed app pdf.js's worker is made from a blob: URL (`workerPort`): its file is a data: URL there, which the sealed policy won't run as a script (seen 2026-11-19).
- A splat (GS-1) is `{ kind: 'splat', url }`, the file's own URL: its picture depends on the row's view, so
  screens/SplatStill.svelte draws it; nothing is kept in thumbs for it.
- A `.ply` is a splat only if its header names a splat's parts (`scale_0`, `f_dc_0`, `packed_position`): a 3D model's
  or a point cloud's keeps its chip (`splatPly`, fresh-eyes review). The timeline still lists it (by its name) and
  shows nothing for it.
- EX-32: a Word file's page 1 is kept twice in lib/thumbs.ts: the preview's small copy under its `key` (with
  `pages`), and a big one under `word page:<name>` for the big view (`bigWordPage`), so page 1 shows there at once.
  Only a file whose preview was made gets one: the big view makes it when it isn't kept. `warmThumbs` skips Word
  files (each is a box of its own, too heavy for the background).
- A first Word preview takes a second or two (the box, the library, the picture) and shows nothing until then; after
  that it comes from the kept copy.
- AS-38b: a PowerPoint (`slides`, "Slide 1 of N") and a web page (`page`) are drawn in the locked box by
  lib/boxpicture.ts, fetched only then; their small copy is kept like a Word page's. A PowerPoint the reader can't
  draw shows the picture PowerPoint saved inside it, if any.
- AS-38c: a `tif` kind that isn't a TIFF (HEIC, Photoshop) gets its copy from lib/madecopy.ts, fetched only then. A
  slide count of 0 means not known (a Keynote's or a saved picture alone): "Slide 1" with no "of N".
- KP-97: a preview that came back empty reads one byte of the file: if that fails (the network drive, a file being
  saved) it throws inside, so the shared store forgets it and the next ask reads again; `makePreview` itself still
  answers null, never throws. Not the error's name: a picture's decoder says "could not be decoded" for an unreadable
  file too (seen in Chromium).
  A file that has no preview (damaged, not really its kind, a box that gave up) answers null and is kept so: made again
  on every view, a damaged deck held the box's lane 20 s each time (the fix's own review).
