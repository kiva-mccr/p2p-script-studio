# `src/screens/Preview.svelte`

One file's preview (AP-19, mock-up 41), made by `lib/preview.ts`: a picture (also a TIFF), a PDF's or Word file's (EX-32) page 1 with
"Page 1 of N" (a PowerPoint: "Slide 1 of N"; a web page: its picture), a video with ▶ and its length that plays in place with the site's plain player bar under it, a sound's player bar
(`PlayerBar` with its waveform, Kiva's pick 2026-12-19), or the first lines of a text file (or a Word file that can't be drawn) under its kind.

- **Used by:** `screens/FilesCell.svelte`, `Attached.svelte`, `FilePreviews.svelte` (Review, History). **Tests:** `tests/e2e/previews.spec.ts`, `attach.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- `small` (RM-1, Write's rows): tiles 72 px tall and at most 128 wide (two fit side by side in Write's column at 1280 px). The sizes in its styles come from `--tile-h` and
  `--tile-w` (120 and 213 px unset), so the screen that passes `small` also sets both (FilesCell's `.files`).

- At most 120 px tall, like the image thumbnails before it.
- A video shows its still (an `<img>`, AP-39) until ▶; only then is the `<video>` made, playing, with the player bar under the 213 px picture (PX-2, loaded with the first one like a sound's). A
  `<video>` per row kept a decoder each and made long scripts slow.
- Video from MediaRecorder (webm) often has no length (Infinity): the length badge is then left out.
- onFail is only for video and sound that won't play; a picture that won't draw just hides itself.
- A video or sound playing claims the one sound (`claimMedia`, AU-13): the script pauses, and playing the script pauses it.
- An edited video (AS-5, `edit`) plays through `MediaPlayer` in a 213 × 120 box, with no browser controls (a click
  pauses), its badges at the bottom and its edited length.
- A picture's turn and crop (AS-6, `edit` for a picture) are drawn by CSS: its small copy placed through
  `cropTransform(sourceCrop(edit))` in a box of the part's shape, at most 120 px tall and 213 px wide (an edited video's tile), with its badges.
  The small copy is at most 240 px tall, so a small part of a large photo is soft on the tile (the timeline is sharp).
- A splat (GS-1) is drawn from `edit.view` by `SplatStill` at 213 × 120, with a 3D tag.
- A splat with a camera move (GS-2) is tagged "3D · moves"; the tile shows its start view.
- A sound's box is a fixed 38 px high: the player bar comes a moment later (fetched with the first sound), and the row
  shouldn't grow under it.
