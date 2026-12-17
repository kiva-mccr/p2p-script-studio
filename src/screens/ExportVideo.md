# `src/screens/ExportVideo.svelte`

Export > Video (SB-3): the same plan as Resolve / Premiere (collages as one picture, no markers), made into an .mp4
(`VideoMake`, lib/videomake.svelte.md, shared with Published video) and played by `VideoPreview.svelte`. Its shape is the script's (`shapeOf`); its other
settings are kept as `export-video`.

- **Used by:** `screens/Export.svelte`. **Tests:** `tests/e2e/video.spec.ts`; `tests/unit/video.test.ts`,
  `videotext.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- Rows with dialogue but no take are silent for as long as on the timeline ("Silent, as long as on the timeline"):
  then the layout is the session's own. "Left out" lays the script out again here with those rows at 0 s; silent
  rows and rows given a length by hand stay (KP-38). It once read "for their read time", untrue for those rows.
- Its cards list what their row still has to find (#227, `how.find`, on by default) from `missing`, the Editor's check
  of the folder, so a file is listed as missing only once that check has run.
- Text on the picture (EX-30): Dialogue and On screen start as the timeline's View each time Export opens (the user's
  pick, 2A) and are changed here for this export only; the subtitles are cut as Export › Subtitles' settings say
  (`export-subtitles`, read here).
- The video being made (its progress, Stop), the one made and its missing files are the session's (`session.video`):
  making carries on while another format is shown, and Stop asks `makeVideo` to cancel between frames.
- Save stays greyed while a Custom box isn't a size or rate (`videoFrame`, `videoFps`).
- A browser that can't make MP4 saves WebM and says so under the preview.
- A failure is shown in the page (role alert, with Copy details), never only noted for Copy details: FX-4, where
  `problem()` alone left Save doing nothing visible. `session.*.failed` holds it until the next Save.
