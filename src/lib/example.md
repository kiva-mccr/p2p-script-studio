# `src/lib/example.ts`

The example to try (AP-33): the made-up script in `docs/example/` copied into the browser's private storage as a
folder called "Example", with its made-up files in `assets/` (one of each kind the app previews, AP-34), a
voice-over take on every row in `voice/`, a History with a send back and a second send, comments of each kind (one
on hold, one resolved, one with a file) and Ana's last visit (AP-47), all by made-up people. Several people wherever
several can be (#213): Leo's note on Ana's send back, Ana's note waiting this round, two people on the park shot, Leo's
visit before Ana's; one where only one can (one sender, Jordan alone on the real leaf). Also the folder's people
with made-up contacts (example.org, no LinkedIn: a made-up profile could be someone real) and the script's credits,
its plan (`plan.md` beside it in docs/example) and a flag on row 5. Two more scripts come with it, each for its own
part of the work (BX-24, `exampleparts.md`). Also
Start over and its Undo, and whether the offer on the first-time screen is folded.

- **Used by:** `App.svelte`, `screens/Setup.svelte`. **Tests:** `tests/e2e/example.spec.ts`.

## Rules and pitfalls

- A new folder in docs/example needs its own lines in `fill`/`fillScripts`: only the three scripts are written. A change to them reaches the big example only with a new release (a push that
  touches scripts/bigexample/).

- The sealed app (SE-10) has no private storage (Chrome gives a file opened from disk none): its example is a
  folder in IndexedDB (`lib/memfolder.md`), never one on the computer (the user's pick, 2026-11-19).

- The example's files are bundled at build time: a change in `docs/example/` alone is a docs-only push, which
  doesn't redeploy (it waits for the next code change). Many tests read its `script.md`: change its words with care.
- It is made only once; later visits get it back as they left it. Start over keeps the old copy (in "Example before
  start over") until the next Start over, so Undo can bring it back.
- The History and comments are written through `addVersion` and `addNote`, so they stay in the real format.
- Start over and Undo remove the example while its script is open, and the open script may be writing a file in it
  just then: removing fails while a file is being written, so `removeWhenFree` tries again (Undo did nothing now and
  then, seen as a flaky test under load). A file added while it is being removed throws InvalidModificationError,
  retried too (seen once the example had more files, AP-47).
- The App closes the open script and waits for its last saves before calling `startOver` or `undo` (`lib/leaving.md`).
- `startOverIn` is the start over for both examples (the big one's `startOverBig` too): copy kept, made again, Undo.
- Many tests list the example's files (review.spec.ts reads its `assets/` folder): adding a file to a row means
  updating the tests that expect that row's Files lines.
- The takes are a made-up voice (see the last rule); each JSON's `text` is the
  row's dialogue exactly, or the take shows Outdated. Accepting Ana's suggestion on row 2 makes its take Outdated.
- An example made before files were added keeps its old copy until Start over.
- The credits go into every version's front matter (`credited`), so History shows no change for them; the people's
  ids are random, made when the example is.
- The assets loop writes each file into its own script's folder in docs/example (`<script>/assets|voice/<name>`).
- It opens on Sam's version (`samsVersion`, AP-47): docs/example's `script.md` is the text as first sent for review,
  kept so for the many tests that read it, and Sam's edits (the `Timeline:` lines, the timeline-only sketch, a slower
  zoom, the equation in row 4) are made to it here. Never change the dialogue there: the takes were recorded from it. If an edit no longer
  finds its text, `samsVersion` throws (`tests/unit/example.test.ts`).
- Ana's "left" file is written relative to the moment the example is made (3 h before): the top bar names someone
  only up to 7 days back, so an old example loses it; Start over brings it back.
- Since #221 the takes are a natural made-up voice (Kokoro 1.0, int8, made on 2026-11-19: `af_heart` for Kiva, the
  narrator, `bf_emma` for Ana on row 4, then Opus in webm with silence trimmed). Ana speaks row 4 from Sam's version on
  (`samsVersion`) and has `as: 'Ana'` in the credits; her take is signed Ana.
- Ana must stay the newest visit (the tour and tests name "Ana · 3 h ago"); Leo's is a day earlier. The park shot's
  people are added to the text as first sent, so they are no change in Review; the real leaf is Sam's (row 1, which
  Sam's version already changes, so Review still counts four rows).
- The example's wiki (AP-69) is `docs/example/wiki/` (three pages, one of them `Guides/recording-tips-checks.md`
  titled "Recording: tips & checks" (AP-73), a picture in `wiki/assets/`, two sources, a calculator), copied to the
  folder's wiki/, plus a major version of the Style guide by Ana (`saveVersion`, made from the page's text before
  "## How long": keep that heading). The assets glob leaves `docs/example/wiki/` out (`*/assets/*` matched its assets/
  and copied its picture into the episode, where it showed as a file no row uses).
