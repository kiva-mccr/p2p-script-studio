# `scripts/bigexample/` (BX-1)

The big example: one long episode, "Where Does the Rain Go?" (31 rows, the water cycle told as one drop's journey), that uses every feature at once with real
NASA footage, for finding bugs in playback and the export. It is never in the repo or the app: `build.sh` makes
`big-example.zip`, and the "Big example" workflow publishes it as a release (tag `big-example-<tree hash>`) when
anything here changes on main. People download it, unzip it and open the **Water Cycle** folder.

`build.sh` runs, in order: `media.ts` (footage and photos, `media.md`), `made.py` (the handout, notes and slides),
`splats.py` (the two 3D captures, BX-18b: a ball wrapped in NASA's Cloudy Earth map and a water molecule, written as
Gaussian splats), `scenes.py` (the title, the loop and the end card, drawn with Manim, MIT, a build tool only: nothing
of it is in the app),
`takes.py` (one take per row, Kokoro 1.0 int8 as for the small example; the model's SHA-256 is checked), `words.ts`
(each take heard by the app's pinned Whisper, its words kept in its JSON, PB-16: `words.md`), then
`build.test.ts` through `vitest.config.ts`, which copies everything into the folder and writes `.studio/` through
the app's own functions on a folder on disk (`diskfolder.ts`). `episode/` holds the text: script, plan, wiki, drawings.
Beside it sits the small example's episode, "How Photosynthesis Works", with its template (BX-12): its files come
from `docs/example/`, and its History, comments and visits are written by the app's own `fillScripts`
(`src/lib/example.ts`), so the folder holds two scripts for trying Reuse a file, the script list and Find across them.

## Rules and pitfalls

- The old maps episode (BX-23, Kiva's Go 2026-12-19; Kiva allowed www.loc.gov and tile.loc.gov on 2026-12-20): `maps/`
  holds "Who Drew the First Map of the World?" (16 rows, approved), its plan and twelve sources, one per Library of
  Congress record, their quotes copied from the records' own text on 2026-12-20. `maps.py` fetches thirteen scans from
  the Library's image server at a set width (and stops the build if one doesn't come whole), and makes the timeline
  PDF and the scan notes (Word). Nothing is said that a record doesn't say: change a date or a "first" only with the
  record open. `oldMaps` in `build.test.ts` throws if a picture loses its credit, a year its citation, or a count
  falls. Learnt: the app writes a collage as `place shares: a, place shares: b` (`layout three columns, ` in front
  for three), and the test prints the app's own line when ours differs; the same file twice in one row's Files broke
  the page (duplicate key), so a picture shown as drawn and then turned needs two rows; Wikimedia Commons still
  answers this container with 429.

- One-Minute Sky (BX-22, Kiva's Go 2026-12-19): `sky/` holds a template and five upright Shorts started from it, each
  at a different stage (1 published with `video.md`, 2 in review, 3 sent back, 4 half written, 5 archived), and six
  real NASA Science pages as sources, their quotes copied on 2026-12-20. `sky.py` draws everything (18 Manim scenes at
  720 x 1280, the logo and the thumbnail with Pillow); the intro, the outro and the logo are copied into every script,
  as Reuse a file does. `takes.py` and `words.ts` run for 1 to 3 only, each with the time its takes were made (before
  its send); 3's row 6 is in OLDER, so it shows Outdated after the send back. `skySeries` in `build.test.ts` writes
  the folders and throws if a status, a shared file, a take or a stitched word goes. Learnt: a clip on top's box keeps
  the frame's shape, so the logo is upright too (a square one got black bars); a picture on top lasts 3 s unless it
  is stitched (`for 3 s from row start to row end`); Whisper hears "day side" as "dayside", so stitch to another word;
  a loop whose first frame is empty (a new Moon) looks like a broken tile.

- The π lesson (BX-21, Kiva's Go 2026-12-19: more examples, each one kind of work in depth): `pi/` holds its script,
  plan and wiki page ("Pi by hand", two calculators, one real source); `pi.py` makes every picture (six Manim
  animations, two that end where they start so `repeats` is seamless, and two pencil sketches drawn with Pillow, not
  saved from Sketch); `takes.py` and `words.ts` run a second time on `pi/script.md` into `<work>/pi/voice` (Leo is
  bm_george, Maya af_sarah); `piLesson` in `build.test.ts` writes the folder and throws if a count falls. A clip on
  top is stitched to a word as Whisper heard it ("NASA" was heard as "NASA's", so row 11 stitches to "spacecraft"):
  after rewording a row, read its take's JSON before naming a word. A row with nothing in Files shows its On screen
  text on the timeline, raw LaTeX and all: give an equation's row a picture.

- Review, plugins and the Short (BX-18c): `made.py` also writes `review/` beside `assets/` (a drawn picture per
  person, two frames with a reviewer's drawing, named as the app names a frame); `plugins/` here is copied whole
  (two small plugins made for the example, and Sketch: the 3.9 MB build Kiva tried, rebuilt for DR-3a's two menus and frames on 2026-12-23, in the repo since Kiva's "Yes" of 2026-12-19, its SHA-256 held by `build.test.ts`; its source is in the project's files, `drawing-plugin/source`); `short/` is the upright, published Short. Its
  rows must say word for word what the episode's rows with the same ids say, because their takes are copied
  (`build.test.ts` throws otherwise), and it takes no row whose take is outdated on purpose (row 5). `vitest.config.ts`
  carries Svelte's plugin since lessons were saved here: without it, a `.svelte.ts` file the app's code imports fails
  with "$state is not defined". The photosynthesis episode brings a third lesson into the wiki's Lessons folder.

- Moving graphics and 3D (BX-18b, Kiva 2026-12-19: "WE CAN USE MANIM??"): Manim needs Cairo, Pango and a named font
  on the machine (the workflow installs `libpango1.0-dev libcairo2-dev pkg-config fonts-dejavu-core`; without the
  font's name Pango draws a serif). Each scene opens with something already drawn: a row's tile shows a clip's first
  frame, and an empty card looked broken. They are WebM (VP9), so the test browser plays them. The app shows a
  splat as its file is written (y up, z towards the camera, no flip): the globe is written that way, the molecule on
  its side on purpose, so its row carries `upright x 90°`. The map is a Mollweide ellipse: `splats.py` solves it per
  point. Two photos are saved on their sides by `media.ts` (`transpose`) and turned back in their rows.

- Sourced (BX-18, Kiva 2026-12-19: "I don't see enough citations... a good video that uses every feature and more
  than once"): every figure said or shown carries a citation, every NASA picture a credit, and `build.test.ts`
  (`sourced`) throws if a row says a figure and cites nothing, if a cited key has no file in `episode/wiki/sources/`,
  or if the counts fall. Each source's quote (`> …`) was copied from its page on 2026-12-19 (USGS Water Science
  School, NASA, NOAA's Harvey report): change a figure in the script only with its page open, and reword or drop one
  that no page backs (row 6's "thousand cubic kilometres a day" went that way; the History tells that story). Row 8
  is left uncited on purpose, with a "Needs a source" flag.
- `episode/script.md` is the newest version; the History is read backwards from it (`noCites`, `swap`, `savesBefore`).
  A row with nothing said (4, 17, 18) gets no take: `takes.py` skips it and `clipsInView` gives it its `lasts` or 3 s.
  A clip that `repeats` (row 13) is let through the stand-still check.
- New Timeline lines are checked against the app: `changeChoices(row, () => {})` must read every part (nothing left
  in `rest`). Corners are `place on top left small` / `place on bottom right small`; `place on top:` alone is bottom
  right, medium; a clip stitched to another names it by its whole path (`end of assets/raindrop.mp4`).

- Since BX-13b (2026-12-17) it shows the clip features too: row 3 and row 10 in the "big and two small" layout (row 3's
  big place turns from the sea to the river on "land"), row 4's clip sped to fit its row (`fit row`), clips on top on
  rows 5 and 11 (row 11's two overlap, ordered by the front matter's `layers`), and row 16's second photo cropped to the
  eye. `build.test.ts` throws if one of these goes. Their Timeline lines are the words the app itself writes: a
  hand-typed `layout x` without `place shares` is a sequence, not a collage.
- "Ask an expert" (BX-14, 2026-12-18), rows 19 to 23: Ana asks two made-up experts, Rhea and Owen, each with a
  credit, a short name (`as`), a voice of their own in `takes.py`'s VOICES (their takes are "by" Jordan, who recorded
  the interview), a drawn card and name tag from `made.py`. Rows 21 and 22 have two clips on top at once (Kiva:
  "whenever we show one of something that can have multiple we should have more"); `build.test.ts` throws if a
  speaker or the second clip on top goes. The name tags' `for` is a little under each row's take: a longer take moves
  nothing, a much shorter one leaves the tag running into the next row.
- The photosynthesis episode (BX-12) is the small example's, not a copy: a change in `docs/example/` or
  `lib/example.ts` reaches it only with the next big-example release, which needs a change under scripts/bigexample/
  (the release's tag is that folder's tree hash). Its wiki pages share the folder's wiki: the big Style guide must keep
  "## Chemical formulas" (row 4 cites it) and no big page may share a name with docs/example/wiki's sources or Guides.

- Releases can't be made from a Claude session (403): only the workflow publishes. A zip made by hand goes in the
  project's files.
- Wikimedia Commons answers this container with 429 (its rule wants a contact in the User-Agent), so everything is
  NASA's; any new source needs its licence checked by hand and a line in `media.ts`'s SOURCES.
- Row 5's and row 26's takes are Outdated on purpose (the join changed row 5; row 26 was read from an older line): `takes.py`'s OLDER.
- `build.test.ts` throws if a row names a file that isn't in the folder, or a wiki page shows one (`![[…]]`) that isn't, or if the script stops reading as 31 rows (ROWS):
  change `episode/script.md` and the History's `swap`s together.
- Every row shows its own pictures (BX-3): a clip is trimmed (`edit: to …`) to its row's take plus a few hundredths
  (under the 0.05 s a clip may outlast its row without running on). The takes play whole: they carry no measure, so
  the app crops nothing (BX-3 first took half a second off, and clips stood still at the end of their rows, BX-8). `build.test.ts` (`clipsInView`) lays the script out with the takes' and clips'
  real lengths (ffprobe) and throws if a clip covers a whole row, or anything but row 12's run-on of up to 3 s, or if
  one of runs on, waits and cut is gone, or if a clip ends more than 0.1 s before its turn does (it would stand
  still, BX-8), except row 6's, the one that ends early on purpose (and the build stops if it no longer does). A new or longer take can trip it: trim the clip, don't loosen the check.
  Kokoro's takes come out a few hundredths different on a different runner machine (2026-12-11: row 1 4.33 s, then
  4.28 s; PB-16's build failed on it): a trimmed clip ends between the shortest take seen and 0.03 s past it, so both
  pass (rows 1, 6 and 15 were moved so).
- Every clip is one shot (BX-5): `media.ts` runs the scene filter on each clip it makes (`cuts.md`) and stops the
  build if a cut falls inside, so a row never ends on the next shot. Move the clip's `at`, don't loosen the check.
- `.studio/editing/` names the visits by the moment the build runs: the top bar won't say "3 h ago" as the small
  example does.
- No file over 100 MB (the website serves these files too); the footage is about 50 MB in all since BX-24 (`media.md`).
- The deploy runs `serve.ts`: it takes the newest `big-example-*` release, unzips it and puts its files at
  `dist/big-example/<tag>/<n>` with `files.json` (`src/lib/bigfiles.md`), for Settings › Big example (BX-2).
  With no release the deploy stops, so deleting every big-example release breaks deploys.
- The workflow starts Deploy itself once it has published a release (BX-7): the Deploy the same push started ran
  before the release existed. When the release was already there, nothing more runs.
