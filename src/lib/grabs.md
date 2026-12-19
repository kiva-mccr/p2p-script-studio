# `src/lib/grabs.ts`

What can be grabbed on the big preview and what a drop writes (clip unification step 7, AS-30d): `pickedCollage` (the
collage row picked, while the preview shows it), `grabsOf` (the boxes, back to front) and `movePlace` (a clip on top's
place moved: every clip in it and its line in the layers).

- **Used by:** `screens/Timeline.svelte`. **Tests:** `tests/e2e/collage.spec.ts`, `tests/e2e/inset.spec.ts`.

## Rules and pitfalls

- Keys: a clip on top's place key (`placeKey`), `place:<n>` for a collage place. A place outlined from the tracks with
  nothing on show (an empty line, AS-29b) is grabbable too; a clip's place is grabbable only while that clip is on
  show. Kiva 2026-12-19: a clip picked in the tracks loses its handles and its outline (Timeline's `outlined`) while
  the playhead is outside its time, and gets them back when the playhead returns; pointing at it still outlines it.
- `movePlace` refuses (null) a drop onto another place, which would join two lines; Timeline says so in a notice.
- Collage boxes are drawn as the picture shows in its cell (`frameCell`), so a strip of the app's own layout becomes a
  box of the frame's shape once dragged, the picture not moving.
