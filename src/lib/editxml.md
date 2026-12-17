# `src/lib/editxml.ts`

The storyboard timeline for DaVinci Resolve and Premiere Pro (EX-19, board 68): `plan` (what goes on V1, any
stacked tracks, A1, the markers and captions, and which media files are needed; `sections` is only for the preview's
Sections row, #254, and never reaches the XML), `toXml` (Final Cut Pro 7 XML,
"xmeml" version 5) and `toSrt` (the dialogue as captions). `EDIT` is the default settings; `editFrame` and `editFps` give the size and rate
chosen, your own (#217) included, or null while a Custom box isn't one.

- **Used by:** `screens/ExportEdit.svelte`, `screens/ExportVideo.svelte`, `screens/EditPreview.svelte`, `lib/editmedia.ts`.
  **Tests:** `tests/unit/editxml.test.ts`, `tests/e2e/editexport.spec.ts`.

## Rules and pitfalls

- The inset tracks follow the script's `layers` (AS-29b, `readLayers(script.front)`), as the preview does.
- A clip on top's edit is lib/stitched.ts `topEdit` (SW-1), as the preview's: a fitted stitch's pace comes from it.
- A collage on its own tracks (`stacked`) puts each picture in its `collageBoxes` place (lib/collage.ts): Basic
  Motion's Scale fits it in its box and Center moves it there, a fraction of the frame from its middle (down and right
  positive, from a 2007 Final Cut list post; never seen in real Resolve or Premiere).
- AS-12: a collage's places (`b.places`, lib/timeline.ts), never its pictures, set the boxes. One picture: a PNG per
  stretch between turns in any place (`stretches`, `row-N-collage-1.png`, …; one stretch keeps `row-N-collage.png`),
  each with `into`, how far into its turn each picture is, for the video export; cuts closer than a frame are one
  (two places' equal shares differ in the last digit), so no clip is empty. Stacked: a track per place, its
  pictures one after another in its box. A hold after it holds the last stretch, or each place's last picture (a
  video's last frame keeps its box).
- Timings come from `layout` (`lib/timeline.ts`), so the export matches the timeline under the script and Play.
- One XML for both apps: FCPXML is Final Cut X's (Resolve only), EDL can't carry stills. Premiere and Resolve both
  import FCP7 XML; neither app runs here, so the file was never opened in either (a known gap).
- Paths are relative (`media/<name>`), because the browser can't know where the zip will be unpacked. Both apps may
  ask once where the media is; the preview says to point at the media folder.
- A file is described in full once (`<file id>` with its name, path, rate, length and size) and referred to by id
  after; a held still is one longer clip, not two.
- Frames are counted from each clip's start and end in seconds (not by adding lengths), so rounding never drifts.
  29.97 is timebase 30 with `ntsc` TRUE, counted at 30000/1001; any rate goes through `frameRate` (lib/framing.md),
  so a typed 23.976 is timebase 24 NTSC and 12.5 is rounded to 13.
- A picture whose size is known and isn't the frame's gets a Basic Motion scale to fit; made PNGs (cards, collages,
  .svg) are drawn at the frame's size and need none. A video or take shorter than its turn ends early (a gap).
- What `plan` puts on screen at each moment is what the timeline's preview shows (lib/onscreen.ts), held every quarter
  second by tests/unit/onscreen.test.ts: a collage's videos carry their edits (`clips`), a video whose start an
  earlier row's clip covered shows from where the preview has it (`into`), and an edit fitted to its row gets its turn
  (`turnOf`), as in the preview. Kiva saw the MP4 differ from the timeline on both (2026-12-14).
- In the XML a covered clip's `<in>` is how far it has played (backwards: its `<out>` is the cut's end less that), and
  `<out>` is always `<in>` plus its length at its speed. One that ended under the clip before is left out (a gap; the
  MP4 holds its last frame there), never an empty clip.
- SB-20: a clip running on is one item as long as the video; what it covers starts after it (a row's pictures, a
  hold's last frame, a placeholder's card), and a row wholly covered adds nothing. A wait (`clip` on a hold) lengthens
  the video's item. The takes, captions and markers keep their rows' times.
- A card's `find` (#227) comes only when `plan` is given `toFind` (the video export); Resolve / Premiere's cards have
  none. A card with nothing to find has no `find` key, so its file name and dedupe are as before.
- Media names are the files' own names, made unique ("leaf-2.jpg") when two paths share one.
- An edited video (AS-5) is one file with the edit on its `Item`: the cut's start is `<in>`, a speed or reverse a
  Time Remap filter, a crop a Crop filter. A flattened crop has no counterpart: it is cropped to its corners' box and
  a marker gives the corners for a corner pin. Neither app was seen opening these here.
- A picture's turn and crop (AS-6) go in drawn: `{ kind: 'png', path, edit }`, named `name-edited.png`, never a Crop
  filter (a turn has none, and a flattened picture needs a corner pin); the clip is a plain still. A collage's
  `edits` carry its pictures' (only when one has one, so an unedited collage's source is as before).
- AS-22: the inset track is the top track of `video` (and `insets`, for the MP4), each item with its corner's `box` (`insetBox`), so the XML scales and moves it as a stacked collage's picture. Its stretches are cut where the preview's clip of the moment changes; a clip that comes back carries `into`. `plan` needs `clip` (the videos' lengths) for an inset that lasts its own length: both export screens pass `clipSeconds`.
- AS-25: `insets` is a list of tracks, one for each place in use (`placeOrder`, bottom to top), each cut as the one track was; they are the top tracks of `video` in that order.