- Since the example update (2026-12-07): row 3's micrograph is credited to `plant-cell-atlas` and row 4's equation
  cites `[@wiki/Style guide#Chemical formulas]` (both in `samsVersion`), so marks run [1] row 3, [2] row 4, [3] row 5;
  a second flag, "Needs a source", on row 1 (not row 2: the tour's Feedback step needs a short row); Ana's suggestion has a reason (RV-27); `assets/leaf-closeup-old.jpg` is
  named by no row (AS-3's "Not used in any row" has one file); `leaf-push-in.mp4` is 6 s, longer than row 1's take, so
  it runs on under row 2 (SB-20), seen only in real Chrome (test Chromium has no H.264).
  Row 5's dialogue cites its source (`[@how-leaves-make-food]`, AP-8, added in CU-1), so the example shows a mark,
  its card and a Sources page. Tests that rebuild the example's words from script.md drop the tag (subtitles.spec),
  and Cover counts the marks and references as the script's (cover.spec).
- `fillScripts` (the plan, History, comments, visits and the other two scripts) is also run by the big example's build
  (scripts/bigexample/build.test.ts, BX-12) in Node, on a folder on disk that already holds the episode's files: keep it
  free of fetch, `import.meta.glob` `?url` reads and anything only a browser has.
- Since BX-13a (2026-12-17), Sam's version also shows the clip features: row 3 is a collage in the "big and small"
  layout with the row 1 photo and `assets/chloroplast.svg` taking turns in one place (cut on "chlorophyll"), row 4's
  picture is cropped and has two clips on top (the leaf clip, the icons) in two places, ordered by the front matter's
  `layers`. The Timeline lines are written exactly as the app writes them (`tests/unit/example.test.ts` saves both
  rows unchanged and compares). Row 3 now has "+3 for the timeline". Sam also saves the resolved zoom comment as a
  lesson (`saveLesson`, loaded only when the example is made, to keep it out of the start download), so the wiki
  has 4 pages. The big example gets all of this too through `fillScripts`.
- Since BX-15a (2026-12-18), the History is a real week of work: `kivasSaves` takes the text as sent apart save by
  save (KIVAS, newest first: `undo` edits or a `cut` from a heading on), `samsSaves` makes Sam's saves (SAMS) in order,
  and both sends are official (r1, r2), as Send for review makes them. Every save changes rows; Sam's last only changes
  how the video looks, so it is a tick. `tests/unit/example.test.ts` checks which rows each save changes: a new save
  on the same rows as the one before folds into its dot. The saves between r1 and r2 (Ana's send back with Leo's note)
  are folded in the Versions list under "N changes since r1". `savesBefore` and `edited` also make the big
  example's History (BX-15b, scripts/bigexample/build.test.ts): keep them free of anything only a browser has.
- Since BX-24 (2026-12-29) the review story of the old sea salt example is here: Leo and Ana disagree on a word in row 5
  and Sam rejects the suggestion with a reason, and row 4's recipe is Maya's, on a line of
  its own ("The whole recipe") split off, joined back and closed. Sam's later save touches row 4 too: a row changed only
  on a joined line isn't in Review's count (KP-122). The archived scripts and the template went.
- What only the example uses is fetched (`pieces`) before a folder is made or removed, and a folder whose making fails is
  removed: otherwise a tab left open over a deploy left an empty example that every later visit opened (review of BX-24b).
