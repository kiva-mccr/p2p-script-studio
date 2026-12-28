# Status: where the work stands

Read this before starting a step (CLAUDE.md points here). Keep it short: Now, Next, Waiting on the user. A finished
step is ticked in ROADMAP.md (search by its ID), not listed here. Rewritten short on 2026-12-13 (KP-20); the long
history is in git (`git log -- .claude/status.md`).

## Now
- LF-2, working while the drive is down (Kiva's picks and Go 2026-12-28, mock-up
  https://claude.ai/artifact/1Zorrdq4kNhZ88WqQuNCoE): done. The scripts you open are kept on this computer (LF-2a), open and can
  be edited there when the drive can't be reached (LF-2b), and the edits are sent when it is back (LF-2c, lib/drive.svelte.md).
- WL-5 is done (Kiva's picks and Go 2026-12-28, mock-up https://claude.ai/artifact/32D35Rr7dDLETnUhEwjnzx): an
  assistant's notes teach as comments do: Resolve, the bookmark, used swaps, and "Doesn't apply" in the next copy
  (lib/notelearn.md).
- WL-2e is done (Kiva's picks and Go 2026-12-28, mock-up https://claude.ai/artifact/2efTxNmzTW295efknNZ4g1): the words
  Past lessons' cards are about are marked in the rows, blue and dashed, while the list is open (lib/notemarks.svelte.md).
- WL-4 is done (Kiva's picks and Go 2026-12-28, mock-up https://claude.ai/artifact/2gJwa1pJjYsrxtvgqy8MmW): Discard
  assistant's notes, at the top of the open Past lessons list, clears the pasted notes for everyone, with Undo.
- WL-3 is done (Kiva's picks and Go 2026-12-28, mock-up https://claude.ai/artifact/87SKuMBD5ZQ248VnXcafsB): the wiki
  lists lessons in a group of their own (newest three, unfolding), a lesson's page looks like its comment card, and a
  page's list lines count as lessons from its ⋯ menu (WL-2g's picks, one list for both).
- WL-2g is done (Kiva's picks and Go 2026-12-28, mock-up https://claude.ai/artifact/P65Y8Uz8v1mZGrvrRRuFBC): Screen with
  an assistant… has Add a page; each rule on a picked wiki page is copied as a lesson, the picks kept for everyone
  (`.studio/screenpages/`).
- WL-2f is done (Kiva's picks and Go 2026-12-28, mock-up https://claude.ai/artifact/HevxzPWTSBoRy3JRYdpp5h): Export /
  Share › Screen with an assistant… copies the script, lessons and brief for a workplace-approved assistant, and its
  pasted answer shows as cards under Past lessons (`.studio/screening/`; swaps of 8 words at most, nothing changes
  the script). The guardrail now reads "the app never uploads; a person may copy out".
- WL-2a is done (Kiva's picks and Go 2026-12-25, mock-up https://claude.ai/artifact/3kDfH3y1623JeKp1yikPBB): the
  pre-screen matches rows by words against saved lessons and accepted suggestions, one folded line in Write's
  Comments tab, Doesn't apply with Undo (`.studio/prescreen/`). WL-2b..d wait for Kiva's ranking (ROADMAP.md).
- CM-12 is done (Kiva's pick and Go 2026-12-24 03:26Z, mock-up https://claude.ai/artifact/MfYjZHxiqnFaYHn53Lkhpq): a
  whole-row comment resolved by hand shows each column of its row that changed, marked as CM-3's line. Timeline-block
  comments still keep nothing (Kiva's card on them left open).
- RM-1 roomier Write (Kiva's Go 2026-12-23 14:03Z, mock-up https://claude.ai/artifact/PDo4tLrwTJHXKvQCwPPBAX): the
  example's strip is an "Example ▾" tag in the top bars (ExampleTag.svelte), "2 flagged ‹ ›" sits beside Play
  (FlagSteps.svelte), column heads ~32 px and section headings ~40 px, a row's pictures and videos are 72 px tiles side
  by side, "Words timed from the take" is in ▶'s tooltip. At 1280×800 row 1 is 171 px down (was 320), 3 rows show.
- HI-7 is done (Kiva's pick and Go 2026-12-23 14:17Z, mock-up https://claude.ai/artifact/M1a1xXbksb1cmy2BkcHswm):
  Play this version in History opens a small player right of the changes (screens/HistoryPlayer.md), Then / Now, an
  old version with today's takes and files. Claude read "Now" as the script as it is today; Kiva was told and can
  ask for the version it is compared with instead.
- Review's top is calmer (RM-2, Kiva's Go 2026-12-23): one strip for the note (one line, "more") and What's changed;
  its tick went; the hint is the `review-select` helper. Row 1 at 1280x800: 465 px down to 302.
- LM-4 is done (Kiva's Go 2026-12-23 with "use the library"): wiki tables are a grid you type into, with a menu on
  each row's and column's edge (codemirror-markdown-tables, lib/livetables.md); fetched with the wiki's box only.
- EX-37 is done (Kiva's pick and Go 2026-12-23 14:23Z): an info button beside Frame size in Export › Video and
  Resolve / Premiere lists the usual shapes; a click fills Custom. Kiva's "something similar for the fps?" waits on a card.
- KP-96..98 and KP-99's Keynote/PowerPoint half are fixed (2026-12-23, under Kiva's standing yes for clear bug
  fixes, each with a verification round): Storyboard frames ask their preview again, unreadable files are read again, the
  locked box's pictures have their own turn, a deck's saved picture is read in place (`zipPart`). KP-99's Photoshop
  half needs a look agreed. The KP-93 mock-up waits on Kiva's card. KP-100 is done
  (Kiva's Go 12-23): History draws a quote of the script as Write's Comments do, its row a link to Write.
- Site crawl 2026-12-23 (Kiva's asks, Go to fix clear bugs after a verification round): KP-110 done (Export / Share
  scrolls inside a short window); KP-111..116 done on Kiva's Go (PRs 978, 986 and KP-115's: one panel folds columns, no ∑
  chip over Bold, toasts over the script, helper cards leave with their sign and wait for stillness, tours only from
  Take the tour, the tab switch keeps its place). KP-117/118 are mock-ups (RM-1..3); numbers in site-crawl-1223/.
- Speed and code-structure survey (Kiva 2026-12-23): measured against the 12-12 build and CI's readings, logged as
  PF-23..29 and OR-1..5 in ROADMAP.md; the 12-23 code audit (PRs 880-964) fixed three slips and logged KP-96..100.
  PF-23 is done: the start-up download is 149 kB (was 259 of 260), Settings, Files and For IT load when opened.
- TL-3 is done (Kiva's picks and Go 2026-12-22, mock-up https://claude.ai/artifact/SqG19BVLMZauUKppRpBAX2): Full
  and Big preview are one Full layout; its preview's ⤢ grows it above the tracks, remembered; the switch and the `
  key are Drawer · Full · Storyboard.
- DR-3 is done (Kiva's picks 2026-12-21/22, Go 2026-12-22, try-out https://claude.ai/artifact/B8bxgYSRqiiFkKJG9ZjJRm):
  Sketch has two menus by the tab it is opened from (Review note; Storyboard with frames, onion skin, colours, width,
  Polygon), and the box is told the tab (DR-3a). DR-3b: Save clip makes the frames a see-through WebM, and a
  see-through video as a clip on top has no black box or white edge, in the preview and the export (it had both:
  Kiva was asleep, told to say if the edge should stay). Sketch's source is in the project's files, drawing-plugin/source.
- CM-11 is done (Kiva's picks and Go 2026-12-22 17:51Z): Write's round bar counts comments on hold as a yellow
  stretch after the green, "· N on hold"; only holds left counts as done ("All dealt with").
- TL-4 is done (Kiva's pick B and Go 2026-12-21 17:27Z): a row's files only for the timeline are small thumbnails in
  one line in Write (no more "+2 for the timeline" chip); a click opens Full on that row or clip on top.
- KP-94 is done (Kiva's "Fix it now" 2026-12-22): Reply puts the cursor in its box, so a space typed there no
  longer starts playback and scrolls the script.
- AS-38 a thumbnail for every asset is done (Kiva's picks and Go 2026-12-21 13:43Z, mock-up
  https://claude.ai/artifact/1LxH1kUyg6FSSYhqAeC5Lp): every kind in the asset browser has a picture or its kind's icon.
- TS-4 is done (Kiva's Go 2026-12-21 13:32Z): pictures are made once and shared by every view (lib/madepics.ts,
  quick-lru); switching Write, Review, Assets, History and opening the Storyboard again shows them at once.
- TL-2 calmer timeline layouts (Kiva's picks and Go 2026-12-21 13:30Z, mock-up
  https://claude.ai/artifact/1RhDRnVkfkgNpnR4fFPhWA): all three are done. TL-2a: the Storyboard layout spans the whole
  width. TL-2b: in Full and Big preview the lines for clips on top are always there, nothing moves. TL-2c: the drawer
  only follows along (one line under its tracks); changing a clip happens in Full. TL-2d: a clip on top clicked in
  the drawer stays picked there, the line offering "Change it in Full" (no jump). KP-93 (Feedback's bar over the
  short drawer's strip) waits for Kiva's ranking.
- KP-90..92 are done (Kiva's Go 2026-12-20 18:28Z): a picture listed twice in a row no longer blanks Write; a
  tight crop is sharp on the storyboard (cut from the file); Settings › Big example says twelve scripts, ~210 MB.
- KP-89 is done (Kiva's Go 2026-12-20 00:20Z): splats with colour by direction (real captures) no longer go black in
  the Edit window, tile and preview; "Reading the splat…" while one loads; Export › Video's splat blocks show it.
- TR-5 is done (Kiva's asks 2026-12-19, Go 22:38Z): Watching it play plays (sound off), Feedback's picture is real,
  the comment types, Fold folds the real column and opens it again, the ⋯ menu shows, a file drops in.
- TR-6 is done: History's tour starts on the drawing (the timeline of saves, the yellow ring) and ends on Split Off.
- TR-4 is done (Kiva's Go and pick 2026-12-19 22:40Z): Take the tour and Meet the helpers in the ? menu, Meet the helpers in
  Settings › Helpers; the helpers play on any open script; Join's card on History, the replies card with a picture.
- YT-2b is done (Kiva's yes 2026-12-19 23:08Z): a thumbnail in no row has its own tile in Assets, marked Thumbnail.
- KP-88 is done (Kiva's Go 2026-12-19 22:36Z, "hide everything"): a clip on top picked in the tracks has no box,
  dots or outline on the preview while the playhead is outside its time; they come back when it returns.
- TR-3 is done (Kiva's list and Go 2026-12-19 22:38Z, pick A 22:40Z): on a small window a tall part is ringed at its top
  with the card under it; rows clear the column heads; no ring slide to the corner (Write 5 to 6); Assets' cards fit the
  asset browser. Next: TR-4 (? menu, Meet the helpers on your own script), TR-5 (animations), TR-6 (History graph).
- BX-20 is done (Kiva's picks and Go 2026-12-19 22:53Z: all four new examples, cheapest first, inside the two
  examples, wording that doesn't read as AI-written): "Why Is the Sea Salty?", a script mid-review, is the example's
  second script (lib/examplesalt.ts). BX-21 is done too: the π lesson drawn in code is in the big example
  (scripts/bigexample/pi.py, pi/). BX-22 is done as well: One-Minute Sky, five upright Shorts from one template, each at a
  different stage (scripts/bigexample/sky.py, sky/). BX-23 is done too: the old maps episode, thirteen Library of
  Congress scans, every picture credited (scripts/bigexample/maps.py, maps/). All four new examples are in.
- KP-87 is done (Kiva's Go 2026-12-19 19:30Z): in Full, Big preview and Storyboard the page's own scroll bar no
  longer sits beside the timeline's; the page behind is held still. Not seen: Windows' real scroll bars.
- PX-1 and PX-2 are done (Kiva's picks and Go 2026-12-19 01:17Z): every player in the site has the site's own bar
  (screens/PlayerBar.svelte): ▶ pill, bar, handle, length, mute. Sounds (Export > Voice-over, Images and files, the
  big view) show their waveform as the bar; videos (Export > Video's saved video and Subtitles, Images and files, the
  big view) a plain line under the picture. No browser controls are left (MediaPlayer `bare`).
  PX-3: full screen is back on the video bars (button, F, double-click), not on the small video in Images and files.
- EX-36 is done (Kiva's picks and Go 2026-12-19 01:21Z): ▶ on Export › Video's preview plays the video live, drawn
  by the file's own frame code (lib/reel.ts `Reel`, shared with `makeVideo`), with its sound, from the block picked.
  Not seen: a long 4K script on the work PC (how often it skips). The player-bar restyle (thread "Style the export
  audio player") touches VideoPreview next.
- ME-2 is done (Kiva's picks and Go 2026-12-19 01:46Z): each person's comment marks in Write and Review take the
  colour they picked in Settings › You (tint and line; newest wins shared words; a card's quote line too); no pick
  keeps the yellow (lib/markcolours.ts). Not seen: Edge on Windows. Today's yellow line is 2.0:1 (under 3:1), left as it is.
- YT-2 is done (Kiva's pick "First tile in the grid" and Go 2026-12-19 01:32Z): Choose the thumbnail on Export ›
  Published video has an "Upload a picture…" tile (and takes a dropped picture); the upload sits in assets/ in no
  row, and "Not used in any row" leaves video.md's thumbnail out. Not seen: Windows' file picker or a drop from
  Explorer for real.
- EX-35 is done (Kiva's pick and Go 2026-12-19 01:23Z): Resolve / Premiere's subtitles start ticked, and Opening it
  and How to open.txt give the subtitle import steps for both apps.
- BX-18a is done (Kiva's picks and Go 2026-12-19 00:58Z): the big example is "Where Does the Rain Go?", 31 rows,
  every figure cited to a real NASA, USGS or NOAA page (26 sources, quotes copied from the pages), pictures credited,
  the History rewritten to tell it; `build.test.ts`'s `sourced` holds it. BX-18b is done too: Manim draws the title,
  the loop and the end card, and two 3D captures are made in code. BX-18c too: Review's extras, two plugins, the
  "Try everything" page and the upright, published Short. BX-18d holds it: every entry of docs/features.md has a place in
  `scripts/bigexample/features.ts`, checked by the example's build and by a unit test on every PR (a new feature needs
  its place in the same PR). The gaps it found are BX-19, for Kiva to rank. Sketch is in the example's `plugins/` (Kiva's "Yes", 2026-12-19).
- EX-34 is done (Kiva's pick "Row by row" and Go 2026-12-19 00:49Z): Export > Fountain's file and look scroll
  together, each at its own pace, staying on the same row (lib/together.ts).
- AS-37 is done (Kiva's picks and Go 2026-12-19 00:46Z): the Assets tab as an asset browser. AS-37a is done (the
  tiles are one shared part, screens/FileTile.svelte and lib/tilepics.svelte.ts) and AS-37b too (the tab draws them,
  what needs doing in screens/AssetNeeds.svelte, the list is FileList); AS-37c: This script / Every script in the tab (SharedFiles drawn `inline`).
  Not seen: real photos and videos in the tab on Windows. The tour's Assets cards are the tour thread's to reword.
- BX-16 is done (Kiva's Go 2026-12-19 00:09Z): once the big example is in this browser, See the example and Try it
  with an example open it; Remove in Settings brings the small one back. BX-17 is done too: both examples have
  two archived scripts behind the list's archive icon (the big example's from a new release).
- DR-2 is done (Kiva's picks and Go 2026-12-18 22:43Z): a pencil on the timeline preview's bar hands the frame to a
  drawing plugin (Sketch); its Save can go to a new comment's box in Review, and the comment shows the moment again
  (lib/framegrab.ts, lib/framedraw.svelte.ts, docs/plugins.md). Not seen: a real video's frame, an upright video,
  a real stylus (docs/known-gaps.md). DR-3 (moving drawings) waits on Kiva's ranking.
- Collage frames dragged on the preview no longer lag or flicker (Kiva's Go 2026-12-18 22:51Z): the picture's layer
  is kept while a place moves and on the drop (the drag comes to PreviewShot as `moving`, out of its layer key), and a collage on its first layout follows
  the drag too. Kiva's stuck inset border and handles after a drag: not reproduced, details asked.
- Timeline bar back to the drawer is done (Kiva's ask 2026-12-18 22:56Z): in Full, Big preview and Storyboard, a
  click on the bar or its blue arrow goes back to the drawer (it did nothing there).
- KP-86 is done (Kiva's pick A and Go 2026-12-18 22:34Z): the wiki window from the list is one full height, so a page
  opening no longer makes it jump; the title shows its real name from the first frame.
- BD-2 is done (Kiva's picks and Go 2026-12-18 18:06Z): Storyboard is the timeline's fourth layout (Drawer · Full ·
  Big preview · Storyboard), the storyboard filling the window; a click on a frame moves the playhead, a double click
  goes to its row (screens/TimelineBoard.svelte). Its ticks and size are Export's (lib/storyhow.svelte.ts).
- AP-36 is done (Kiva's Go 2026-12-18 17:08Z): no window opens down the whole page any more (all are the one fixed
  Window); popupplace.spec holds it. Whether short windows sit in the middle instead of near the top is on a card.
- AS-21 is done (Kiva's picks and Go 2026-12-18 15:45Z): Find a loop in a video's Edit window (green marks under the
  strip, lib/findloop.ts, pixelmatch) and Repeat (`repeats` in the edit; Edit window or the timeline's "ends early"
  box), repeated in Play, the MP4 and the Resolve / Premiere export. Not seen: Resolve or Premiere opening the
  repeated clips, a long 4K video's search time on the work PC.
- BX-15a is done (Kiva's picks and Go 2026-12-18 15:47Z): the small example's History is a real week of saves, each
  changing rows, with the sends as r1 and r2. BX-15b (the big example, with a new release of its files) is next.
- BX-15a and BX-15b are done (Kiva's picks and Go 2026-12-18 15:47Z): both examples' History is real work, every
  save changing rows, the sends as r1 and r2, the big example's two branches each doing work; the big example's files
  are a new release.
- IM-2 is done (Kiva's picks and Go 2026-12-18 15:33Z): a search box on the script list finds words in every
  script's name and rows, one typo forgiven; rows under each script, a click opens Write there with Find holding the
  words (lib/searchall.svelte.ts, screens/ListFind.svelte).
- EX-32 is done (Kiva's picks and Go 2026-12-18 15:34-15:40Z): a Word file shows its page 1 as it looks (row,
  Review, History, print, Assets, Reuse a file), drawn by docx-preview in the locked box (lib/wordpage.md); the big
  view draws later pages as they scroll near (screens/WordPages.md). Side idea EX-33 (PDF tiles in Reuse a file).
- SW-2 is done (Kiva's Go 2026-12-18 15:05Z): ready-made stitches. A clip on top's Timing is one list (Its start, Its
  end: today's switches by today's names beside Stitch to…; lib/readymade.ts, screens/ClipTiming.svelte); a row's own
  clip's end line is the same chips; Stop, Waits and Fit its turn draw as stitch threads. No new words. SW-3 (beats)
  is the one stitch step left, waiting on Kiva's ranking.
- KP-85 is done (Kiva's Go 2026-12-18 15:28Z): sizing a box on the preview from its middle dot is smooth (unrounded
  while dragging, rounded on letting go with the middle kept still); moving and corners are smoother too.
- KP-77 to KP-83 (Kiva's ranking and Go 2026-12-18 14:47Z, picks: welcome answered by opening the example, top bar
  in words, Planning toolbar strip, tour step 7 split in two): done in four PRs (900, 903, 907 and the KP-78 + KP-79
  one); KP-84 dropped. Not seen: a real screen reader on the ⋯ menu, Edge on Windows.
- SW-4 is done (Kiva's Go "build both" 2026-12-18 14:46Z): a typed gap on any stitched end in the panel's stitch list
  (`from 0.3 s before "rises"`), and "Halfway through row N" as a stitch spot on rows with nothing said
  (`from halfway through row a1`).
- GS-1 to GS-4 are done (Kiva's picks and Go 2026-12-18 12:30Z: a camera move, Spark): a Gaussian splat in a row
  shows a kept view on its tile, the timeline and the exports, and glides from a start view to an end view over the
  row's time in the Edit window, the playing preview and the saved video (`moving to …` on its line; ready-made moves). Edit window:
  screens/EditSplat.svelte; drawing: lib/splat.ts (Spark + three.js, their own chunk). GS-4: Turn it over (quarter
  turns about any axis, Kiva 14:38Z), `upright x 180°` on a view.
- Site crawl 2026-12-18 (Kiva's overnight ask): every button of the example clicked at 1024, 1280 and 1920 wide and
  the first visit walked. KP-72 to KP-76 fixed (menus under the Undo toast, link chips past the page at 1024, disabled
  outline buttons looking live, a WebGL warning, typing lost after New script and two windows). KP-77 to KP-84
  (intuition and small looks) wait in Known problems for Kiva to rank.
- Overnight clean-up 2026-12-18 (Kiva: condense the code, general clean-up): five review bugs fixed in PR 893 (row
  links cut short, spent or in a branch; wiki [[Page]] links in sources and older versions; plugin full screen Esc and
  a failed Save). Condensing with nothing visible changed: ROADMAP "Simpler code", second pass.
- FT-1 is done (Kiva's Go 2026-12-18 02:52Z): one list of file kinds (lib/filekinds.ts) in place of seven; a .jfif
  is a JPEG, and a file whose name says nothing known (none, `.dat`) is looked at inside with file-type.
- SM-3 is done (Kiva's Go 2026-12-18 02:52Z): wiki pages are read by marked (nested lists, tables, rules) and drawn by
  our own code (lib/wikitext.ts); lib/wikilines.ts keeps marked out of the start-up. Side idea LM-4 (tables in the
  live edit box) is on the roadmap.
- KP-71 is done (Kiva's go 2026-12-18 02:50Z): review.spec's Reopen pressed while the Resolved card was still moving
  (the list grows open as the resolved card slides away); the test waits for the movement to end. Test-only change.
- RL-1 is done (Kiva's picks and Go 2026-12-18 03:08Z): words pasted from a row into a comment (new, reply or edit)
  are a link in the sentence; hover shows the row (Bits UI LinkPreview), a click goes there (screens/RowLink.svelte).
- PL-3 is done (Kiva's picks and Go 2026-12-18 03:12Z): a plugin's .zip dropped on ⋯ › Plugins is opened in the
  browser (lib/pluginzip.ts); with a name and a licence it goes straight to Allow, the licence's words folded under it.
- BX-14 is done (Kiva's picks and go 2026-12-18 02:12Z): the big example has "Ask an expert", Ana asking two made-up
  experts (Rhea, Owen), each with a voice, credit, drawn card and name tag; two clips on top at once on rows 17 and 18.
  Kiva's rule for the examples: whenever one of something that can be several is shown, show more than one.
- IM-3 is done (Kiva's picks and Go 2026-12-18 03:01Z): Copy link to this row in a row's right-click menu (Write and
  Review); the link `?review&row=<id>` opens Review with the row ringed until a click, or a notice if it was deleted.
- DR-1 is done (Kiva's picks and Go 2026-12-18 03:07Z): Sketch, Excalidraw as a plugin, lives in the project's files
  (docs/plugins.md); plugin windows have a full screen button. DR-2 (drawing on footage) can build on it.
- KP-61, KP-63, KP-64 and KP-65 are done (Kiva's go 2026-12-18 01:31Z): a swap on top takes out only what went; a
  window from a menu gives the focus back only to that menu's button; Full and Big preview no longer fold with the
  up keys; the storyboard frees pictures made after it closes. Next in Known problems: bundle 3 (flaky tests).
- BX-13c is done (Kiva 2026-12-18): both examples show a stitch (SW-1); docs/features.md caught up to PR 881.
- Flaky tests KP-34, KP-39, KP-57 are done (Kiva's go 2026-12-18 01:31Z): KP-34 was an app bug (the opening's check
  ran beside a save, one edit got two History entries); KP-39 was KP-53, fixed by PR 828; KP-57 measured the Feedback
  panel in the instant before it is placed again. KP-58 not reproduced; its test hardened, still watched.
- KP-60, KP-62 and KP-33 are done (Kiva's go 2026-12-18 00:58Z): a comment with the same words as an open card is
  only skipped within 10 minutes and against the card's words now; Pick from before is fresh per draft; History's list
  draws send and reviewer notes with their formatting. Next in Known problems: bundle 2 (KP-61, 63, 64, 65), then 3.
- KP-69 and KP-70 are done (Kiva's go 2026-12-18 00:32Z): Print frees pictures made after it closes; the stitch loop
  check takes the clips in line order. Dependabot's CodeQL 4.39.6 (PR 868) went in the same PR.
- Code audit 2026-12-17 evening over PRs 861 to 878: KP-68 fixed (the lock read from the older save the History ring
  is on, archived scripts' replies, "Show all N", a typed ⚠); KP-69 and KP-70 logged for Kiva to rank.
- AP-80 is done (Kiva's picks and Go 2026-12-17 22:28Z): an Archived status. ⋯ › Archive script, read-only with a
  grey bar and Unarchive (puts back the status it had); the list's little archive icon lists archived scripts.
- BX-13a is done (Kiva's go 2026-12-17 21:43Z): the small example shows a named collage layout, two pictures taking turns
  in one place, a crop, two clips on top as layers and a saved lesson; the storyboard hides cut words and switch lines
  under Cover. BX-13b is done too: the big example shows them on its NASA rows (new release by the Big example
  workflow).
- KP-67 is done (Kiva's go 2026-12-17 21:47Z): the Resolve XML sizes insets and collage pictures as real Resolve
  reads them (against the picture fitted to the frame), and the zip has "How to open.txt". Kiva confirmed in Resolve.
- KP-66 is done (Kiva's go 2026-12-17 20:20Z): clips on top cut in on their frame; the ones due within 1.5 s are
  made ready hidden, and a clip with no frame yet leaves the one before it standing (lib/onscreen.ts `insetsSoon`).
- HI-12 is done (Kiva's picks and Go 2026-12-17 18:49Z): the History ring is you. Dropped on an open line's newest
  save you work there; on an older save Write, Review and Assets show it read-only (amber bar, `OlderSave.svelte`).
- SW-1 stitches step 1 is done (Kiva's go 2026-12-17 18:26Z): SW-1a the words and timing (PR 869, lib/stitched.ts),
  SW-1b the timeline's end handles, threads, spots and the panel's stitch list (lib/stitchspots.ts,
  screens/StitchLayer.svelte; the panel's list is ClipTiming.svelte since SW-2).
- The open stack's "+ Line placed by hand" button is gone (Kiva's ask 2026-12-17 16:01Z), and AS-29d (Kiva's go
  21:48Z): the open lines' names stay at the timeline's left as it scrolls, a tag in front of the clips.
- CM-5b is done (Kiva's go 2026-12-17 01:43Z): where Replies to you show is a choice (Settings › Script list: In For
  me, Their own tab, Off), and a one-time helper card on the list asks it (`replies-ask`, Intro's `choose`).
- EX-31 is done (Kiva's go 2026-12-17 12:39Z): printed exports hide file names at first (a File names tick on Print and
  the storyboard), and the sheet prints video, TIFF and PDF pictures; video stills carry a play mark and length.
  EX-32 (a Word file's page as shown, docx-preview in the sandbox frame) is next if Kiva wants it.
- Code audit 2026-12-17 over PRs 792 to 859: KP-60 to KP-65 logged in ROADMAP.md (unbuilt, for Kiva to rank);
  the one clear bug (a window or screen whose file failed to fetch left the app stuck) fixed with lib/lazy.ts.
- TL-1 is done (Kiva's go 2026-12-17 01:11Z): the timeline's Drawer · Full · Big preview switch beside View, the `
  key and Esc; one timeline shown three ways, kept in step.
- KP-59 is done (issues #846, #849): Feedback's picture of a scrolled box (the timeline's drawer scrolled down) is
  laid out as the page is, so the orange outline is round the part clicked again, not 160 px above it.
- IM-1 is done (Kiva's go 2026-12-16 23:15Z): the script screen and its rare windows are fetched when opened; the
  start download is 214 kB brotlied (was 497). IM-4 is done: a window keeps the keyboard (lib/behind.ts). IM-5 is
  done: tests/unit/contrast.test.ts holds the contrast floor.
- CM-9 is done (issue #778): the same comment written twice shows as one card that resolves together; a write
  that failed after landing counts as written, and the same comment isn't sent again while open.
- BX-12 is done (Kiva's go 2026-12-16 23:15Z): the big example's folder also holds the small photosynthesis episode
  and its template, written by `fillScripts` (lib/example.ts).
- AU-16 is done (the user's go 2026-12-16 23:58Z): a mute button on the timeline preview's bar, kept in this browser.
- CM-3 and CM-10 are done (the user's go 2026-12-16 23:41Z): a hand Resolve keeps how the comment's line changed;
  a new comment on words an earlier change put in warns, with the earlier wordings (#787).
- BD-1 is done (Kiva's go 2026-12-16 23:43Z): Export / Share > Storyboard… prints one frame per cut in reading order,
  read from the video's own plan (lib/storyboard.ts). BD-2 (a timeline button) is
  saved for later.
- SM-6 is done: ticked steps live in docs/roadmap-done.md; ROADMAP.md keeps open steps and Decisions (75 kB).
- KP-53 (speed check scrolls back to the top, PR 828) and KP-54 (Find's jump holds its row, lib/reveal.ts) are done.
- KP-56 is done (issue #826): Export > Print / PDF's scroll bar sits at the shrunk page's right edge again, not
  mid-page.
- AS-29c is done (the user's go 2026-12-16 22:50Z): the Now badge sits on the ruler just right of the playhead's dot.
- AS-33 is done (the user's go 2026-12-16 22:04Z): Replace in a picture's Edit window puts a newer version in its
  place (turn and crop kept); other rows using the old file are offered, not changed.
- AS-32 is done (the user's go 2026-12-16 21:14Z): several files added at once join what the row is (lib/addas.ts),
  Add as in Reuse a file, and the clips on top take several at once.
- AS-31 (swap a clip between the row's pictures and the clips on top, the user's go 2026-12-16 20:06Z, picks: Use as
  and drag, "stays where it was"): AS-31a Use as is done (lib/swap.ts); AS-31b the one picture line in the row
  panel (places as boxes, Use as only for the picked picture; Kiva's go 22:50Z) and AS-31c (the Clips on top box at
  the end of that line, ↳ on wrapped lines) are done.
- AS-7b is done: a picture's Edit window copies turn and crop from another edited picture (Kiva's picks 2026-12-16).
- AS-30 (clip unification steps 3 to 7, Kiva's go 2026-12-16, spec /mnt/project-files/unify-3-7/handoff.md): AS-30a
  (collage layouts, places by hand, saved layouts), AS-30b snapping, AS-30c Fit its turn and AS-30d (preview drag and
  handles, the clip-on-top panel in columns; Fit its turn now fills the gap to the next clip, Kiva 18:42Z) and AS-30e
  (the `place` word) are done; the playback, cuts and export check the user asked for (2026-12-16 18:09Z) is next.
- ST-1 (Settings in groups by where a person looks, the user's go 2026-12-13) is done.
- ST-2 is done: Speed sensors are their own section in Help, now named Help and debugging (the user's ask, 2026-12-14).
- Filed bugs (the user's go, 2026-12-13): NV-1 is done (Reload saves from the moment the script shows); KP-30 is
  done (one `parseVersion` that mends repeated row ids); KP-27 is done (a double Stop or Esc after Stop no longer
  sticks on saving; a deleted take stays deleted); KP-24 is done (a fold keeps the rows it didn't change, and the cursor); KP-28 is done (skims made again after
  24 newer); KP-16 is done (tests for the shared folder's clean-up, the export's missing files and saving sources;
  a source no longer writes over a teammate's of the same title).
  The Welcome back button's missing space ("OpenVideo Scripts") is fixed (the user's ask, 2026-12-14).
  KP-32 is done (a script left while it still opens no longer says you are editing it).
  HI-8 is done (History's timeline labels only the dots with room, the rest on hover; the user's pick B, 2026-12-14).
  KP-33 is done (the timeline stays on the bottom edge of a short script with a side panel open).
  KP-36 is done (every timeline waveform has its bars spaced alike on screen; the user's pick A, 2026-12-14).
  SB-29 is done (a clip's run-on joined to its tile in one outline; a long clip stops at its row's end by default).
  SB-31 is done (away from 1×, a bubble beside the timeline's length says how long it takes to watch; the user's pick A).
  SB-30 is done (a row's length set by hand from its voice-over box, any row, amber warning on a take or read
  time; the script's length for every silent row in its front matter; a pencil helper; the user's picks 2026-12-14).
  KP-37 is done (the MP4 export shows what the timeline shows: a collage's videos keep their edits, a covered clip
  starts partway in; the user's report 2026-12-14). KP-38 (Left out drops silent rows) waits to be ranked.
  KP-43 is done (Ctrl+Z right after a take shows undoes it; the voice.spec double-Stop flake's cause).
  KP-55 is done (the user's report 2026-12-16: timeline menus closing and things moving; their picks: the drawer keeps
  one height, the clips on top close only when asked, Pin gone).
  KP-44 is done ("Loading videos" shows only after half a second, so View no longer jumps at cuts; the user's pick A).
  RV-34 is done (Review's pictures carry their names on hover, as in Write, the user's pick 2026-12-14).
  PW-1 is done (the page stays still behind any open window; the timeline no longer unfolds behind one; the user's
  pick 2026-12-14).
  AS-24 is done (a clip's speed uncapped: 0.05× to 1000×, stepped where a browser can't play it; the user's ask 2026-12-14).
  EQ-3 is done (the user's report, 2026-12-14): MathLive's ☰ menu closes on Esc, ☰ again or a click in the
  equation; its keyboard no longer covers the row; ∑ Equation adds an empty one (samples gone). EQ-4 is done by SP-1a.
  SP-1a is done (our own spell check, Harper, in Write's boxes: click an underlined word for fixes, Ignore, Add to
  the script's words; the user's picks 2026-12-14). SP-1b is done (the same in Planning, comments and the wiki).
  Each in ROADMAP.md "Known problems"; at most two building at once.
- Open GitHub issues gone through (overnight 2026-12-16): #789, #790, #791 fixed (KP-47..49, PR 792), #780's
  opening fixed (KP-50, PR 793); features logged as CM-1..9, RF-1, WK-2, TA-1, with BD-1, DR-1..3 (storyboard and
  drawing). #778 waits on details from the user; #779 is KP-52 (the user's picks 2026-12-16 are being built: done #779, KP-44 B, AS-19, WK-2, CM-1, CM-4, CM-2 B, CM-5, CM-6, CM-7, CM-8; RF-1 lock, cue and Quick fix). Plans: /mnt/project-files/overnight-1216/decisions-issues.md.
- LY-1 is done (one order for what floats, the user's picks 2026-12-14: every window and the big view drawn at the
  page's top level, so Reuse a file from the inset track covers the big preview; the big preview keeps clear of side panels).
- AS-16 (the asset browser up to modern editors, the user's go 2026-12-13): four steps, one PR each. AS-16a (kind
  chips, forgiving Find), AS-16b (Space to look, arrow keys), AS-16c (List view, right-click, Rename in Assets) and
  AS-16d (sound waveforms, hover to hear) are done: AS-16 is finished. AS-17 (clearer controls, the user's picks: a
  double-click shows a file big, Lucide icons with tooltips, the big view only views, the Assets tab shows big) is done.
- AS-18 (quick-add missing assets, the user's picks 2026-12-14: Add on a note still to find, named after the note;
  Find it… on a missing file) is done. AS-19 (use the add menu's style elsewhere) waits to be ranked.
  AS-20 is done (Speed / Length / Fit the row for a clip in its Edit window, the user's pick B, 2026-12-14).
- HI-9 is done (delete a version or branch with nothing of its own yet, with Undo; the user's ask 2026-12-14).
- AS-25 is done (several inset clips at once, each in its own place, and a place set by hand from the frame in
  small; the user's ask 2026-12-16). How insets show on the timeline was built three ways for the user to pick one.
- AS-26 is done (the user picked way A, 2026-12-16, PR 794 after a fresh-eyes review): the inset clips as strips on
  the Pictures track that open upward into a line per place (screens/InsetStack.svelte, lib/insetstack.ts).
- Unification (the user's go for steps 1 and 2, 2026-12-16): AS-27 is done (a clip on top runs on or stops, the row
  clip's choice and words, `RunOn.svelte`); AS-28 is done (cuts at a time in a row's sequence, `TimeCuts.svelte`). AS-29 (handier stacked
  insets, the user's go 2026-12-16): AS-29a is done (editing the stack: open on a click, Pin, Now badge, preview
  outline, drop from the computer, drag to another line, both ends trim, no overlaps); AS-29b is done (lines as
  layers, `layers:` in the front matter). Steps 3-7 of the unification need a new go.
- AS-22 is done (an inset track of clips, picture-in-picture, the user's picks 2026-12-14: its own track, four corners
  and S / M / L, sound off). AS-23 (drag the box freely) waits to be ranked.
- Locked against getting worse (the user's go, 2026-12-15: automatic guards only, all four): LK-1 (import rules,
  `npm run imports`), LK-2 (size ceilings: sizes.test.ts, `npm run size`), LK-3 (a test floor: `npm run floor`) and
  LK-4 (eight more locked pictures: lockedlooks.spec.ts) are done.
- AS-12b is done (the collage line's join button is one chain, open or closed, held square; the user's pick, 2026-12-14).
- HI-10 and HI-11 are done (#780, the rest, Kiva's go 2026-12-16 23:43Z): "You are here" in History, Back to where I
  am, the top bar's own branch first with the other branch's review as a link; open comments come along on Split Off,
  and a closing join folds the closed branch's other open comments under Open (`SetAside.svelte`).
- ME-3 is done (Kiva's picks and Go 2026-12-19 01:19Z): Credits shows each person's dot; a click on it adds or changes a
  picture for someone with none or with a helper's (`pictureBy`), never over their own (lib/people.md).

## Next
- Simpler code: SM-1, SM-2 and SM-4 are done, SM-5 was looked at and left; SM-3 and SM-6 wait to be ranked.
- UI style: UI-1 to UI-7 are done; the user fiddles with the design system artifact and each change lands in
  tokens.css (ROADMAP.md "A new UI style").

## Waiting on the user
- PP-1 to PP-11 (script, draft and storyboard research, 2026-12-23, ROADMAP.md): Kiva to rank; PP-1 to PP-4
  have mock-ups and cards in the thread "Research what makes the best script and storyboard tool".
- The work-PC check list: Part 1 (speed) read 2026-12-14 (KP-12; PB-23 not fixed there, KP-41, KP-42); Part 2's
  16 checks (KP-1) and edge://gpu on the work PC still to come. A real headphone unplug (PB-27) on the home PC.
- WK-1 (a wiki calculator's picture into the files): Take a picture and Replace tried in real Chrome or Edge
  (docs/known-gaps.md).
- AP-36: which pop-up opened away from where they looked (they don't remember; open until seen again).
- Unranked ideas: IM-1 to IM-6, FT-1, ME-2, PL-2, SM-3, SM-6, AS-19.

## Standing notes
- New problems go in ROADMAP.md "Known problems" (KP-*), not only docs/known-gaps.md.
- README is short: a feature's line goes in docs/features.md (readme.test.ts). A new file in src/screens/ needs a
  `- **Tour:** none.` line or a `tourStep` card (tour.test.ts).
