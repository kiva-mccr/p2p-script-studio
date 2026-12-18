# `scripts/bigexample/` (BX-1)

The big example: one long episode, "How the Water Cycle Works" (23 rows), that uses every feature at once with real
NASA footage, for finding bugs in playback and the export. It is never in the repo or the app: `build.sh` makes
`big-example.zip`, and the "Big example" workflow publishes it as a release (tag `big-example-<tree hash>`) when
anything here changes on main. People download it, unzip it and open the **Water Cycle** folder.

`build.sh` runs, in order: `media.ts` (footage and photos, `media.md`), `made.py` (the handout, notes and slides),
`takes.py` (one take per row, Kokoro 1.0 int8 as for the small example; the model's SHA-256 is checked), `words.ts`
(each take heard by the app's pinned Whisper, its words kept in its JSON, PB-16: `words.md`), then
`build.test.ts` through `vitest.config.ts`, which copies everything into the folder and writes `.studio/` through
the app's own functions on a folder on disk (`diskfolder.ts`). `episode/` holds the text: script, plan, wiki, drawings.
Beside it sits the small example's episode, "How Photosynthesis Works", with its template (BX-12): its files come
from `docs/example/`, and its History, comments and visits are written by the app's own `fillScripts`
(`src/lib/example.ts`), so the folder holds two scripts for trying Reuse a file, the script list and Find across them.

## Rules and pitfalls

- Since BX-13b (2026-12-17) it shows the clip features too: row 2 and row 8 in the "big and two small" layout (row 2's
  big place turns from the sea to the river on "land"), row 3's clip sped to fit its row (`fit row`), clips on top on
  rows 4 and 9 (row 9's two overlap, ordered by the front matter's `layers`), and row 14's second photo cropped to the
  eye. `build.test.ts` throws if one of these goes. Their Timeline lines are the words the app itself writes: a
  hand-typed `layout x` without `place shares` is a sequence, not a collage.
- "Ask an expert" (BX-14, 2026-12-18), rows 15 to 18: Ana asks two made-up experts, Rhea and Owen, each with a
  credit, a short name (`as`), a voice of their own in `takes.py`'s VOICES (their takes are "by" Jordan, who recorded
  the interview), a drawn card and name tag from `made.py`. Rows 17 and 18 have two clips on top at once (Kiva:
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
- Row 4's and row 21's takes are Outdated on purpose (the join changed row 4; row 21 was read from an older line).
- `build.test.ts` throws if a row names a file that isn't in the folder, or a wiki page shows one (`![[…]]`) that isn't, or if the script stops reading as 23 rows:
  change `episode/script.md` and the History's `swap`s together.
- Every row shows its own pictures (BX-3): a clip is trimmed (`edit: to …`) to its row's take plus a few hundredths
  (under the 0.05 s a clip may outlast its row without running on). The takes play whole: they carry no measure, so
  the app crops nothing (BX-3 first took half a second off, and clips stood still at the end of their rows, BX-8). `build.test.ts` (`clipsInView`) lays the script out with the takes' and clips'
  real lengths (ffprobe) and throws if a clip covers a whole row, or anything but row 10's run-on of up to 3 s, or if
  one of runs on, waits and cut is gone, or if a clip ends more than 0.1 s before its turn does (it would stand
  still, BX-8), except row 5's, the one that ends early on purpose (and the build stops if it no longer does). A new or longer take can trip it: trim the clip, don't loosen the check.
  Kokoro's takes come out a few hundredths different on a different runner machine (2026-12-11: row 1 4.33 s, then
  4.28 s; PB-16's build failed on it): a trimmed clip ends between the shortest take seen and 0.03 s past it, so both
  pass (rows 1, 6 and 15 were moved so).
- Every clip is one shot (BX-5): `media.ts` runs the scene filter on each clip it makes (`cuts.md`) and stops the
  build if a cut falls inside, so a row never ends on the next shot. Move the clip's `at`, don't loosen the check.
- `.studio/editing/` names the visits by the moment the build runs: the top bar won't say "3 h ago" as the small
  example does.
- No file over 100 MB (the website serves these files too); the 4K clip is 41 MB.
- The deploy runs `serve.ts`: it takes the newest `big-example-*` release, unzips it and puts its files at
  `dist/big-example/<tag>/<n>` with `files.json` (`src/lib/bigfiles.md`), for Settings › Big example (BX-2).
  With no release the deploy stops, so deleting every big-example release breaks deploys.
- The workflow starts Deploy itself once it has published a release (BX-7): the Deploy the same push started ran
  before the release existed. When the release was already there, nothing more runs.
