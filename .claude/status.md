# Status: where the work stands

Read this before starting a step (CLAUDE.md points here). Keep it short: Now, Next, Waiting on the user. A finished
step is ticked in ROADMAP.md (search by its ID), not listed here. Rewritten short on 2026-12-13 (KP-20); the long
history is in git (`git log -- .claude/status.md`).

## Now
- Filed bugs (the user's go, 2026-12-13): NV-1 (typing lost just before the new version's Reload), then KP-30 (one
  `readVersion` that mends repeated row ids), KP-27 (a double Stop leaves recording stuck), then KP-24, KP-28, KP-16.
  Each in ROADMAP.md "Known problems"; at most two building at once.

## Next
- Simpler code: SM-1, SM-2 and SM-4 are done, SM-5 was looked at and left; SM-3 and SM-6 wait to be ranked.
- UI style: UI-1 to UI-5 are done; the user fiddles with the design system artifact and each change lands in
  tokens.css (ROADMAP.md "A new UI style").

## Waiting on the user
- The work-PC check list (KP-1, KP-12, PB-23's reading) and a real headphone unplug (PB-27) on the home PC.
- AP-36: which pop-up opened away from where they looked (they don't remember; open until seen again).
- Unranked ideas: IM-1 to IM-6, FT-1, ME-2, PL-2, SM-3, SM-6.

## Standing notes
- New problems go in ROADMAP.md "Known problems" (KP-*), not only docs/known-gaps.md.
- README is short: a feature's line goes in docs/features.md (readme.test.ts). A new file in src/screens/ needs a
  `- **Tour:** none.` line or a `tourStep` card (tour.test.ts).
- Known problems (2026-12-11): KP-1 to KP-29 in ROADMAP.md group what was never seen for real, unfixed bugs and
  risks, unranked; open steps each carry a "Risk:" line. Add a new problem there, not only to docs/known-gaps.md.
  KP-8 is done (2026-12-11): each deploy starts the files site's Publish (secret FILES_PUBLISH_TOKEN).
  BX-11 is done (2026-12-11): the big example's clips have a key frame every second (scripts/bigexample/keyframes.md).
  KP-11a is done (2026-12-11): a tab left open across a deploy offers "New version" Reload (lib/newversion.md).
  KP-22 is done (2026-12-12): a row id twice no longer blanks Write; the big example's Shorter cut is whole again.
  KP-26 is done (2026-12-12): four CI flakes steadied; one was a real bug (recording while a take saved).
  PB-24a is done (2026-12-12): a clip in a collage without turns that waited for its file catches up too.
  KP-23 is done (2026-12-12): History's Join panel gives ids to the versions it reads; KP-30 is the rest of History.
  KP-21 is done (2026-12-12): a suggestion's Why draws its equations.
  KP-15 is done (2026-12-12): History's timeline glides to a dot reached with the keyboard, the zoom kept.
  KP-13 is done (2026-12-12): Reuse a file stays open on a partial add, the failed files still ticked.
  KP-14 is done (2026-12-12): a collage's places are counted over the shown pictures; + links over a left-out one.
  The README is short (2026-12-12, Kiva's layout A): a looping picture from scripts/readmedemo.ts on top; the long
  list is docs/features.md, the developer notes docs/developers.md. It says website, never app (readme.test.ts).
- LI-1 is done (2026-12-13): ? › Licences, made at build time by rollup-plugin-license (lib/licences.md); the build fails
  on GPL, AGPL or unlicensed pieces. A new font, .wasm from another project or model goes in its BY_HAND list.
- PL-1 (HTML plugins, docs/plugins.md, lib/plugins.md): PL-1a is done (2026-12-12): the `plugins/` folder, plugin.json,
  ⋯ › Plugins, a plugin running in the locked box as a tab or a window, agreed once per browser by fingerprint.
  PL-1b is done (2026-12-12): a row's file › Open in …, the app's download caught as Save as a new file. PL-1c
  is done (2026-12-12): an adapter and Penpal 8 (built into sandbox.html, lib/boxbuild.ts); a plugin that asks reads
  the words and suggests, each a suggestion in Comments in its name. PL-1 is complete. KP-31: the
  box can't switch off WebRTC, so nothing may claim a plugin can't send anything out.
- ME-1 (your name, picture and colour, the user 2026-12-12): ME-1a is done (2026-12-12): Settings › You, a person's
  dot, and records shown under the name their writer has now (lib/renamed.md, lib/who.svelte.md); nothing is
  rewritten. ME-1b (2026-12-12): the picture, a small square in the person's file (lib/portrait.md), placed with
  svelte-easy-crop (screens/PlacePicture.md). ME-1c (2026-12-13): a phone's photo is read once, told by what is inside
  (file-type) and HEIC converted (heic-to). ME-1 is complete. FT-2 (2026-12-13): a person's file on its way
  into the folder passes `usable` (lib/usable.md): the original when the browser shows it, a JPEG for a HEIC. FT-1
  (one list of file kinds for previews) and ME-2 (comments in a person's colour) are unranked ideas.
- SM-1 to SM-6 (2026-12-13): a ranked list of ways to simplify the code without losing anything, in ROADMAP.md
  "Simpler code". The user's pick (2026-12-13): SM-1, SM-2, SM-4, SM-5, one PR each. SM-1 is done (the .mp3
  by @mediabunny/mp3-encoder; wav.ts and utif kept, see the roadmap). SM-2 is done (History's Join and the heard words line up
  by jsdiff). SM-4 is done (every size is `sizeText`, lib/time.ts). SM-5 was looked at and left (see the roadmap).
- TR-1 (2026-12-12): the tour is made of the cards each screen declares (`tourStep`, lib/tour.md); a new screen's note
  needs a "- **Tour:**" line (`tour.test.ts`). TR-2 (2026-12-12): a card with `demo:` shows its gesture, a ghost
  pointer on a copy over the page (screens/TourDemo.md, lib/tourdemo.md); select, hold, drag and wheel so far.
- Every step through EX-30 (2026-12-08) is built and ticked in ROADMAP.md. Not built: AP-36 (shelved by the user),
  CC-2 (update the script to match the video, a maybe), UX-5 (dropped for SB-4).
- Now: a rebuild of the core in place (the user, 2026-12-08). The plan: https://claude.ai/artifact/7fEQde7CPF25e5z8ArvkDi. News and the
  per-PR chart now live on the coordinator's roadmap (2026-12-09): after each merge send the coordinator a short news
  item (the tally row is recorded by Speed on every merge, RM-1), instead of writing News in the plan. Order agreed: stage 0 (measure,
  done), 1 (one definition of the format, done), 3 (per-row results so typing is cheap, done),
  4 (draw only rows near the screen, done), 2 (the row as shown, done), 4b (CR-10, done), 7 (CR-8, done), 5 (media, done), 6 (split the Editor, done), the script session (done),
  Finish (rules into `.claude/rules/`, testable ones into `rules.test.ts`; done). The rebuild is complete.
  Next (the user, 2026-12-09): the areas it didn't reach, one by one in order of impact: AR-1 to AR-10 in ROADMAP.md,
  AR-1 (Review shares Write's row drawing) and AR-1b (comment cards drawn only near the list's view,
  lib/cardwindow.md, on the rows' own window, lib/nearwindow.md) are done; AR-1d (a long reason kept the comments
  under the script) is done (2026-12-10); AR-1c came out of it, unranked.
  AR-3 (one export pipeline: lib/exported.md, one file per format) is done. AR-5 (takes in the one player,
  lib/takesound.md) is done. AR-5b (Follow my voice on the mic picked in Settings) is done. AR-2 (History on a long History: only the rows two versions differ in are read,
  lib/rowspan.md) is done.
  HI-4 (branching versions) is built in stages, each agreed first: HI-4a (History's timeline, read-only, lib/tree.md)
  and HI-4b (lit dots, the base, Join Lines from the newest save, lib/joining.md) are done; HI-4c (branches that hold
  their own text) is done (lib/branches.md: a working copy per branch in `.studio/branches/<id>/`, script.md stays
  the first working branch, a new branch is named first, a join lands where the base is and can close the branches
  it took from); HI-4d (mock-up agreed 2026-12-09: https://claude.ai/artifact/36YH4kmZEWW1ygocbNh7VS): done in two parts: one
  branch in review at a time and the reading side per branch (lib/history.md), then comments that stay in their
  branch and follow a joined row (lib/comealong.md). HI-4's stages are all built; left unranked:
  the miniplayer. The join animation (HI-4f, option A of the mock-up, 2026-12-10) and renaming a branch (HI-4g, the
  pencil on the timeline, 2026-12-10) are done. HI-4h (For me lists a branch out
  for review, "Your review · <branch>", 2026-12-10) is done.
  AP-79 (Feedback's outline goes with its tab, 2026-12-10) is done; AP-78 (draw on Feedback's picture: a click rings,
  a drag draws, lib/drawn.md) is done.
  HI-5 (style-only saves as ticks on the timeline, titled by what they did, lib/styled.md, 2026-12-10) is done; HI-5a (a picked tick stays a bar, option C) is done.
  AR-11 (sensors across the app, AR-11a and AR-11b; the user put it next, 2026-12-09) is done.
  AR-10 (the rest, measured once, 2026-12-10: `npm run speed:rest`) is done; its slow spots are AR-10a to AR-10l,
  ranked by the user (2026-12-10, in ROADMAP.md under AR-10), one thread each. AR-10a (Feedback's picture: a part
  taller than the window drawn only where it shows, one copy for both pictures) is done. AR-10b and AR-10c (Find as
  you type and Replace all on the long script) are done (2026-12-10). AR-4 (Edit clip measured: only the 4K filmstrip was slow, its stills now made in a worker, lib/frames.md) is done (2026-12-11). AR-10l (the timeline preview's first cut: the photo decoded beside Pixi's start, its renderer started ahead) is
  done (2026-12-10). HI-4i (flags stay in their branch and follow a joined row, 2026-12-11) is done. HI-4j (Split Off starts from the one dot clicked on the timeline, 2026-12-11) is done. HI-4k (Split Off from the newest save starts a new named pass, 2026-12-11) is done. AS-12 (a sequence inside a collage, `same place`, lib/timeline.md, screens/PlaceLine.md, 2026-12-11) is done: the panel, the timeline and the preview (part 1), the exported video and Resolve / Premiere (parts 2 and 3, lib/editxml.md). AS-13 (a placeholder's words in Images & files can be edited: the pencil, double-click, F2, 2026-12-11) is done. AS-11 (tick several files in Reuse a file, Shift+click a run, and drag a file up or down in its row, 2026-12-11) is done. AS-15 (a video in Reuse a file shows its still and length and skims under the pointer, 2026-12-11) is done. AS-6a (turn and crop a picture: its Edit window, the tile and the timeline's preview, 2026-12-12) is done; AS-6b (the exported video, Resolve / Premiere follow it, 2026-12-12) is done. AS-14 (the asset browser timed on 13 scripts, 1.6 GB: `assets.spec.ts` in tests/speedrest) is done; its slow spots AS-14a to AS-14c have Kiva's go (2026-12-12); AS-14a (video stills made in one kept worker, lib/frames.md) is done. AS-14b (a skim's moment under the pointer first, its stills kept, lib/skims.md) is done. AS-14c (slowed scrolling) was closed with no change (Kiva, 2026-12-12). EQ-2 (real equations over the preview and in the exported video, lib/texpicture.md, 2026-12-11) is done, with a follow-up: the preview shows them as the same pictures (KaTeX's HTML showed parts past the one-line title's …). AR-9a (opening never ended with two stale change files that clashed: lib/saving.md) is done (2026-12-11). PB-27 (the script pauses with a notice when the browser pauses a take itself, e.g. earbuds disconnecting, lib/takesound.md, 2026-12-11) is done. CR-12 (bugs from the first fresh-eyes reviews) is partly fixed (2026-12-11): stills after a deploy, a refused restart of a stalled take (and one that never settles, given up on after 2 s), the word-times sensor, the merge labels; the rest wait on the threads that own those files (ROADMAP.md). Two tests that failed at random under load are fixed (2026-12-11): the timeline's follow pulled back a wheel
  scroll whose event came late (lib/timelinescroll.svelte.md, `SETTLE`), and editor.spec's UX-3 test took its place before the takes were
  read (rules/tests.md). AR-10k (the tour's
  first step shows once its part is drawn, Tour.md) is done. AR-10d (opening the long script: about half the
  freeze) is done. AR-10e (the script list) and AR-10h (the calculator) were closed with no change (Kiva,
  2026-12-10); AR-10g (People shows at once, credits fill in after, front matter only) is done. AR-10i (clicks in the wiki beside the long
  script) was closed with no change: it didn't come back. AR-10f (the wiki panel shows its pages at once, "cited in" fills in
  after, Wiki.md) is done (2026-12-10).
  Timeline playback (PB-1 to PB-4 in ROADMAP.md, the user's next priority, 2026-12-09): PB-1 to PB-4 are done (on-time cuts, no gap between rows, the one-frame
  blend, Edge's picture-in-picture and resizing), and PB-7 (collage videos move in the export, undecodable ones named);
  then PB-8 (0.5× frame blend), PB-9 (video stills kept), PB-10 (the export no longer freezes the page). PB-11 (the
  user's pick, 2026-12-09): the playing preview drawn by Pixi.js on one canvas (lib/shotstage.md), done, and PB-12
  (reversed clips decoded ahead, lib/backwards.md, Kiva 2026-12-10), done; the
  photo-at-size fix was set aside (/mnt/project-files/playback/photo-at-size.patch). PB-5 (collages slower, waiting on Kiva's sensor reading) is an idea to rank;
  PB-6 (the export asks for the graphics card first, lib/video.md, 2026-12-10) is done.
  BX-1 (the big example, a zip on a release: scripts/bigexample/build.md) and BX-2 (Settings › Big example, served beside the site by the deploy, lib/bigexample.md) are done. BX-3 (clips trimmed so
  every row shows its own pictures, 2026-12-10) is done. BX-4 (Feedback in the big
  example starts uncovered and naming the script, 2026-12-10) is done. BX-5 (each clip inside one shot, a scene-cut guard in
  media.ts, 2026-12-10) is done. BX-8 (no clip stands still before its row ends) is done. BX-6 (Get and Start over show progress and never open it; Open breathes; the
  closed Start over that seemed dead, 2026-12-10) is done.
  DK-1 (Planning, Comments and Wiki as tabs that dock left or right, lib/docks.svelte.md, 2026-12-11) is done, DK-2 (a moved tab folds or opens with the side it lands on) and DK-3 (a half-typed reply survives the move, lib/typed.md).
  HI-6 (History's timeline moves like a map: drag, smooth wheel zoom, − + Fit; d3-zoom, lib/panzoom.svelte.md, 2026-12-11) is done.
  PB-26 (the big example's reversed snowplough stood still in its collage: long stretches handed over a part at a time,
  reversed clips opened two shots ahead, the element stepped back until the first frame, lib/backwards.md, 2026-12-11) is done.
  PB-24 (the 4K clip standing still: it waited for its file; an edited clip off its row is put back, and "video: waiting",
  screens/MediaPlayer.md, 2026-12-12) is done; the work PC's next reading says drive or graphics card.
  WL-1 (save a comment as a lesson in the wiki, lib/lessons.md, 2026-12-11) is done; WL-2 (an assistant that learns from
  the lessons) is an idea to rank.
  Live Markdown (LM, the user's pick B, 2026-12-11): LM-1 (wiki pages as one live box, CodeMirror 6, lib/livemd.md) is
  done; LM-2 (the plan) and LM-3 (comment boxes) are done too.
  AR-7 (one interaction system) is done: AR-7d (the speaker list, the braked wheel zoom, History's join signs as a
  helper, 2026-12-11) was its last step; AR-7e (dnd-kit fetched a moment after the start, lib/carrylib.md, 2026-12-11) is done.
  BX-7 (a new big-example release starts Deploy itself, 2026-12-10) is done, seen working on main. BX-10 (the clips renamed for what
  they show, snowfall trimmed to one shot, the scene-cut guard at 0.15, 2026-12-11) is done.
  PB-15 (the first take after Play ran behind: the clock and the timeline's videos wait for its sound to really start,
  the next take is read once it plays steadily, lib/takesound.md, 2026-12-11) is done.
  RL-1 (one video frame reader: stills, filmstrip and export pictures by Mediabunny, lib/frames.md, 2026-12-11) is done.
  RL-2 (the playback guard in CI, tests/e2e/playguard.spec.ts: picture sensors held to ceilings, 2026-12-11) is done.
  RL-3 (Timeline.svelte split into TimelineTracks, TimelineStrip and three classes: playhead, timelinescroll, previewhost; 2026-12-11) is done.
  RL-3a (the drawer folding or opening mid-drag ends the drag there; the tracks measured in a ResizeObserver) is done.
  AR-1c (a click on a row in Review: the video copies after a click cut from 30 to 7, lib/shotstage.md; the comment
  box's grow kept, Kiva 2026-12-11) is done.
  AR-9 (shared test helpers: the `studio` fixture, waits on what they wait for, rules/tests.md) is done (2026-12-11).
  PB-16 (hearing waits while playing or recording; the big example's takes ship with word times) is done (2026-12-11).
  PB-19 (a take standing still after the sound moved device starts again by itself, lib/takesound.md, 2026-12-11) is done.
  AR-7 (one interaction system, the user's picks 2026-12-10) is built in four steps, AR-7a to AR-7d in ROADMAP.md:
  AR-7a (Settings › Helpers, double-click edits a name, the pencils a helper: lib/helpers.svelte.md, lib/clicks.md)
  is done (2026-12-11); AR-7b (right-click menus: lib/acts.md, screens/ActMenu.md, on Bits UI) is done (2026-12-11);
  AR-7c (grip and hold to lift, a file carried between rows or out of them, the `grip` helper: screens/Lift.md, on
  dnd-kit) is done (2026-12-11).
  AR-6 (one keyboard, lib/keys.md, on tinykeys) is done (2026-12-10).
  AR-15 (the app's zips on fflate; the models' zip keeps its bytes, scripts/storedzip.md) is done (2026-12-10).
  PB-18 with PB-14 (the stand after cuts to videos: a frame asked for in each video's `play` event; the outgoing
  clip no longer sought; "picture: stand", 2026-12-11) is done; next from the coordinator: the black at the first
  shot, then at row 19's end (PB-21). PB-21's black (a cut clip's shot shown before its seek ended, as the script came back to its
  first shot after the last row; screens/MediaPlayer.md, 2026-12-11) is done. PB-25 (reversed clips decoded while paused in the timeline's preview, so they
  move from Play and their cut, 2026-12-11) is done.
  AR-5c (each take's waveform kept in its JSON, lib/waveform.md; the timeline decodes no take to draw it) is done (2026-12-10).
  AP-23 (named links: name and site on the chip, the pencil renames, screens/FilesCell.md) is done (2026-12-10).
  SB-27 (a clip that ends before its line is marked where it ends, ClipEnd.svelte, Kiva 2026-12-10) is done.
  PB-17 (picture sensors: lib/pictures.md, their own switch in Settings) is done (2026-12-10); PB-17b (the numbered-clip
  test run, `npm run speed:pictures`, tests/speedpictures/README.md, measure only) is done; what the two and Kiva's own reading (2026-12-10,
  /mnt/project-files/picture-sensors/) found is PB-18 to PB-22 and PB-17c, for Kiva to rank; PB-17c (the sensor
  cheap, a reading per collage picture, quiet footage no longer frozen) is done; PB-23 (heavy shots: a video bigger than it is shown is handed to the graphics card at the size shown, lib/shotstage.md, 2026-12-12) is done; Kiva's work-PC reading (KP-12) is still to come. PB-17d (Kiva's third reading: readings on a budget, `unread`) is done, and its ROADMAP entry holds the order suggested to Kiva (PB-23, PB-18 with PB-14, PB-24, the black, PB-15), which Kiva has yet to confirm; Kiva's fourth reading (ROADMAP.md, PB-17d) leaves the stand after cuts (PB-18 with PB-14) as the one fault felt and measured. Kiva wants the sensors to find playback's
  "small issues" unprompted: run them on the big example on the live site and report.
  SB-28 (folded, a drag along the timeline's strip moves the playhead and the script; a click still opens, Kiva 2026-12-10) is done.
  Kiva's speed reading (2026-12-10) gave PB-13 to PB-16 (ROADMAP.md under PB-5). PB-13 (an undecodable video asked to
  play every frame) is done.
  BX-9 (the speech models and the big example on their own site, p2p-files.kivamccr.xyz, so deploys stay small) is done.
  Easy wins (/mnt/project-files/easy-wins/plans.md, Kiva's go 2026-12-10): 1 (the listNotes race, lib/comments.md) is done. 2 (PB-7: filmstrip and exports wait for the sought frame, `onFrame` in lib/preview.ts) is done. 4 (EX-13: Follow my voice never scrolls faster than the set speed, lib/follow.md) is done.
  AS-10 (name the files one by one from Assets, lib/naming.md, Kiva 2026-12-10) is done.
  UX-18 (Settings from the script list: a gear beside ?, 2026-12-10) is done.
  AR-14 (every IndexedDB store on idb-keyval, `idbStore` in lib/versioncache.ts, Kiva 2026-12-10) is done; AR-15
  (zip on fflate) is done.
  AR-12 (shared colours kept, an audit; `rules.test.ts` guards it) is done. AR-13 (speed readings on every PR,
  `npm run speed`, the `speed-readings` branch) is done.
  The user agreed all of them at once (2026-12-08, overnight): build in that order, one PR each, merged and checked live,
  News entry each; Opus, Fable for the player, file handler, script session and stage 5; style PRs held for review.
  Nothing on disk changes; nothing visible either, except near-identical styles evened out (with before/after shots).
  Track the tally after each stage (`node scripts/tally.cjs b5b5fc5 HEAD`: files, lines, functions, sensors, tokens).
- YT-1 (the published video, Kiva 2026-12-10, the brief /mnt/project-files/yt-1/brief.md): three PRs. YT-1a (the page in
  Export, video.md, lib/published.md) and YT-1b (the script list, lib/listvideos.svelte.md) and YT-1c (the lock,
  lib/lock.svelte.md; the published branch named from another branch) are done.
- Smooth tab switching (TS-1 to TS-3 in ROADMAP.md, the user, 2026-12-10, agreed to build overnight): TS-1 (Write
  stays alive while another tab is shown, lib/aside.md), TS-2 (Review and History open at once when nothing changed)
  and TS-3 (resting the pointer on a script in the list reads it ahead, lib/readahead.md) are done.
- Flaky tests (2026-12-10): takesound's crop, timeline's preview text, sensors' tabs, and a video still that sometimes
  never came (an app race in lib/preview.ts) are fixed, with no retries. Found, not fixed: PB-7 in ROADMAP.md.
- RV-33 (media previews in Review and History, the user's picks 2026-12-10, `FilePreviews.svelte`) is done.
- The user is running real-world checks with the field test checklist:
  https://claude.ai/artifact/FT4p8XLBVTSrEQMow71NDb. Old mock-up boards (to 97):
  https://claude.ai/artifact/2XDZmS7J5NEPZsz91RQMiL (private to the user).
- Claude's tools (2026-12-11): `.claude/settings.json` turns on the PixiJS skills and the Svelte plugin for every
  session; doc links for PixiJS, Mediabunny, MDN media and Svelte are in rules/media.md, Playwright in rules/tests.md.
- Fresh-eyes review (2026-12-11): risky PRs get `/code-review high` from a fresh agent before auto-merge
  (CHECKLIST.md §4). Its first runs found bugs on main, listed as CR-12 in ROADMAP.md, not yet fixed.
  EQ-1 (two equation helpers, MathLive and samples, with chemistry and units; broken equations marked, colour a term; Kiva 2026-12-11) is done: lib/equations.md.
  Helpers pass (Kiva's go on all ten mock-ups, 2026-12-11; HP-1 to HP-9 in ROADMAP.md, one PR each, in that order): HP-1 (the ⋯ on things that have a menu, screens/ActMenu.md) and HP-2 (keys under the row being typed in, screens/RowKeys.md) and HP-3 ("Drop here" on every row while a file is dragged, the `drop-cells` helper, screens/FilesCell.md) and HP-4 ("Hold to move" beside the ring and a faint grip on every row, the `row-hold` helper, screens/Lift.md) and HP-5 (the `speaker-list` helper, the first that starts off: `helpers-on`; and the `wheel-zoom` helper's words by the timeline's − +) are done. HP-6 (Learning mode: a sign fades after 3 uses, lib/learning.md) and HP-7 (the first-open welcome and its return, the one switch for every helper: screens/Welcome.md) are done. HP-8 (a helper's first-time intro: screens/Intro.md, lib/intros.md) is done. HP-9 (Meet the helpers, the tour's optional last part, also on the welcome and in the example's bar: screens/Tour.md, lib/tour.md `MEET`) is done: the helpers pass is complete.
- A new UI style (2026-12-11): UI-1 (one token layer) and UI-2 (the standard, 2026-12-12) are done. The reference is
  the design system "P2P Script Studio" (https://claude.ai/artifact/2uY4N9QarQZBZE4acQjfoD): the user's next step
  is fiddling with the look there, then landing each change in tokens.css. UI-3 (the state in a grey line under the name, board C) is done;
  UI-4 (speaker joins the dialogue) and UI-5 (⋯ round
  like ?) are done. NV-1 (typing lost at a new version's Reload, flaky in CI) is in ROADMAP.md's known problems.
- AR-8 (2026-12-12, the user's go) is done: AR-8a (one look for messages, screens/Notice.md) and AR-8b (every
  remembered choice listed in Settings, with Find a setting: screens/ScreenChoices.md, lib/choices.svelte.md).
- WK-1 (2026-12-13, Kiva's go): a wiki calculator's picture into the files (its own Download or Take a picture; the
  script's files or the wiki's; Replace by swapping or Keep both; Build a calculator… with a brief and a starter
  file) is done: screens/WikiMade.md, lib/madefile.md, lib/calcstarter.md. Python in the wiki was dropped by Kiva.
