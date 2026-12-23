# `src/lib/editmedia.ts`

Makes the Resolve / Premiere .zip (EX-19): `editZip` reads each media file the plan needs, copies pictures and
videos as they are, draws .svg pictures, cards and collages as PNGs at the frame's size, a video's last frame for a
hold, turns takes into WAV, measures them for the XML, and zips the .xml (and .srt) with them and "How to open.txt" (`howToOpen`, KP-67).

- **Used by:** `screens/ExportEdit.svelte`, `lib/video.ts` (drawing). **Tests:** `tests/e2e/editexport.spec.ts`.

## Rules and pitfalls

- Media are made eight at a time (PF-10, `lib/atonce.ts`): reads overlap, the zip keeps the plan's order, and a file
  that fails is only `missing`. Eight decoded camera photos at once is the memory peak.
- Takes are decoded and `cleaned` (crop and gain, AU-4) like the voice-over export, at 48 kHz mono.
- A file that can't be read is left out and named in `missing`; its clip stays in the XML, so the editor sees it
  offline rather than losing its place.
- Videos are measured with a `<video>` element; one the browser can't play (test Chromium has no H.264) is still
  copied, without its size or length, and a hold after it can't get its last frame (left out, as above).
- Object URLs are freed after use (images once loaded, videos once drawn or measured).
- `collage` lays the pictures out by `collageBoxes` (lib/collage.ts): four in a 2×2 grid, else stacked one above the
  other in an upright frame (SB-3), side by side in a wide one. The
  drawing helpers (`fit`, `card`, `collage`, `picture`) are shared with the video export (lib/video.ts).
- Cards use the page's font at 1/16 of the frame's short side, at most eight lines; what's still to find (#227)
  under them in grey at 0.6 of that, at most four lines, the whole block centred.
- `picture` takes a video's edit (AS-5): its first or last frame as edited (the cut, backwards), cropped as a canvas;
  a hold's last frame (`last`) carries the edit, so an edited and an unedited hold are two files.
- RL-1: `picture` decodes a video's frame with Mediabunny (`frameAt`, lib/frames.md) and returns it as a canvas; the
  moment is `moment` (the edit's first or last frame, else 0.01 s or 0.05 s before the end).
- PB-7b (the fallback, when WebCodecs can't decode): `picture` returns a video only once its sought frame can really be drawn (`frameThere`, lib/preview.ts); right
  after `seeked` a busy page could draw a blank. Tested by editexport.spec with `slowFrames`.
- `picture` draws an image's turn and crop too (AS-6, `picturePart`): the video export, a collage, and an edited
  picture's PNG for the zip (on black, as the timeline shows it; an .svg's PNG stays on white).
- A splat (GS-1) is drawn by `picture` from its view (`splatPicture`, lib/splat.ts), 16:9 within `most`; in the
  Resolve zip it goes in as a PNG of that view (editxml's `-edited.png`), never the .spz itself.
- DR-3b: `picture`'s last argument `clear` keeps a see-through video's frame see-through (only the video export's
  stills ask, lib/reel.ts).
