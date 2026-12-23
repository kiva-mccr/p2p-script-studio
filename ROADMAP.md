# P2P Script Studio roadmap

Every step, what was asked, what was built and what was picked, and the decisions. `[x]` built, `[ ]` planned,
`[-]` on hold, `[?]` a tentative idea, not planned. IDs are stable: tick `[x]` as steps land and never renumber.
Done steps live in docs/roadmap-done.md under the same headings (SM-6): search there by ID; move a step there once
it is ticked.

Goal: a free web app where a small team writes three-column educational video scripts, reviews them with comments
and suggestions, keeps every version, and exports them for production.

### Guardrails (promises, not suggestions)

- Minimalist: easy to use and to understand where you are. Navigation is the folder name (back to the list) and
  one switch: Write · Review · History. No permanent sidebars (Planning, Comments and Wiki are tabs that dock to a
  side and fold away, DK-1), no nested menus.
- Free to run: GitHub Pages only. No server, no database, no sign-in, no paid service.
- Private content: scripts and assets stay in the team's shared folder (a Windows mapped network drive;
  OneDrive works too), never in this (public) repo, never uploaded anywhere. Captions run in the browser.

### Constraints that shape the plan

- A web page can only open a folder the person picks (File System Access API): Chrome and Edge on desktop only. The
  browser remembers the pick; a link carries the script's path inside that folder (`#/Episode-03`).
- OneDrive syncs in seconds to minutes, not live: saves are separate small files so two people rarely collide.
- Git cannot live inside a synced OneDrive folder, so the app keeps its own history files.

## Phase 1: script format

## Phase 2: the core app

- [ ] **AP-21** Set-up help for other ways of syncing (asked by the user, later): the "Before you start"
  instructions for OneDrive, Google Drive, Dropbox, a network drive …, with screenshots so they are easy to follow.
  Mock-up first.
  Risk: screenshots of other services go stale as their sites change, and each sync service treats the app's
  small files differently ("online only" placeholders are unseen even on OneDrive, KP-3).
- [-] **AP-26** Dropped by the user (2026-11-13), axed for good (2026-11-14): the scripts now live on a network drive, so working offline matters less. Opens without wifi (asked by the user; explore first): keep the whole app in the browser (a service
  worker caching its files) so it opens and works offline. The scripts are already on the computer through the synced
  folder; OneDrive catches up once back online. To explore: how an update reaches people (a new version on the next
  visit), and what stays online-only (Follow my voice's first model download, links, Copy for Teams).

## Phase 3: review

## Phase 4: exports

- [ ] **EX-14** Follow my voice, smoother still (asked by the user: "still a little choppy, much better though").
  Shelved by the user. Ideas, to measure on the user's computer first: a gentler catch-up and a longer window for
  the pace; scrolling by the line's real height instead of its share of words (a long line moves faster); allowing
  for the half second each hearing takes; the next words of the script given to the model as a hint (Whisper takes
  one, Moonshine doesn't), so fewer misheard words pull the marker.
  Risk: it can't be measured here (the models don't run in Claude's container), so every change needs Kiva's voice
  and computer, or it becomes guesswork.

## Phase 5: later (asked by the user; mock-ups agreed before any of these is built)

- [ ] **AU-6** Quiet the hum in the pauses of a take (a noise gate between words; suggested while fixing AU-4).
  Shelved by the user: "we can come back to that much later".
  Risk: a gate can clip soft word ends and breaths that belong to the line; there are no real takes to tune it on (KP-7).
- [ ] **AU-12** Soften mouth clicks and turn breaths down in takes (asked by the user, 2026-11-22; board 96). Shelved
  by the user (2026-11-25): no real takes to tune it on, and worried it could harm the sound. Two switches in
  Settings > Voice-over, both on: clicks found as spikes a few ms long and filled in from the sound either side (de-click),
  breaths in the gaps between phrases played about 12 dB quieter, never cut. Like the crop, applied when played,
  joined or exported; the webm stays whole, so old takes get it too. No model, no download.
  Risk: as above, harming the sound; it needs real takes first (KP-7).

- [-] **AP-35** A "What's new" tour (asked by the user; shelved by the user, 2026-11-14): every so often, after updates that add features (not
  fixes), the app shows a short tour of just those new features the next time it is opened, with a Skip button.
  Related to AP-34 (the tutorial per tab), and could reuse its tour. Mock-up first.
- [-] **EX-17** A shoot checklist (suggested; shelved by the user, to talk through later): the asset list (EX-6) with
  shared tick boxes for each row's on-screen shots and files, for the day of filming.
- [-] **AP-45** Dictate dialogue into a row (suggested; shelved by the user, 2026-11-14, to consider later): speak into
  the row you're in, using the in-browser Whisper that Follow my voice already runs.
- [-] **AP-46** Whose turn on the script list (suggested; shelved by the user, 2026-11-14): a small "with Sam" or
  "due Fri" tag on each script card.
- [-] **EX-20** A shot list from On screen (suggested; shelved by the user, 2026-11-14): a one-click export of the On
  screen and Images columns as a checklist numbered by row, for a shoot day. Close to EX-17.

- Ideas for less network drive traffic (asked by the user, 2026-11-15; proposals only, waiting for the user's ranking).
  Measured after PF-1 to PF-7 on the made-up folder, simulated drive (10 ms a folder call, 30 MB/s): with the big script
  open and nothing happening, each 5 s round makes about 230 folder calls (2,000 History names listed about twice, 400
  comment names, 150 take notes opened to look at their date), so the folder never goes quiet; a later visit opens all
  400 comments again (about 1,200 calls); a new computer opening the big script reads all 2,000 versions (about 6,000
  calls, 100 MB). Gains below are estimates from those counts, not measured on the real drive.
- [ ] **AP-68** A mobile version (asked by the user, 2026-11-23): the app on phones (and tablets), not only Chrome
  and Edge on desktop. Phone browsers can't open a shared folder (File System Access API is desktop only), so it needs
  another way to reach the scripts. Approach discussed with the user (2026-11-23):
  Risk: it breaks two guardrails (no sign-in, desktop only), doubles what must be tested, and iPhone may clear work
  kept only on the phone.
  - An installable PWA (add to home screen), not an App Store app: no Apple developer account or review.
  - Storage: the browser's private storage (OPFS) on the phone, plus pickers that connect to cloud services:
    GitHub (the best fit: scripts are Markdown and versions map to commits), Google Drive (its Picker with the
    `drive.file` scope, so the app sees only files it's given) and OneDrive (Microsoft Graph's file picker, which
    needs an app registration).
  - Network drives only over WebDAV or through a helper server: browsers can't reach SMB shares.
  Changes to what's settled, for the user to decide before it's built: the cloud connections mean a sign-in and the
  scripts going through those services, against "no sign-in" and the local-only folder (Guardrails, Decisions), and
  "Chrome and Edge on desktop only" (Decisions); the policy (SE-1) and For IT (SE-8) gain their addresses. Pitfall:
  iPhone (Safari) may clear a PWA's storage after weeks without use, so work kept only in OPFS can be lost there.
  Mock-ups and what it does on a phone (read and comment, or write too) come first. Follow my voice on a Pixel 8
  (issue #24) is a related shelved bug.

### UI audit (asked by the user, 2026-11-15)

Things that move the page, hide or lose work, or surprise, found by reading the code and trying the example on the
live site. Ranked by how much they could hurt; the user picks which to fix (mock-ups first where the look changes).
"Seen" means it was reproduced on the live site; the rest are from the code.
Mock-ups agreed by the user (2026-11-15): board 72 (Undo toasts, but the × in Outdated stays as it is), 73, 74, 75.
Fixes with no new look (UX-3, 5, 6, 8, 9) need no board.

- [x] **AS-37** The Assets tab as an asset browser (Kiva, 2026-12-19: "Assets just generally needs a way to browse the
  assets using an asset browser... Tab needs updating"; mock-up https://claude.ai/artifact/5xcYFcs9XK9MWVszpzke9f;
  Kiva's picks: tiles first, what needs doing in a band on top, a This script / Every script switch in the tab).
  No new library: the parts are Reuse a file's.
  - [x] **AS-37a** The tiles moved out of Reuse a file into one shared part (screens/FileTile.svelte,
    lib/tilepics.svelte.ts), nothing visible changed.
  - [x] **AS-37b** The Assets tab draws them (screens/Assets.svelte, AssetNeeds.svelte): tiles first or a list
    (remembered), what needs doing in a band on top with a "Needs doing" chip, row numbers on each tile, arrow keys,
    Add / Find it…, Order, Rename and "Not used in any row" kept. A row's words show under a file in the list only.
  - [x] **AS-37c** This script / Every script in the tab (Kiva's pick: a switch in the tab): Every script draws the
    script list's Files browser in the page (screens/SharedFiles.svelte, `inline`), this script's files first; it
    starts on This script each time.
- [x] **AS-16** The asset browser up to modern editors (Kiva, 2026-12-13: "make sure it has all the features someone
  would expect from a modern editor"). Mock-up https://claude.ai/artifact/AFXYLLyV5izy86qxVaK93S; Kiva's picks: all
  four steps, one PR each; no tile sizes (Grid / List only); no Sort menu, List's headings sort; no details pane, the
  details are List's columns and Space opens a file big in our own previews (not GLightbox); Find forgives typos
  (uFuzzy). Libraries: uFuzzy, TanStack Table, wavesurfer.js, Tabster (for the arrow keys), bits-ui (in). Not taken: SVAR File
  Manager (a folder-tree explorer with its own look), PhotoSwipe (no release since 2024), exifr (none since 2022).
  - [x] **AS-16a** Kind chips (All, Pictures, Videos, Sound, Documents, Links, Not in any row; one with none left out)
    and Find over a file's name and its rows' words, typos forgiven (lib/browse.ts, uFuzzy 1.0.19), in Reuse a file
    and the Assets tab. Recorded takes are never listed (they are in `voice/`; Kiva: "sounds should only be the
    manually uploaded ones"). Also: browse-only Files no longer says "Shift+click ticks a run".
  - [x] **AS-16b** Space or Look opens a file big in our own previews (screens/LookBig.svelte: the photo itself, a
    video or sound in the one player, a PDF's page 1, a text's first lines), ← → go through the files, Enter ticks, Esc
    closes only the look; arrow keys move across the tiles by Tabster's Mover (lib/tabgrid.ts; roving-tabindex was
    checked and left: a fixed column count, an unreachable last row, a debug log in its published file); Ctrl+A ticks
    every file shown.
  - [x] **AS-16c** Grid / List in Reuse a file; List (screens/FileList.svelte, TanStack Table) shows kind, length,
    pixels, file size and the rows, read from each file's start only (lib/fileinfo.ts: image-size for pictures,
    Mediabunny for video and sound); its headings sort on a click and reverse on a second. Right-click a file: Look,
    Tick, Open. Rename in the Assets tab (Kiva's card, Claude's pick: there only), F2 or right-click, every row
    rewritten, one Undo (AS-10's `renameAsset`).
  - [x] **AS-16d** Sound tiles: a waveform, hover to hear and scrub (screens/SoundWave.svelte: wavesurfer.js 8.1.2,
    BSD-3, and its Hover plugin, playing through MediaPlayer; its one `<style>` allowed by hash in the policy).
  - [x] **AS-17** Clearer controls (Kiva, 2026-12-13: "I don't like the 'Look' button for assets, I feel like the
    controls need to be more intuitive"; mock-up https://claude.ai/artifact/UeyNW1pL1jxPbmq8Pax9go). Kiva's picks: B,
    a click picks and a double-click shows it big (a double-click added one file before); the Assets tab and Files
    show a file big on a click (a new browser tab before); Lucide icons with tooltips (`@lucide/svelte` 1.91.0, ISC;
    tooltips by Bits UI, already in: screens/IconButton.svelte) for See it big (the word "Look" before), Grid / List
    and the big view's arrows, × and open in a new tab; and "view should just view": the big view has no Tick or Add.
    Not taken: Tabler and Phosphor icons (as good, Lucide is the most used), our own drawn icons (more of our code).
  - [x] **AS-18** Quick-add missing assets (Kiva, 2026-12-14: "assets still to find or fill should have a quick add
    feature to add them in"; mock-up https://claude.ai/artifact/6y7zEg1CAirZTadsYYsNfK). Kiva's picks: A, an Add button
    on each note still to find in the Assets tab (Choose a file…, Reuse a file…, Paste a link; or drop a file on the
    note), filling every row that has the note, one Undo; the file named after the note; missing files too (Find it…
    copies a file in under the missing name, so no row changes). screens/QuickAdd.svelte, screens/AddMenu.svelte
    (Bits UI's menu), lib/fill.ts. No new library: Uppy, FilePond and browser-fs-access are made for uploading to a
    server. Not taken: B, a "Fill one by one" window; Add on the note's chip in Write.
  - [x] **AS-19** Done 2026-12-16 (Kiva, 2026-12-14: "I adore the add dropdown style, we should use it more
    elsewhere"; the user's pick A, mock-up https://claude.ai/artifact/4LoL1jYoAZxX3Bzy4zKDSd): a row's + Add in Write
    is the Add dropdown (AddMenu): Choose a file…, Reuse a file…, Paste a link, Describe what to find. The last two
    open one small box in the cell; nothing else unfolds. It shows on the row's hover, as + Add did; drop and Ctrl+V
    work as before. A helper since 2026-12-17 (Kiva: "Maybe as a helper??"): `row-add` in Settings › Help and
    helpers, off = the plain grey + Add with its form. Pick B (the same button for + Add row / + Add section under the script) is left for later.
  - [x] **AS-20** Speed a clip to a length, or fit it to its row (Kiva, 2026-12-14: "duration selection for speed up,
    maybe even allowing locking the duration to the auto extracted based off audio or the read time"; mock-up
    https://claude.ai/artifact/MtjGmuR7Cf2UpNauZnebYQ). Kiva's picks: B, Speed / Length / Fit the row in the Edit
    window; fitting slows a short clip down too; past 4× it plays at 4× and the row's clip choice covers the rest.
    Built so: Length works out a plain speed from the seconds typed; Fit the row writes `fit row` and plays the cut
    in its row's voice-over, else read time, or its turn in a sequence or collage, worked out wherever it plays (tile,
    timeline, preview, video export, Resolve / Premiere's Time Remap) so it follows a new take or new words; Review's
    tiles too. A row with no take and no dialogue fits to its placeholder length, as the timeline lays it out. No
    library: one division. Not taken: A
    (a length typed once only), C (a length box with a lock).
  - [x] **AS-24** Uncap a clip's speed (Kiva, 2026-12-14: "Uncap the speed please"; was 0.25× to 4×, AS-20's "past
    4× stays 4×" pick changed by it). Guards only: 0.05× to 1000× (never 0 or less), on the slider's typed value,
    Length and Fit the row. Past what a browser element plays (1/16× to 16×) the timeline's preview, Preview and the
    Edit window step the paused video by seeks on their clock (on time, choppier). The MP4 export decodes the frames
    it needs at any speed; its sound is stretched (WSOLA) at any rate; Resolve / Premiere get the Time Remap speed
    (their box takes up to 100000%). The script's playback speed stays 0.25× to 4×. No library: guards and a branch.
  Ideas left out (unranked): tags / bins / favourites / a Recent group; dragging a tile straight onto a row (the window
  covers the page); dropping files into the browser without a row; a "same file in 3 scripts" badge.
  - [x] **AS-22** An inset track of clips (Kiva, 2026-12-14: "I need a feature to inset essentially another timeline
    worth of clips"; mock-up https://claude.ai/artifact/3HsmZJ5VJM88NjRZhgXMPT). Kiva's picks: A, its own track (not B,
    an inset per row, nor C, another script as the inset); four corners and S / M / L now, free drag later; sound off.
    Built so: a lane "Inset" under the voice-over; each clip starts where it is put and runs its own length across
    rows; drag to move (it goes to the row under it, its Files line with it), drag its end to trim, ← → and Delete;
    + Add puts a picture or clip at the playhead. Kept on the row where it starts: its file a Files line marked for the
    timeline (its cut, speed, crop there as any clip's) and `inset <path> from 1.5 s for 6 s top left small` in the
    Timeline line. It plays muted in a box over the timeline's preview, in the MP4, and on a track of its own above
    the others in the Resolve / Premiere zip (`insetBox`, lib/collage.ts). No library: the preview's own player, the
    export's own drawing and the XML's stacked tracks already did each part.
    - [x] **AS-22b** Reuse a file for an inset (Kiva, 2026-12-14: "The inset needs to be able to reuse from the asset
      browser"): the inset track's Add is the Add dropdown, Choose a file… or Reuse a file… (one file).
    - [x] **AS-22c** Inset quick fixes before the rework (Kiva, 2026-12-14, mock-up
      https://claude.ai/artifact/BHy2yHa9knCqD262s3chsj): snapping to row starts, run-on ends, the playhead and other
      insets (Alt drags freely); a delay box; an inset waits for a clip running on under its row (`over run-on` when
      unticked); Edit… on the inset panel.
    - [ ] **AS-22d** (side idea, Kiva 2026-12-14: "save that for later if we ever add interview support") Inset clips
      also snap to each spoken word of the voice-over. Not built.
  - [ ] **AS-23** Drag and resize the inset box freely on the preview (Kiva's pick 2026-12-14: "corners now, free drag
    later"). Inset sound, a second inset track and other box looks (round, shadow) are not asked for.
  - [x] **AS-25** Several inset clips at once, each in its own place, and a place set by hand (Kiva, 2026-12-16: a
    main clip with little clips on top "depending on the inset place", "common patterns but also custom placement").
    Clips in different places show together (the preview, the MP4, Resolve / Premiere: a track for each place); of
    two in one place the later shows, so clips one after another in a place are a sequence cut at a time. The inset's
    panel has the frame in small: drag the box anywhere, its corner to size it (`at 12% 8% size 30%`); the corners
    and S / M / L stay the common places. Dragging on the preview itself is still AS-23.
  - [x] **AS-26** The inset clips on the timeline, built way A, "little clips stacked on the main clip" (Kiva's ask
    and drawing, 2026-12-16: "a main clip and then lil clips that can lie on top depending on the inset place … if
    you hover over it [it] expands upwards so you can select and drag and edit"; one of three ways built that night
    for Kiva to pick). The separate inset lane is gone: each clip is a thin strip on the Pictures track's tiles, along
    the top for a place high in the picture, along the bottom for one low, places in a band stepped apart. Pointing at
    a strip (or focusing it, picking it, a tap on a touch screen) opens the stack upward: a line for each place, named
    ("Top left · small", "Placed by hand"), where a clip is picked, dragged, trimmed and keyed as on the old lane; it
    closes a quarter second after the pointer leaves with nothing picked. Add stays on a slim Inset line under the
    voice-over and in the open stack's corner.
  - [x] **AS-27** One switch for running on, for any place (unification step 1, Kiva's go 2026-12-16; plan in the
    morning's decisions, "a row's picture is a set of places … any place can run under the next rows"). A clip on top
    that lasts past its row's end gets the row clip's choice, in the same words and the same buttons (`RunOn.svelte`):
    "Run on under the next row" (its default, as since AS-22) or "Stop at the row’s end" (` stops` on its `inset`
    part: cut at the row's end in the preview, the MP4 and Resolve / Premiere alike).
  - [x] **AS-28** Cuts at a time for a row's own sequence (unification step 2, Kiva's go 2026-12-16; Kiva 2026-12-14:
    "sequence via a duration marker as well as words"): under Cut on a word, Cut at a time is a bar of the row's
    pictures with a line where each starts; drag a line (or ← →) to cut there at a time, Delete takes it off. Written
    among the words, `cuts at "water" 4.5 s`; a time cut needs no take or word timings.
  - [x] **AS-29** Handier stacked insets (Kiva 2026-12-16: "any quality of life changes we could make?"; mock-up
    https://claude.ai/artifact/RsbhotP5jsD5AiF1YcTJVd; Kiva's picks and go 15:36Z). Two steps:
    - [x] **AS-29a** Editing the stack: opens on a click only (a hover shows its name, place and length); Esc, a press
      outside or × Close closes it; Pin keeps it open, remembered on this computer; the playhead runs up through it;
      pointing at a clip outlines its box on the preview (dashed when not on show then); closed, a "Now" badge by the
      playhead picks a clip on show; a file dragged in from the computer lands on the line under the pointer; a clip
      dragged along its line or onto another (its place changes), lifted with a dashed landing box; both ends trim;
      no two clips overlap in one line (a moved one slides to the nearest gap, a trimmed end stops at the next clip).
    - [x] **AS-29b** Lines as layers: the top line in front in the picture (preview, MP4, XML), kept in the front
      matter (`layers: [...]`, front first); a line picked up and dragged up or down (the others slide, its clips go
      with it), or chosen and moved with ↑ ↓ in the header (a picked clip's line too, and its right-click menu);
      "+ Line placed by hand" adds an empty line on top, its box dragged on the preview (a place set by hand moves
      there with all its clips); an empty line can be taken off. (The "+ Line placed by hand" button went on Kiva's
      ask, 2026-12-17.)
    - [x] **AS-29d** The open lines' names stay at the timeline's left edge as it scrolls, a small tag in front of
      the clips that a press goes through (Kiva 2026-12-17, pick B; mock-up
      https://claude.ai/artifact/9S7uBpWW2EM9jVtj6xf1VE); the header's Add and Close stay in view too.
    - [x] **AS-29c** The Now badge moved up onto the ruler, just right of the playhead's red dot, so it is easier to
      see (Kiva 2026-12-16, same-size chips; mock-up https://claude.ai/artifact/Fq7kDD8Xn9xnSBy38rvb2i).
  - [x] **AS-30** Clip unification steps 3 to 7 (Kiva's go 2026-12-16 16:40Z, "Do B and go"; mock-up
    https://claude.ai/artifact/GTU9yViQ2HuSj6VVpgZ1GY; spec /mnt/project-files/unify-3-7/handoff.md). Five steps:
    - [x] **AS-30a** (step 3) A collage's places from ready-made layouts (two places: eight; three: five; the app's own
      first, wide or upright) or set by hand from the panel (Where: a spot card of the places, numbered and coloured,
      a click on another swaps; H and V; Size: S M L Full with a marker, or a number); + Save layout keeps one for
      everyone in the folder (`.studio/layouts/`), × or right-click deletes it, Undo brings it back. Written
      `collage big and small`, `a.mp4 at 0% 25% size 50%`; a collage without them is drawn as before. Panel
      arrangement B (Where | Size | Arrange). Not decided yet: layouts for four places or more; renaming a saved one.
    - [x] **AS-30b** (step 5) One snapping rule on the timeline (lib/snaps.ts): a row's length, a cut at a time and a
      clip on top snap to rows' edges, the playhead, cut markers and clips' ends within 8 px (never spoken words);
      Alt is exact; a dashed blue guide shows the point.
    - [x] **AS-30c** (step 4) Speed | Length | Fit its turn for clips on top: Speed from a list (a picture has none),
      Length typed (`for`; a video sped to fit), Fit its turn (`(edit: fit turn)`: until the next clip in its place
      starts, else its row's end), with a short note of what each does. Changed in AS-30d (Kiva 18:42Z, "choose for
      me based on other video editor behavior"): Fit its turn fills the gap to the next clip in its place like an
      editor's fit to fill, across rows while the clip runs on (the default), to its row's end when none follows;
      with "Stops at the row's end" it ends there at most. A use with its own length keeps it.
    - [x] **AS-30d** (step 7, AS-23) Clips on top and collage places dragged and sized on the big preview
      (PreviewBoxes.svelte): a click picks (its panel opens) and shows four corner handles (sizing from the opposite
      corner) and a middle dot (sizing around the middle); a click on the picture away lets go; box snapping to
      ¼ ⅓ ½ ⅔ ¾ full, the edges, the 4% margin, thirds, the middle and other boxes, with a yellow line, Alt exact
      (lib/boxsnap.ts). A collage place shows "1 · name" in its colour and lights in the panel. The clip-on-top panel
      in arrangement B: Where (nine spots or Custom, H, V) | Size (S M L Full, marker, number) | Timing; the small
      frame retired. Old words (`top left small`) are kept wherever a box is exactly one of them. Not built: the
      keyboard on the preview's boxes (the panel's numbers do it), handles in the small docked preview are tiny.
    - [x] **AS-30e** (step 6) The format word `place`; only rows changed get the new words (lib/placewords.ts):
      `place fills: a then b at "w"`, `place shares[ at X% Y% size W%]: a then b at 2.5 s`, `place on top[ left small |
      at X% Y% size W%]: a from 1 s for 4 s then b at 6 s`. Old words still read, a row nobody changes keeps them; a
      row changed is written whole in the new words. Each cut stays its own clip with its own time or word (for
      BD-1). Kept in the old words: cuts mixing words and times (`cuts at "w" 4.5 s`), a picture left in `same place`
      that no place lists. Place keys did not change, so `layers:` needs no rename. The inset edits moved to
      lib/insetedit.ts (timeline.ts at its ceiling).
  - [x] **AS-31** Swap a clip between the row's pictures and the clips on top (Kiva 2026-12-16 19:59Z: "easy ways to
    swap stuff between being used as a collage/sequence or inset"; mock-up https://claude.ai/artifact/BjUKe7nm4uyMfsZuWmCRtB;
    her picks: Use as and drag, "stays where it was"; Go 20:06Z). Two steps:
    - [x] **AS-31a** Use as (lib/swap.ts, UseAs.svelte, the add dropdown's style): on a clip on top's panel and a row's
      pictures line, and as "Use as: …" on the right-click of a clip on top's strip, a picture in the row panel, a chip
      in the Order line and a box on the big preview. A clip on top becomes its own place in the collage (where it
      showed, set by hand) or joins a place (plays last there); a picture goes on top at its box, from its turn for its
      turn, stopping at the row's end (a picture that filled the frame: top right, small), or the whole place goes as one
      line; a picture leaves a shared place for one of its own (layout for the new count). The other places keep where
      they showed when the count changes. Its Files line is untouched; one Undo step.
    - [x] **AS-31b** One picture line in the row panel (Kiva 21:20Z: the panel's Use as, every picture × every way, was
      "in no way usable"; 21:22Z merge the two picture displays first; mock-up https://claude.ai/artifact/CEYc4XzQaMAtni8PCqsqf4,
      her pick B "grouped by place", Go 22:50Z). PictureLine.svelte replaces the file chips and the order line: places
      as boxes in their colour, chains split, the grey join joins, drag onto a picture reorders, into a box joins, onto
      "Drop here: own place" splits out; + Add. The picked picture's bar: what it is, In the timeline, Use as with only
      its ways, Sequence/Collage, Play from here. Where lost its place tabs and names.
    - [x] **AS-31c** Clips on top as one more box at the end of the line, after a divider (line + layers mark): drag a
      picture or a place's name in, a clip out into a place or own place; a ↳ mark at the start of a wrapped line
      (measured rows, lib/linewrap.ts, no end mark). A clip on top's click opens its own panel (Where, Size, Timing).
      The first try's strip-to-zones drag (branch claude/project-thread-456qog) was left out: the box does the same
      from the row panel, and the strips keep Use as on their right-click.
  - [x] **AS-32** Pick several files and add them as the row already is (Kiva 2026-12-16 19:59Z: "I desperately need file
    selection to allow me to select more than one without selecting a group"; 21:13Z "if there is a sequence it goes in
    the sequence, if only a collage it adds to the collage"; mock-up https://claude.ai/artifact/7fr3czfj1L9c9G4Aqg4ZRL;
    Go with Add as 21:14Z). lib/addas.ts: files added to a row join its sequence, or its collage a place each (an empty
    row or one picture given several: a collage); Reuse a file has "Add as: Sequence / Collage / On top" beside Add,
    starting on what the row is. Clips on top's Add (Choose a file… and Reuse a file…) takes several, at the
    playhead, each in its own small corner (it kept one before).
  - [x] **AS-33** Replace a picture with a newer version (Kiva 2026-12-16 21:58Z: "a replace feature in the edit mode of
    pictures ... to just quickly replace it with a newer version"; mock-up https://claude.ai/artifact/GqsXUoungJY57un2EccUxG;
    picks: a menu with From this computer… / Reuse a file…, turn and crop kept, other rows "give me a choice"; Go
    22:04Z). lib/replace.svelte.ts: the row keeps its place, timing, credit and edit, only the path changes (as a
    rename does); the old file stays; the note has Undo and, when other rows use the old file, "Replace it there too".
- [-] **UX-5** Clicking a section name on the unpinned timeline still jumps the page to its first row, as clips did
  before PR #166. Fix: the same rule as the clips (jump only while pinned; "↑ Go to the row" otherwise).
  Dropped 2026-11-15: the timeline drawer (SB-4, agreed by the user) replaces Pin / Unpin, so there is no unpinned timeline.

### Security (asked by the user, 2026-11-18, issue #267)

The goal: 100/100 on MDN's HTTP Observatory, OWASP's checks, and an easy way for the team's IT to see that nothing
the team writes leaves their computers.

- [ ] **SE-12** transformers.js 4 (the speech models' library; Dependabot's #353 offered 3.8.1 → 4.3.2). The user chose
  to stay on 3 for now (2026-11-20): tests only use stand-ins for the real models, so an upgrade needs Follow my voice,
  cuts timed from the take and the example's voices checked with the real models, and the pins (SE-5) redone if the
  model files change. Dependabot skips its major versions until then.
  Risk: a major upgrade checked only with stand-in models; new model files mean new pins and a files-site publish (KP-8).
  A draft (PR 618, closed 2026-12-18 on Kiva's pick) found Whisper's word times one word late in 4.3.2 (upstream), the
  files site read as transformers.js's `remoteHost`, and ORT's wasm renamed `asyncify`; start fresh from main.

### Core rebuild (asked by the user, 2026-12-08: "the system is getting bogged down and slow with larger files, and with each new addition I get the impression we are building up tech debt")

Rebuilt in place, one stage at a time, the tests as the safety net. Nothing on disk and nothing visible changes;
no features meanwhile. The plan, its chart and a News log: https://claude.ai/artifact/7fEQde7CPF25e5z8ArvkDi. Built
in this order (the user's pick): CR-0, CR-1, CR-3, CR-4, CR-2, CR-5, CR-6.

- Flaky tests to watch (CI, 2026-12-09, passed on re-run): `copying.spec.ts:38` and `clipedit.spec.ts:91` each timed
  out once on a 5 s wait for a video's still (run 48219737415). Fix when they get in the way.
  Also `comments.spec.ts:183` (RV-18), about 1 in 40 under load on main: with the page's clock paused, a click on
  Reopen in Resolved lands but Ben's card stays resolved (snapshot: Reopen focused, no change), so the next Resolve
  never shows. Traced further (2026-12-09, CR-6): no reopen note is written, no message shows and the card isn't
  busy, so the button's click never runs at all (nothing waits on a timer). Next guess: the press and the release
  land on different things while the just-opened Resolved list settles.
  Also `editor.spec.ts:215` (UX-3), once in 468 under load (2026-12-09): the page was 92 px higher after focusing
  the Review button than just before (the rows were still settling); 96 of 96 on its own. Not traced.
- [ ] **CR-8** One of each thing (the plan's stage 7; the user, 2026-12-08: "if a type of element in style or function
  exists more than once then it should get a shared class/system/function"). Parts, each its own PR, in order: one
  media player; one window; shared styles (near-copies evened out, before/after shots of every screen, these PRs held
  for the user's review); small helpers (time, escaping, percent, outside clicks, dragging, nudging); one file
  handler with one cache; one interaction system (each object or view declares its hover, double-click, right-click,
  scroll, zoom, drag and keys; today's gestures only, plus a table of objects against gestures for the user to tick
  new ones later); one script session; one `.studio/` record store; one clock for background checks; one keyboard
  registry; one export pipeline; one undo; one settings list; one way to tell the user things; shared test helpers.
  Order agreed: CR-0, 1, 3, 4, 2, 8, 5, 6. Models: Opus, Fable for the player, file handler, script session and CR-5.
  Narrowed (the user, 2026-12-09, from the industry-practice review): CR-8 itself is players, windows (built on the
  native `<dialog>`), styles, small helpers and the file reader. Undo, the script session and the `.studio/` record
  store each get their own five-line plan, agreed by the user before building. Agreed 2026-12-09: the script session
  (one object for an open script's life, its six timers as one clock; built after CR-6) and the record store (one
  write-once store under `.studio/`, each folder a short spec, files byte for byte as today). Undo: Ctrl+Z already
  undoes everything in Write; the plan joins the toast's fallback and the People window's own undo into its list
  (comment cards keep theirs), nothing visible; agreed.
  Script session built (2026-12-09): `lib/session.svelte.ts` makes the saver, opens the script, runs every background
  look on one clock (the 5 s check, the 30 s alone pace, takes every 30 s, the "is editing" file every 60 s; one
  `EVERY` table), knows away, and closes. Editor.svelte has no timer and is 594 lines (819 before CR-6). Nothing
  visible or on disk changes. No library: a clock that counts in ticks is a dozen lines.
  Finish (2026-12-09): the rules learnt from earlier steps moved out of `.claude/CLAUDE.md` into six files in
  `.claude/rules/`, each loaded only when a matching file is worked on (tests, the script's format, screens, the
  folder, media, security and the build); five rules a look at the files can hold are now tests
  (`tests/unit/rules.test.ts`: a note beside every code file, no browser dialogs, no AudioWorklet, workers made the
  one way, no allow-same-origin). The rebuild is complete.
  Risk: each part touches many screens and is caught only by CI's screenshot tests and the user's review; long PRs
  collide with feature threads working in the same files.
  - [x] Part 1, one media player (2026-12-09): `screens/MediaPlayer.svelte` plays every video and sound a screen
    plays from a file (the file preview, an edited clip, the timeline's preview, Export's video, voice-over and
    subtitles); `lib/media.ts` holds the length and speed helpers that three files each had. Left out, with the reason
    in MediaPlayer.md: the Edit window's stage and a take's sound. One small change: the subtitles' video now takes
    its turn to sound like every other player. `oneplayer.test.ts` fails a screen that draws its own `<video>`.
  - [x] Part 2, one window (2026-12-09): `screens/Window.svelte`, on the browser's `<dialog>`, draws Settings, People,
    Credits, Reuse a file, the wiki window, the sealed app's update and Edit clip: the backdrop, title bar, ×, Esc and
    press outside, once. Opened with `open`, not as a modal: a modal would sit above Feedback and lock it out while a
    window is open (Window.md). `onewindow.test.ts` fails a screen that draws its own. Feedback now calls the dimmed
    page around a window "dialog" (was "presentation").
  - [x] Part 3, shared styles (2026-12-09, agreed by the user from before/after pictures): the dark button, the small button and every
    window's title written once (`app.css`, `Window.svelte`), and the grey line under a setting once for every Settings
    section. Evened out: Send back's dark button and the sealed update's small buttons get the same padding as the
    rest; the sealed update's and Edit clip's titles the size of the other windows'; Credits' Contact details (marked
    small but drawn full size) now small; Keyboard shortcuts' note 4 px closer. Every other screen unchanged pixel for
    pixel (the screen pictures). Left as they are, on purpose: `.hint`, `.error` and `.empty` elsewhere, whose look
    differs by place (page against window).
  - [x] Part 4, small helpers (2026-12-09): `lib/time.ts` (`clock`, `stamp`, `two`, `hex`), `lib/escape.ts`
    (`escapeHtml`, five copies before) and `lib/outside.ts` (closing a menu on a press outside, five copies). No library:
    each is a few lines, smaller than any package for it. Left as they are: dragging and arrow-key nudging (each place
    moves something different, so a shared helper would be a switch of cases) and percent (one expression).
  - [x] Part 5, one file reader (2026-12-09): `lib/read.ts` (`readFile`, `readText`, `fileOf`): every read of a file
    from a folder (over 30 places in 21 files before) passes through it, counted as `sensors.filesRead()`; a guard test
    holds it. No library: the browser's own File System Access calls are the machinery, and this is a door in front of
    them. On purpose it keeps nothing: a kept handle does not follow a file that was replaced (the example's folder),
    and a shared read could hand a reader what was there before a write. The kept media (thumbnails, videos, versions)
    stay where they are until stage 5 and the record store.
  - [x] Undo tidy (2026-12-09, agreed plan): one `undo` (lib/undo.svelte.ts) for the script's toast and the People
    window, its words and button in `screens/UndoMessage.svelte`, and the toast's deletes take back their own Ctrl+Z
    step: no copy of the blocks is kept (Write, Find and the timeline made one for every delete, paste and Replace
    all). When other steps came after it, Undo takes that one step back where it is (`Steps.takeBack`), so later
    changes stay; before, it put back the copy and lost them. Comment cards keep their own Undo. No library: this is
    the app's own list of steps.
  - [x] Record store (2026-12-09, agreed plan): `lib/records.ts`, one `shelf` per `.studio/` folder (versions,
    chapters, comments, changes, editing, notes, summary, people, news) that finds the folder, lists finished files,
    reads (null while half-written), reads eight at a time, writes and removes. Each module keeps its own names and
    which record counts. Files on disk are byte for byte as before: `studiofolder.test.ts` writes every kind with a
    fixed clock and compares with a golden folder made by the app before the change. No library: none works on the
    browser's folder handles. Left off on purpose (lib/records.md): News' own listing, the list's fingerprint, comment
    attachments.
  The local-folder feature ("Work locally and sync to the network folder", approved by the user) waits on the file
  reader and the record store: tell its thread once both are merged and checked live.
- [ ] **CR-9** Guards for the rebuild (the user, 2026-12-09, from the industry-practice review):
  Risk: CI's speed ceilings come from a runner with no graphics card, so a slowdown that shows only with a card is
  not caught (KP-12).
  - [x] After CR-4: the slowed-laptop run again (processor 4× slower), to decide whether rows skipped by
    `content-visibility` are enough or the page must draw only the rows near the screen. 300 rows: a key press went
    from 7 to 12 s behind to 101 ms (200 ms with the timeline open); work per key 322 to 127 ms; the page still holds
    64,600 elements. Asked the user whether that is enough.
  - [x] A lasting speed-guard test: rows worked out again per key and elements drawn, held to a ceiling
    (`speedguard.spec.ts`, 2026-12-09: 6 row results a key, 2,262 elements, 4,884 with the timeline open; ceilings
    about twice those).
  - [x] Before CR-8: picture-comparison tests of every screen (screenshot diffs), their pictures made on the GitHub
    runner (2026-12-09): `screens.spec.ts`, 16 screens of the example with the clock fixed, pictures in tests/screens/
    (README there: a failing run prints new pictures in its log, to be looked at and committed). Runs only in CI.
  - [x] At the end: area rules from CLAUDE.md move into rule files for their folders; the ones a test can catch
    become tests (done with the rebuild's Finish: `.claude/rules/`, `tests/unit/rules.test.ts`).
  - [x] A fresh-eyes review of risky PRs before they merge (Kiva, 2026-12-11, plan 1 of tonight-more): a PR
    touching playback, saving, the folder, branches or the format gets Claude Code's built-in `/code-review high`,
    run by a fresh agent that sees only the diff and the notes; findings fixed in the PR or answered on it
    (`.claude/CHECKLIST.md` §4, working-style.md). Looked at: anthropics/claude-code-action (an API key as a repo
    secret, billed per run), CodeRabbit and Copilot review (paid, outside the project). Tried on PB-21 (#610) and
    AR-9a (#621): run on the old commits, the skill reviewed everything merged since (hence "on the PR's branch,
    before merge"); the two runs, independently, agreed on real bugs, listed as CR-12.
  - Idea only, for the user to rank: recorded sensor sessions from teammates' computers.
- [ ] **CR-12** Bugs the first fresh-eyes reviews found on main (2026-12-11; checked in the code). Fixed (2026-12-11,
  each with a test that failed first): the stills after a deploy (`frames.ts`), the stalled take whose restart was
  refused (the rest of its row passes in silence), the sensor's 0 s word times (`hear.ts`) and the merge labels (`readings.ts`; its charts were since redrawn as SVG by RM-3, labelled by commit). Left, each
  for the thread that owns the file: the Pencils-off rename and the double-click wait (AR-7 gestures), the
  read-ahead on pause (PB-15); the filmstrip's full-size frames went with AR-4 (made at their width, in a worker); and, from the fix's own review, a restart whose `play()` never settles at all,
  since fixed (2026-12-11, Kiva's Go: given up on after 2 s like a refused one, `takesound.md`). The findings:
  Risk: a restart that never settles is only made up in a test (a `play()` that never answers), never seen for real.
  - `lib/frames.ts`: `await import('mediabunny')` and `new Input` sit outside the `try`, so a tab left open across a
    deploy (its old chunk gone) throws instead of returning null, and row stills, the filmstrip and export pictures
    fail where the `<video>` fallback would work.
  - `lib/takesound.ts` `#restart`: a rejected `media.play()` is swallowed after the watch was cleared, so the take's
    wait never ends and playback can hang on that row (both reviews, medium-high).
  - Fixed with AR-7b (2026-12-11): pencils helper off (`app.css`, `:root.no-pencils .pencil`): rename was then
    mouse-only (double-click). F2 on a name now renames it, pencil or not.
  - Fixed with AR-7b (2026-12-11): `lib/clicks.ts`: the 260 ms single-click wait is shorter than Windows' default
    double-click time (500 ms), so a slower double-click both opened the link or branch and started a rename. It now
    only does the click's job.
  - Smaller, unconfirmed: the filmstrip decodes 10 frames at full size at once (about 330 MB for 4K);
    `scripts/readings.ts` labels a merge without a PR with digits from its hash; `play.svelte.ts` reads the next take
    ahead only after 0.5 s of playing, not on pause; `hear.ts` records 0 s for word times (buffer sent to the worker
    first).

### After the rebuild: areas still to go through (the user, 2026-12-09: "we need to keep track of these so we can go through them one by one, in order of impact")

What the rebuild did not reach, or reached only with shared helpers and no speed pass. In order of impact as guessed
by Claude (only AR-1's place is the user's pick); each starts by measuring, and the order is redone from the numbers.
One at a time, each merged and checked live. A step with anything visible gets its mock-up agreed first.

- [x] **AR-5** Recording and takes (2026-12-09; measured first, perf/ar-5 in the project files; the user picked "through
  the shared player"). A take plays in the one `<audio>` (lib/takesound.ts, drawn by `MediaPlayer`), led by the script's
  player: no whole-take decode before each ▶, the browser keeps the pitch at other speeds, and the voice store's second
  player is gone. The timeline makes waveforms only near its view, two at a time. lib/stretch.ts stays for the video
  export alone. Recording itself was quick and is as it was. Not looked at, and ideas for the user to rank:
  - [ ] **AR-5a** Speech (Follow my voice, word times): never measured (the models can't run in Claude's container);
    its two workers repeated the same set-up (graphics card first, then the processor). The set-up is now shared
    (2026-12-10, lib/speechstart.md); measuring is still open, so the step stays unticked.
    Risk: how slow speech is on the work PC is unknown until it is measured there (KP-7).
  - [x] **AR-5b** Follow my voice opens the computer's default microphone, not the one picked in Settings.
    Built (Kiva's go, 2026-12-10): `lib/listen.ts` opens the chosen mic through `openMic` (lib/mic.ts) like a take;
    `openMic`'s third argument overrides a take's sound settings, so listening keeps echo cancellation and auto gain.
    When the picked mic is unplugged the default listens and the teleprompter says so, in a take's words. No library:
    one browser call.
  - [x] **AR-5c** Keep each take's waveform with the take, so the timeline never decodes a take to draw it.
    Built (Kiva's go, 2026-12-10; no library: wavesurfer.js, waveform-data and peaks.js would add code and still need
    saved points): a take's JSON keeps `wave`, the loudest sample of every 25 ms of the whole recording, made in the
    same decode as its measure (lib/cleanup.svelte.ts `waveOf`). The timeline crops and evens it out as Settings says
    when it draws (lib/waveform.ts `keptPeaks`), so the crop and the switches need no new one. Takes from before get
    theirs once, from `levelAll`, the rest of their note kept; until then, or in a folder that can't be written, the
    timeline decodes them as before.
- Code a library could replace (Kiva, 2026-12-10: "any parts of the codebase that would really benefit from being
  replaced by a library"). A survey of src/ (about 36,500 lines): most hand-written code is the app's own logic, and
  earlier steps already checked libraries for most machinery. Two small wins were found, for Kiva to rank:
  - [x] **AR-14** The four IndexedDB wrappers as idb-keyval (Apache-2.0, 6.3.0 of 2026-07-08, about 0.5 KB gzipped):
    `browserStore` in lib/versioncache.ts (History, comments, thumbs, drafts), the folder store in lib/remember.ts,
    the models store in lib/sealedmodels.ts and the record store inside lib/memfolder.ts. About 90 lines fewer. The
    database names stay, so the picked folder and kept copies survive; "a new version empties the store" becomes a
    new name (lib/formernames.ts already deletes old ones). Low risk, small effort.
    Done (Kiva's go, 2026-12-10): `idbStore` in lib/versioncache.ts is the one opening, turning a throw on open into a
    refused promise; memfolder's own write queue went too (IndexedDB runs them in order). 152 lines out, 70 in.
  - [x] **AR-15** The hand-made zip code as fflate (MIT, 0.8.4 of 2026-12-07, about 6 KB gzipped, loaded only with the
    Resolve / Premiere export and Word previews): lib/zip.ts (writing, stored) and `unzipEntry` in lib/preview.ts.
    About 80 lines fewer, and a read zip's checksums get checked. `zipIndex` in lib/sealedmodels.ts stays: it reads
    the large models zip in place by slices, and fflate would load all of it into memory. Low risk, small effort.
    Waiting (Kiva, 2026-12-10: "delay AR-15 until we are done touching the deploy, then reevaluate"): lib/zip.ts
    also writes speech-models.zip at deploy (scripts/models.ts), byte for byte the same for a lock, and its SHA-256 is
    published against a release made once; fflate writes other bytes, so the deploy would need a new release. A
    draft of the rest is in the project files (library-survey/ar15-fflate-draft.patch).
    Done (Kiva's go, 2026-12-10, after BX-7): the export's zip and the Word previews' unzip are fflate, a 10 KB chunk
    fetched only then. fflate's zip differs from ours only by the UTF-8 flag on plain-ASCII names (4 bytes a file,
    no option to set it), so the models' zip keeps its own writer in scripts/storedzip.ts, never shipped, with a test
    holding a known zip's SHA-256: the published checksum and release stay as they are.
  - Checked and not worth it: OverlayScrollbars or SimpleBar for lib/glide.ts (they jump to the mouse, and the glide
    was the point of UX-17); the browser's own private file system for lib/memfolder.ts (tried: Chrome refuses it
    on a file:// page, where the sealed app runs); zip.js for all three zip readers (about 72 KB gzipped);
    markdown-it, marked or micromark for lib/format.ts and lib/wikitext.ts (the app's own marks and `[[links]]`,
    and lib/find.ts mirrors `toHtml` letter for letter); citation-js for lib/cite.ts (a CSL engine many times the
    size of four styles); soundtouchjs for lib/stretch.ts (LGPL, and only the video export uses it);
    @floating-ui/dom for the tour card (its avoid and floor rules are its own; about 6 KB to save ten lines);
    node-diff3 for lib/merge.ts (it merges rows by id and field, not lines of text); wavefile for lib/wav.ts and
    textarea-caret for lib/caret.ts (neither released since 2022).
Pruning the leftover dead code is done: CR-11 (PR 483), with knip in Tests keeping it out.

### Known problems (asked by the user, 2026-12-11: "let's add more problems to the roadmap in general"; unranked)

What was never seen working for real, bugs found but not fixed, and open risks, for the user to rank. The full list,
one line per step, stays in docs/known-gaps.md; these are its groups plus problems found elsewhere. Open steps above
each carry a one-line "Risk:".

- [ ] **KP-1** Windows and Edge: nearly every step was seen only in test Chromium on Linux. Not seen on the work PC:
  Edge's spell check and IME in the live Markdown boxes (LM-1 to LM-3), the sealed app's Save and Open windows
  (SE-10, SE-13), picture-in-picture (PB-4), printing (EX-15, EX-18), right-click and Shift+right-click (AR-7b), the
  helpers (HP-1 to HP-9). Needs one short pass on the work PC from a check list.
- [ ] **KP-2** Trackpad, touch and pen: History's pinch and two-finger pan (HI-6), the timeline strip (SB-18, SB-28),
  Review's scroll (RV-30), holds and carries (HP-4, AR-7c, DK-1) were driven only by the test browser's mouse.
- [ ] **KP-3** The shared network drive: renames and moves (AS-3, AS-10), the news folder, chapters, kept folders and
  reads (PF-10 to PF-22) were timed with a made-up 10 ms delay; the real drive over the VPN, and "online only" files,
  are unseen.
- [ ] **KP-4** Two computers at once: every "someone else saved" case is simulated by writing files (conflicts,
  "… is editing", the keeper, branches and joins, comments, the plan, the wiki, lessons). A real two-person session
  on the drive has never been run.
- [ ] **KP-5** Resolve and Premiere: the FCP7 XML (EX-19), a collage's own tracks (AS-9) and a sequence inside a
  collage (AS-12 parts 2 and 3) were never opened in either; the voice-over .mp3 (EX-29) never played in them.
- [ ] **KP-6** Real camera files: 4K, HEVC, slowed or reversed clips, .mov and AAC. Video stills and skimming in Reuse
  a file (AS-13), collages taking turns (AS-12) and the export's pictures (RL-1) were seen only with small made-up
  clips; HEVC never decodes in the test browser.
- [ ] **KP-7** A real voice and microphone: Follow my voice, word times and subtitles (AR-5a, EX-8, CC-1), the start
  cue and loudness (AU-4, AU-11) were tuned on made-up tones or stand-in models.
- [ ] **KP-10** Older bugs found by reviews, not yet fixed: CR-12's leftover (the read-ahead on pause, PB-15).
  Done since: AP-36 (2026-12-18), RL-3a (2026-12-11), CR-12's restart whose `play()` never settles (PR 672), PB-24
  (PRs 687, 699).
- [ ] **KP-11** Time: learning mode's fading over weeks and a two-month gap (HP-6), a tab left open across a real
  deploy (CR-12), the remembered folder after Chrome takes access back (AP-25): only made up in tests.
  - [x] **KP-11a** A tab left open across a deploy (2026-12-11): a test swaps the site under an open tab (the old build's
    files answer 404); the voice-over's worker broke quietly. Now a part that can't be fetched, or the tab coming back,
    checks the site, and "A new version of the studio is live" offers Reload, which saves first (lib/newversion.md).
- [ ] **KP-12** Speed on the work PC: PB-23 (heavy shots at 10 to 12 frames a second) and the sensor's cost (PB-17d)
  wait on a reading there; CI's ceilings (RL-2) come from a runner with no graphics card.
  Read 2026-12-14 (Kiva, Erissi, Edge, the whole big example with both sensors): seen working there: row 11's
  reversed snowplough moved all row (PB-26), row 18's reversed coast never froze (it did 1.7 s on 2026-12-12), no
  black after row 19 (PB-21), every stand after a cut 2 to 49 ms (PB-18, PB-25), clips put back on their row's time
  (PB-24; every wait had 4 to 47 s of file loaded, so the card or decoder, not the drive). Not fixed: PB-23 (KP-41),
  and row 1's start (KP-42).

Found by a code audit (2026-12-11, PRs 648 to 665 read against their notes; nothing here was run in a browser):

Found by a code audit (2026-12-12, PRs 666 to 697 read against their notes; nothing here was run in a browser):

- [ ] **KP-31** The locked box can't switch off WebRTC (found 2026-12-12, PL-1a; seen in test Chromium): no policy
  directive covers it, so HTML run in sandbox.html (a wiki calculator, a plugin) could send what it is handed to a
  server its author runs. Nothing is handed to either today; PL-1b and PL-1c hand a plugin a file or the script's
  words. Held by: plugins are open source, added by a person who saw the licence and source, and pinned by
  fingerprint; the app never claims a plugin can't send anything out (lib/sandbox.md). Look again when browsers gain
  a way to block it.
- [ ] **KP-41** (Kiva's work-PC reading, 2026-12-14, not built) PB-23 is not fixed on Erissi. Heavy rows (1 to 4, 9 to
  13, 18, 19 and the hold after it) still read 7 to 8 new pictures a second against 25 to 30 on light rows (5 to 8,
  15 to 17); the graphics card is still 80 to 155 ms behind each drawing (10 to 17 ms on light rows); the page froze
  81 times adding to 6.7 s over the 96 s (28 and 3.1 s on 2026-12-11), row 18's collage a third of its 6.5 s. Row 12
  (1080p at 4x) waited 16 times with 33 to 47 s of file loaded: the decoder can't keep up. Caution: on heavy rows a
  picture reading costs 9 to 40 ms, so the budget (PB-17d) reads only about 8 drawings a second and the true pace may
  be higher than read; the freezes and the card's lag are the sound part. Odd: row 4 (surf, 720p, uncropped) is heavy,
  row 5 (the same file, cropped) light. Erissi's edge://gpu (2026-12-14): everything hardware accelerated (WebGL,
  canvas, video decode; H.264 up to 4096 px, so the 4K clip decodes on the card), 24 cores, 31 GB. So the guess "no
  hardware acceleration" is out. Edge runs on the Intel built-in graphics (Arrow Lake), not the NVIDIA RTX PRO 3000
  beside it, and that Intel chip drives four screens (the laptop's at 120 Hz, three 1080p). The user (2026-12-14): "We
  can't expect everyone to do this" (switching Edge to the NVIDIA card): the app must run well on built-in graphics,
  and a page can't pick the card itself on Windows (WebGL's `powerPreference` isn't honoured there). Since this Intel
  chip decodes 4K on its own, the slow part is likely our hand-over to the card. Next, before any build: a reading
  with the picture sensor off (its own cost), and whether PR 690's 2D-canvas copy costs more than it saves there.
- [ ] **KP-42** (Kiva's work-PC reading, 2026-12-14, not built) Row 1 after Play on Erissi: the first take stalled
  0.5 s and ran 0.4 s behind the clock all row ("play: drift" -398 ms; every later row 0 to 14 ms), so PB-15 came
  back there; the 4K clip started 2.3 s behind its row and was put back ("video: resync" 2267 ms), its cut changed
  nothing for 1 s, and it stood 350 ms once.
- [ ] **KP-58** (seen 2026-12-16 on PR 775, a pictures-only change, passed on re-run; once before on PR 728, not built)
  review.spec.ts:156 UX-9 "what you type is kept": after Suggest a change → Comment, the Comment box read "" instead
  of "Too technical?" (line 165).
  2026-12-18: not reproduced in 300+ local runs (8 to 16 at once, slowed up to 6×). The test now clicks the box,
  waits for the cursor and sees the words in it before the switch, so a typing lost on the way in (a likely cause)
  can't fail it, and a fail at line 172 now is the app's. Watch for a third time.
- [x] **KP-71** (seen 2026-12-18 in KP-58's load runs; Kiva's go 2026-12-18 02:50Z) review.spec.ts:124 "comment on a
  whole row, reply, resolve and reopen": after Reopen the list still said "Open · 0". A test race, not the app's: as
  Resolved opened (it grows) and the card just resolved slid out of the open list above it, the Resolved card moved,
  so a press begun on Reopen ended on the card and was no click (caught by logging the presses, with the drive slowed
  at random). The test now waits for the comments to stop moving, and types the reply only once its box has the
  cursor (as KP-58). Slowed drive: 300 of 300 (about 1 in 60 failed before); plain load at 8 at once: 300 of 300.


Found by a site crawl (2026-12-18: every button on Write, Review, History and Assets clicked in the example at 1024,
1280 and 1920 wide, the first visit and tour walked; test Chromium only). KP-72 to KP-76 were fixed in its PR
(docs/roadmap-done.md). Screenshots: the project files' site-crawl-1218/. Kiva ranked them 2026-12-18: KP-77 to KP-83 "Fix next", all done
(docs/roadmap-done.md; mock-ups in the project files' intuition-gaps-1218/), KP-84 dropped:

- [-] **KP-84** Dropped by Kiva (2026-12-18). (low) At 1024 wide the example's bar wraps "Open your scripts folder" to a second line, and a PDF's
  "Page 1 of 1" wraps beside its page.

Found by a code audit (2026-12-17, PRs 792 to 859 read against their notes; nothing here was run in a browser; none
loses or corrupts a script. A seventh, screens fetched when opened leaving the app stuck if the fetch failed, was
fixed in the audit's PR): all done, in docs/roadmap-done.md.

Found by a code audit (2026-12-17 evening, PRs 861 to 878 read against their notes; nothing here was run in a browser.
KP-68's four slips were fixed in the audit's PR):

- [x] **KP-69** (low) Closing Export › Print while its video, TIFF or PDF stills are still being made (EX-31, one at a
  time, Print.svelte ~66-93) keeps the stills made after closing in memory and still calls onReady. Same as KP-65.
  Fix: a `gone` flag set by the cleanup, checked after each wait.
- [x] **KP-70** (low, edge case) With one file used twice as a clip on top, the stitch loop check (lib/stitchspots.ts
  ~58, `topsOf`) can look at a different use of the file than the timing does (it gets the clips sorted by start, the
  timing takes them in line order), so a looping stitch may be written or a good one refused. Fix: build `topsOf` in
  line order, as `insetsOf` does.

Found by a code audit (2026-12-23, PRs 880 to 964 read against their notes; nothing here was run in a browser). Three
were fixed in the audit's PR: words pasted from a row (RL-1) showed as `[words](#row/id)` in History and in Approve's
Still open list; in full screen the player bar stayed faded after a pause with the mouse at rest; Images and files
kept making shared pictures after the script was left (they stayed in memory until the next script was closed).

- [ ] **KP-96** (medium-low) A Storyboard frame of a picture with no turn or crop keeps its preview's address
  (lib/storystills.ts ~62, `own: false`); once the shared picture store (lib/madepics.ts, about 1,000 pictures, the
  "Every script" search and Reuse a file count too) lets that preview go, the frame shows blank until the script is
  opened again. Fix: ask `makePreview` again on each use, or key the frame by its preview.
- [ ] **KP-97** (low) A picture that came back empty is kept for the whole time the script is open
  (lib/madepics.ts): a read that failed once over the network drive shows its chip in every view until the script is
  closed. Fix: keep only pictures that were made.
- [ ] **KP-98** (low, speed) A PowerPoint or web-page tile holds one of the two picture-making turns for up to 20 s
  (lib/boxpicture.ts, `AT_ONCE = 2`, `WAIT`): a few of them stall every other thumbnail, Write's included. Fix: their
  own turn.
- [ ] **KP-99** (low, memory) A Keynote, PowerPoint or Photoshop thumbnail reads the whole file into memory for one
  small picture (lib/madecopy.ts, `savedSlide`, `psdPicture`); those files can be hundreds of MB. Fix: read the zip's
  picture entry alone (fflate's streaming unzip) and Photoshop's own small picture.
- [ ] **KP-100** (low) A quote of the script's words (CM-7) shows its last line as `> — Row 3 · Dialogue` in History,
  the `>` included (History draws comment text in one paragraph, not with NoteText). Fix: draw it as Write's
  Comments do, once the look is agreed.

### Improvement ideas (overnight survey, 2026-12-12; the user: "check for any opportunities to better the UX/UI, functionality, speed"; unranked, nothing built)

Read in the code only, nothing run in a browser. Already rejected ideas (AP-44's Duplicate row, keys to switch screens)
were left out.

- [ ] **KP-35** (the user's report, 2026-12-14, after switching a long clip's Run on / Waits / Stop): the timeline's
  tracks were scrolled past their end (blank space after the last row) with the strip's box not at the end, and a
  grey sideways bar showed at the bottom of the drawer; a refresh fixed it. Not reproduced (22 rows, long clip on row
  19, every switch, speed edits, preview on and off, 1850 px). Lead: that bar is glide's (lib/glide.ts) on `.body`,
  redrawn only when the box or its direct children resize, so a deeper width change can leave it stale. The user
  chose to watch, not fix. If it comes back, note what was done just before. Small once seen.
- [ ] **LM-4** (side idea from SM-3, 2026-12-18) Tables in the wiki page you edit: since SM-3 an old version and a
  source's notes draw `|` tables, but the live box (CodeMirror, LM-1) still shows them as written. CodeMirror's
  Markdown already reads tables (GFM); drawing them as a grid while the caret is elsewhere is the work. Medium.
  Mock-up first.
- [ ] **IM-6** Delete a branch on GitHub once its PR merges (a repository setting the user switches on, "Automatically
  delete head branches"): 366 merged branches were left on 2026-12-12, and threads can't delete them. Small, the
  user's click.

### Simpler code (survey, 2026-12-13; the user: "any opportunities to simplify the existing codebase without sacrificing functionality?"; ranked, nothing built)

Read in the code and measured, nothing run in a browser. Already tight: jscpd finds 0.14% copied lines in src/, knip
finds no dead code or unused packages. File kinds in ~7 lists are FT-1's, so left out here. Checked and kept as
they are: KaTeX beside MathLive (MathLive drawing every equation would load far more), the gliding scroll bars
(nothing does the glide), the row window (CSS `content-visibility` would still make every row, only not draw it),
and the big files (Editor.svelte 844 lines; splitting saves no lines).

- [ ] **SM-5** Write's Comments tab and Review's comments share about 35 copied lines (jscpd): one shared part.
  Small. About 30 lines less. Risk: low; proved with pixel-exact screenshots before and after. Opus.
  Looked at 2026-12-13 and left: the copied lines are the On hold and Resolved folds, styled differently in each
  (help text in two sizes, the button placed differently), so one shared part needs a new file, its note and a way
  to pass the styles in: about as many lines as it saves. Not worth it.
- Second pass 2026-12-18 (overnight clean-up, Kiva: "review for opportunities to condense the codebase"): jscpd
  0.17% at 6 lines, 0.28% at 4 lines and 45 tokens. Done with no visible change (pixel-identical): the printed page's
  sheet shared by Print and the Storyboard (lib/pagesheet.ts), one start over for both examples, a take's JSON
  rewritten in one place (voice), History's replies drawn once. Left as not worth a new file each (under 10 lines
  saved, scoped styles to move): CollagePlaces/InsetPanel's Position inputs, ModelsOffer/SealedModels' add,
  PreviewShot's two "ready once" timers. After FT-1: lib/livemd.ts reads a file line with wikilines.ts's `fileOf`
  in place of its own copies of the two patterns.

### Queued for the user's Go (2026-12-11 evening; plans in the project files, queue-work/plans-2026-12-11.md)

New IDs for picks that had none; the others keep theirs (KP-1, RL-3a, CR-12, AR-7e, PB-23, PB-24, KP-11, AR-8, AS-6).

- [ ] **HI-7** A miniplayer in History: see and hear a version beside it. Mock-up first. Fable.

### Plugins (the user, 2026-12-11: "an external tool addon at some point… a way to take advantage of others' code and tools without rebuilding from scratch or otherwise complicating the codebase, basically HTML based plugins")

- [x] **PL-1** HTML plugins (designed and agreed 2026-12-12, mock-up https://claude.ai/artifact/1nPUZViArmHsieKuD118q8;
  docs/plugins.md): a tool someone else wrote runs unchanged in its own page inside the site. The user's picks:
  plugins come from a `plugins/` folder beside the scripts (not a list in the site, not a web address); each says
  whether it wants a tab or a window; they read and suggest only, and a file they make is saved as a new file;
  Penpal (MIT) carries the messages. The user's direction: host other people's open-source (MIT-like) HTML apps
  unchanged, with an optional small adapter of ours beside them, or apps built for the site; the licence shows before
  adding. Three steps, one PR each:
  - [x] **PL-1a** (2026-12-12) The folder, the manifest, the Plugins window and the locked box. A plugin is a folder
    of `plugins/` holding the app as published and a `plugin.json` (name, licence, source, tab or window, the app's
    file; every field checked, shown as text only). ⋯ › Plugins lists them; Add shows the licence, the source and what
    a plugin can't do, then Allow, once per browser; the site keeps the SHA-256 of the manifest and app, and files
    changed since are not run until agreed to again; Remove forgets the agreement and leaves the folder. An .html
    file dropped or chosen gets a short form and is put in the folder. A tab plugin shows in the side panel's
    Plugins tab (one tab for all of them, in Write), a window plugin in a wide window. It runs in sandbox.html
    (`sandbox="allow-scripts"`, the calculators' policy, unchanged), with stand-ins for localStorage and
    sessionStorage; the sealed file shows a note. No library needed yet (the manifest is five checked fields).
    Found while building: the box can't switch off WebRTC (KP-31), so the Add page says "add it only if you trust
    where it comes from" and never "can't send anything out".
  - [x] **PL-1b** (2026-12-12) A file in, a file out, no adapter. A row's file › Open in <plugin> hands that one
    file to the app as if dropped (into its file box when it has one), and the app's own Download (a `download`
    link to a blob: or data: address, pressed any of three ways) is caught in the box and shown as "It made <name>:
    Save as a new file on row N"; only that button saves, through `addAsset`, so always a new name. The Add page now
    says a plugin is handed a file you choose and that a harmful one could send it out (KP-31). Not caught: a save
    through the browser's save picker, a new tab or a form.
  - [x] **PL-1c** (2026-12-12) An adapter script beside the app plus Penpal messages. plugin.json may name an
    `adapter` (a .js file in the plugin's folder, part of the fingerprint) and what it `asks` for: `"words"`
    (`studio.words()`: each row's id, number, dialogue and on screen, as they read) and `"suggest"`
    (`studio.suggest({ row, field, quote, replace, why })`: a suggestion in Comments by "<name> (plugin)", accepted
    or rejected like a reviewer's). The Add page lists what is asked, and says a harmful plugin could send out the
    words it reads (KP-31). Every part of a suggestion is checked by the site; 30 at most per plugin while a script
    is open, none on a published script. Library: Penpal 8.0.1 (MIT), its box half built into sandbox.html
    (lib/boxbuild.ts), since the box loads no file. A wiki calculator gets no `studio`.
- [ ] **PL-2** (unranked side ideas, the user, 2026-12-11; not to build) Plugin candidates Kiva found, kept as
  links (private Claude artifacts, readable only by Kiva):
  - "Vignette", a professional photo editor (https://claude.ai/artifact/MezD4eCtthL58aUxjAnKsa): the user wants it
    as one of the HTML plugins for a future image editor. It carries its own libraries (flashraw, MIT, a WebAssembly
    camera-RAW reader), so its licences and size need checking first.
    Tested first (the user's pick, 2026-12-13, from a mock-up of ten ideas: https://claude.ai/artifact/JTr4w8F5jToT6ZKGVt6y9H):
    photos only, run unchanged from plugins/ with a small adapter for its Save (docs/plugins.md, "A Claude artifact
    as a plugin"); works locally and on the live site in test Chromium. Kept in the user's folder, not this repo (no
    licence stated on the page). Later, if wanted: camera RAW (its WebAssembly reader folded into the page; the box
    blocks workers, so decoding would run on the page).
  - Other first-test ideas from that mock-up, unranked: Chart maker (Chart.js), Voice clean-up (RNNoise), Screenshot
    marker (TOAST UI Image Editor), Key terms (compromise), Grammar check (Harper), Plain words, Diagram maker (Mermaid).
  - "Icons in motion" (https://claude.ai/artifact/H8GjxJhv51i8it2wRyBKMv): animated icons drawn on a grid; "could be
    cool to use", perhaps for the app's own icons or as on-screen graphics in scripts.
  - A third artifact (https://claude.ai/artifact/VYTNG7sxfM26e9qhHxCCxF): written outside the user's organization,
    so it wasn't opened; look at it with the user before filing it anywhere.

### Your name, picture and colour (asked by the user, 2026-12-12: "let's allow people to change their name, picture, and color")

Mock-up, working: https://claude.ai/artifact/8bU56GtGXSTFwY4pG1SMJZ. The user's picks (2026-12-12): edited in
Settings › You; older work follows a new name; the picture is centred, and can be placed by dragging and zooming
(the wheel too) with the rest of the photo and thirds lines showing; any colour, with a real picker
(svelte-awesome-color-picker, picked from three shown working beside Zag's and Pickr).

### From the GitHub issues and the user's overnight asks (2026-12-16; unranked, nothing built)

Plans and Claude's picks: /mnt/project-files/overnight-1216/decisions-issues.md. Bugs from the same issues are
KP-47 to KP-51 in Known problems.

- [x] **CM-9** Identical comments (same person, cell, words and text) shown as one card that resolves together
  (issue #778, after finding why they were written).
- [ ] **TA-1** Template shot sketches (SVG) that come with the app, for quick previs (issue #246). The user,
  2026-12-16: "Not now", save the idea.
- [ ] **DR-3** Drawings on footage added to the video as keyframed animation (the user, 2026-12-16). The user,
  2026-12-21: two Sketch menus, "simple for review, complex for onionskin storyboard frame by frame animation". Go
  given 2026-12-22, queued for the week after (usage). Working try-out (real Excalidraw 0.18):
  https://claude.ai/artifact/B8bxgYSRqiiFkKJG9ZjJRm; its source is in the project's files, onion-skin/. Excalidraw (MIT)
  carries it with a thin layer in Sketch; Wick Editor and SAM2D are GPL, tldraw needs a paid key, Kineograph has no
  licence. The user's picks:
  - Sketch opens on the Review note menu from Review and on the Storyboard menu from Write, with no switch. The site
    tells the plugin which tab opened it (one word); nothing else about the locked box changes.
  - Review note: select, circle, a polygon of any number of sides, arrow, pen, text, eraser; colour and line width only.
  - Storyboard: every tool, a strip of frames (new, copy, Play, speed), a row of colours always showing with any other
    colour, and a slider for any line width.
  - Onion skin: how many frames deep is chosen, before (red) and after (green) apart, fainter with distance; never
    saved.
  - Saved as a see-through WebM clip for the row, plus a picture that opens in Sketch again with every frame.
  - [x] **DR-3a** Sketch: the two menus, the polygon, the frame strip, colours, widths and onion skin. Done
    2026-12-23 (docs/plugins.md): the site tells the box the tab (`data-studio-tab`); Polygon is dragged out, 3 to 24
    sides; New, Copy and Delete frame, Play at 4 to 24 a second, `,` and `.` step; onion skin 0 to 5 deep each way;
    Save puts every frame in one PNG that opens again. Left for later, unranked: dragging frames into a new order,
    holding one frame longer than the others.
  - [ ] **DR-3b** Saving the frames as a see-through clip. First check that the see-through part holds in the
    timeline's preview and in the MP4 export; ask the user if it does not.

### Stitches (the user, 2026-12-17: "the whole idea is to make retiming automatic"; mock-ups and picks in the project files, stitch/)

A clip on top's start or end held on to a spoken word, a row's start or end, or another clip's start or end, so it
re-times itself when the script changes. Mock-up of step 1: https://claude.ai/artifact/4XF5PS6JqYzjVucGLGH5ek.

- [ ] **SW-3** Beats: a moment inside a clip stitched to a word (marked moments in a clip).

### Gaussian splats (the user, 2026-12-18: "rendering a gaussian splat"; picks and Go 2026-12-18 12:30Z: a camera move, Spark)

A 3D capture (.spz, .sog, .ply, .splat, .ksplat) in a row's Images and files, drawn by Spark (MIT, World Labs) on
three.js, loaded only when a script has one. Mock-up: https://claude.ai/artifact/J1CLN6igcuvS3jYEQEF6tb; plan in the
project files, gaussian-splat/plan.md.

- [x] **GS-1** One kept view: the Edit window (drag to look around, − / +, Use this view, Reset the view), the view on
  the Files line (`view turn … tilt … away … at …`), the tile, the timeline's block and its playing preview; the
  exports draw the view as a picture (lib/splat.ts, screens/EditSplat.svelte).
- [x] **GS-2** A camera move: a start view and an end view, glided between over the row's time (with the mock-up's
  ready-made moves: turn around it, push in, rise over it), in the Edit window and the playing preview.
- [x] **GS-3** The MP4 export draws the move frame by frame.
- [x] **GS-4** Turn it over (Kiva 2026-12-18): a splat captured on its side or upside down can be turned a quarter
  turn about any of its three axes in the Edit window; the turn is kept in the edit with the view.

### The big example reworked (the user, 2026-12-19: "I don't see enough citations in the big example it just generally needs a rework... to make a good video that uses every feature and more than once"; storyboard https://claude.ai/artifact/WLZ86DeLViGMBMieDtxvJ6, Go 2026-12-19 00:58Z)

BX-18a (the story, the sources and the citations) BX-18b (moving graphics, 3D captures), BX-18c (Review's extras, plugins, the Short) and BX-18d (the every-feature
check) are done: docs/roadmap-done.md.
- [ ] **BX-19** (idea, for Kiva to rank) The last gaps the every-feature list found in the big example: a quick fix
  and an approval (ap1) in its History, a row with two takes, and a file missing on purpose. (Sketch is in its `plugins/` since Kiva's
  "Yes" of 2026-12-19.)

### The tour and Meet the helpers fixed (the user, 2026-12-18/19: "the tour has issues too", the list in the thread; Go "thats it, go fix" 2026-12-19 22:38Z; mock-ups https://claude.ai/artifact/Kfj47HoWRGsdrPZ9bNfmNi and https://claude.ai/artifact/H8JH5CmRQUiDvhrkgAy5SG)

TR-3 (the card off a tall part, rows clear of the column heads, no slide to the corner, new words), TR-4 (the tours
from the ? menu and Settings, the helpers on your own script), TR-5 (more cards act it out) and TR-6 (History's tour
shows the drawing) are done: docs/roadmap-done.md.

### More examples, each one kind of work in depth (Kiva 2026-12-19: "All four, cheapest first", "Inside the two we have", "Go, but make sure that it isn't complete ai slop wording"; concepts https://claude.ai/artifact/Th6tbf5KSiv6KdbsC8YHnR)

BX-20 (the script mid-review, "Why Is the Sea Salty?"), BX-21 (the π lesson drawn in code), BX-22 (One-Minute Sky, five
upright Shorts from one template) and BX-23 (the old maps episode) are done: docs/roadmap-done.md.

### Calmer timeline layouts (Kiva, 2026-12-21: "make things less overwhelming and more discrete steps"; mock-up https://claude.ai/artifact/1RhDRnVkfkgNpnR4fFPhWA, picks and Go 2026-12-21 13:30Z)

TL-2a, TL-2b and TL-2c are done, and TL-3 (Full and Big preview made one) and TL-4 (the timeline's own files as thumbnails in Write): docs/roadmap-done.md. Seen while building, for Kiva to rank:

- [ ] **KP-93** Feedback's bar at the bottom of the window covers most of the short drawer's scroll strip while it is
  open (the drawer used to be tall enough for it not to matter).

### Speed and code structure (Kiva, 2026-12-23: "if there is more stuff we can do optimization wise either in the codebase organization/structure or in processing speed we need to track and plan for that too"; measured 2026-12-23)

How it was measured: the per-PR speed session (tests/speed) on today's build and on the build of 2026-12-12 (PR
712), one after the other in the same container, 3 runs each at full speed and slowed 4×; the `speed-readings`
branch (every merge since 2026-12-09, CI's machine); CPU profiles of opening and scrolling the 240-row script; the
start-up download (size-limit) and what is in it. Test Chromium on Linux only, no graphics card, the made-up folder.
What changed in two weeks: the code grew from 30,000 to 48,000 lines (317 to 526 files).

- Since 2026-12-09 (CI, medians): a scroll frame slowed 4× 23.5 → 49.6 ms; Export opening 254 → 387 ms; History's tab
  141 → 192 ms; start-up 326 → 404 ms; Review's tab got faster (558 → 477 ms). Here, today against 2026-12-12: the page
  holds 26% more elements after opening the long script (a row 53 → 77, its icons' SVG parts 93 → 308), and memory
  after clean-up is 45% higher (12 → 17.5 MB on opening, 19 → 31 MB after the whole session).
- No leak found: four rounds of every tab plus a scroll to the end and back leave the elements and listeners flat and
  memory growing about 0.3 MB a round, the same on both builds. The page's own scroll bar (lib/glide.ts) was a
  fifth of the scroll profile, but drawing without it made no difference: the browser lays the page out anyway.

- [ ] **PF-23** The start-up download is at 259.3 of its 260 kB ceiling (`npm run size`), and carries what only a
  window opened later needs: Settings (70 files, through List.svelte), the Files window (38 files: the table library,
  the fuzzy search), Feedback (with perfect-freehand), For IT, and the voice store (the list only needs a take's
  length). Plan: fetch each when first opened, as the Editor already does (lib/lazy.ts); move the list's two take
  helpers out of voice.svelte.ts; an import rule keeps them out of the start. Can't change: what any screen shows.
  Checked by: `npm run size` before and after, the locked pictures and a pixel-exact pass of each window, the e2e
  suite. Estimated 80 to 110 kB less. No visible change: built (this survey's second PR).
- [ ] **PF-24** Icons cost most of a row's making: while scrolling the long script slowed 4×, Lucide's icon part
  (`@lucide/svelte`, which builds each icon's SVG piece by piece) was 1.2 s of the 2.7 s spent making rows; a row has
  ten icons. Plan: Icon.svelte draws each icon from one ready-made SVG (Lucide's own sprite or static SVGs, library
  check first), so a row makes two elements an icon, not three to six. Can't change: any icon's look (pixel-exact
  screenshots of every screen with icons). Checked by: the scroll frames and "open script" sensors before and
  after. No visible change; small to medium (82 files use Icon).
- [ ] **PF-25** A row's tools (move, flag, add, delete, §, record) are made for every drawn row though they show only on
  hover or focus, and every row registers with the drag library (dnd-kit) as it is drawn (74 ms of the opening
  slowed 4×). Plan: make the tools when the row is first hovered or focused, and register the drag on the grip's first
  press. Risk: Tab order through a row (tools must exist before focus reaches them); medium. Measured as PF-24.
- [ ] **PF-26** Opening the 240-row script takes 0.35 s, 2.0 s slowed 4×, the page frozen 1.85 s of it. In the
  profile the drawer's "at the bottom" check (lib/drawerpush.ts, on every scroll), its pin to the window's bottom
  (lib/pindown.ts) and the scroll bars each force the page to be laid out mid-build (about 240 ms slowed). Plan: read
  sizes once per frame after the rows are made (one shared frame), and an IntersectionObserver for "at the bottom".
  No visible change; checked by "open: freezes" in the speed session. Small to medium.
- [ ] **PF-27** Opening Export got 70% slower since 2026-12-09 (86 → 147 ms, 254 → 387 slowed) and History's tab 36%:
  not profiled yet. Plan: profile both with the speed session's steps, then a plan per cause.
- [ ] **PF-28** The speed session records no memory: add "mem: heap MB" and "mem: elements" after a clean-up at its end,
  so each PR's table shows growth (done by hand for this survey). Small; tests only.
- [ ] **PF-29** Since TS-4, `makePreview`'s sensor counts the store's instant answers too, which pulls its average down
  (lib/preview.ts ~47). Plan: time only the first making of a picture. Small.

Code structure (src/lib 311 files, src/screens 211, all flat; jscpd 0.17%, knip clean, no import cycles left):

- [ ] **OR-1** 21 files sit at or within 5% of their line ceiling (tests/unit/sizes.test.ts), seven exactly on it:
  Editor.svelte 1,117 (83 imports, 36 pieces of state), timeline.ts 740, TimelineTracks.svelte 564, editxml.ts,
  App.svelte, HistoryTree.svelte, CommentCard.svelte. The next feature touching one must raise its ceiling or split it.
  Plan: Editor's export, print and storyboard opening into a controller file; timeline.ts's time model (what export
  and the list need) apart from layout, stitches and collages, which also keeps timeline.ts out of the start. No
  visible change; pixel-exact checks. Medium.
- [ ] **OR-2** Long prop lists: TimelineTracks takes about 55 props, Header 49, WriteRow 45, InsetStack 39,
  TimelinePreview 38. Plan: one shared timeline (and row) context in place of threading each value. Medium; one
  screen at a time.
- [x] **OR-3** The import rules (.dependency-cruiser.cjs) still let history.ts, chapters.ts and versioncache.ts import
  each other, though that loop is now types only. Done in the audit's PR: the exception is gone, so any new loop fails.
- [ ] **OR-4** Settings are kept through remember.ts and choices.svelte.ts, but seven lib files still use
  localStorage directly. Plan: route them through remember.ts. Small.
- [ ] **OR-5** Feature folders (timeline/, assets/, history/, comments/, export/, wiki/, voice/): not proposed now. It
  helps finding files only, and would change about 2,000 import lines and 6,700 mentions in notes and docs. If ever
  wanted: a `$lib` path alias first, then one folder at a time (voice/ is the most self-contained).
### Script, draft and storyboard research (Kiva, 2026-12-23: "do extra research … on how we can make this app as good a tool for script writing, drafting, and storyboarding. The aim isn't to be an editor for the final video, just enough to help the final video get shot and made"; report https://claude.ai/artifact/LUK7pJ47s7ctbz5xWp4C1M; unranked, nothing built)

Compared with Celtx, StudioBinder, Boords, Final Draft, Storyboarder, Highland, Scrivener and Shot Lister, and with
teaching-video guides (Mayer's principles). Script Studio is strong in the middle of the work; the gaps are shaping
the script (structure, length) and getting it shot (what to film, how, what is done). Mock-ups for PP-1 to PP-4.

- [?] **PP-1** A shoot list (Export / Share › Shoot list; mock-up https://claude.ai/artifact/Ny4CqRRLFge3qKvN47cF6P):
  every shot still to film, grouped by row or by who films it, with the row's words, a shared Filmed tick and Print.
  A tick writes "filmed" into the row's note (merges, shows in History); adding the real file clears it. Would
  replace the shelved EX-17 and EX-20 (shelved 2026-11-14, before AS-2's who-films-it). Medium, 1-2 PRs. No library
  (a list and browser print, like Print).
- [?] **PP-2** Shot notes (mock-up https://claude.ai/artifact/JzUj9P7bZQTpfDCWqRN39T): optional shot size (Wide,
  Medium, Close, Detail) and camera (Still, Pan, Tilt, Push in, Pull out) on a shot to film, saved in plain words in
  the note (`(to film: Jordan; close, push in)`, older apps still read it); the storyboard frame shows them as a
  corner tag and arrows outside the frame, or as words under it. Small-medium, 1 PR.
- [?] **PP-3** An outline view (mock-up https://claude.ai/artifact/MgsLNjCmD54GUd7T8PXyuE): a Script · Outline switch
  in Write folds the script to a card per section (title, first line, rows, read time); drag a card (or Alt+↑/↓) to
  move the whole section with its rows, comments, flags and takes, as one Undo; a click opens the script there.
  Medium, 1 PR. Library check first (the row drag already in use).
- [?] **PP-4** A target length (mock-up https://claude.ai/artifact/6hpoWBGBPRGe8NcYRy2fz7): an aim kept in the front
  matter (`length: 5:00`), set by clicking the read time; the top bar says "5:42 of 5:00 · 0:42 over", or a dashed
  mark on the timeline strip; a section past 6 minutes gets a quiet "long for one idea" note. Small, 1 PR.
- [?] **PP-5** Changes after approval marked for the crew: once approved, rows changed since carry a margin mark in
  Print, Storyboard and the shoot list, with a tick for "only changed rows" (the film world's revision pages and
  asterisks). Small-medium.
- [?] **PP-6** Teaching checks as a plugin: suggestions where On screen repeats the dialogue word for word, or a long
  row has nothing to show (Mayer's redundancy and coherence principles), through the plugin suggestions that exist
  (PL-1), so the core app stays the same. Small.
- [?] **PP-7** Comment on a storyboard frame: right-click a frame on the Storyboard page to comment on its row with
  that frame as the comment's picture (like DR-2). Small.
- [?] **PP-8** Setups in the shoot list: sort shots so those in one place or with one person are filmed together.
  After PP-1 is in use. Small.
- [?] **PP-9** Parked lines: park a cut row in Planning instead of deleting it, and drag it back later (Highland's
  Bin). History already keeps every cut. Medium.
- [?] **PP-10** Interview selects (a paper edit): pick sentences from an interview's timed words into rows as quotes
  with their time. Large.
- [?] **PP-11** The opening marked: the first 10 seconds shaded on the timeline. Tiny; probably noise for lessons.
- Left out on purpose (production office or against the guardrails): call sheets, stripboards, schedules, budgets,
  breakdown tagging, AI script-to-storyboard pictures, a 3D shot builder, row status colours (flags and review
  rounds do it).

### Site crawl: clutter, glitches and roominess (Kiva, 2026-12-23: "find unintuitive user behavior and any graphical bugs", "how many steps in general", "keeping the app feeling small and simple even as it gets more functionality", "it really takes up a lot of space on a screen", "more uninterrupted and roomy"; report and numbers in the project files, site-crawl-1223/)

Measured on the example at 1280x800, 1366x768 and 1920x1080: clicks for 35 common tasks, controls on each screen,
how much of each screen is bars and panels against the script itself, and what pops up unasked. Unranked.

- [ ] **KP-111** On a window 1024 to about 1100 px wide, one open side panel (Comments, Planning or Wiki) makes the
  whole page scroll sideways (the script keeps 860 px). Columns fold for room only with a panel on each side (DK-1);
  folding with one panel too would fix it. A change to a settled behaviour: Kiva's call.
- [ ] **KP-112** Selecting words near the right end of a Dialogue or On screen box puts the "∑ Equation" chip on top of
  the formatting toolbar's Bold button. The toolbar has its own ∑; hiding the chip while words are selected is the
  simple way (a test clicks the chip with words selected, so it is Kiva's call).
- [ ] **KP-113** A helper card ("Rows can be moved") stays where it was when its sign goes, even after leaving the
  script for the Export page, where it covers the format list (by design so Got it can be reached; it reads as a
  stray window).
- [ ] **KP-114** Opening the example the first time starts the tour by itself, though the welcome card beside it
  already asks "Take the tour / Meet the helpers"; then helper cards show while hovering and typing. Three
  interruptions in the first minute.
- [ ] **KP-115** The Write, Review, History, Assets switch moves sideways between screens (about 85 px between Write
  and Review) because the buttons beside it change (Send back, Approve, Play).
- [ ] **KP-116** An Undo toast ("Row 1 is now a section") reaches over the comments panel and the small preview.
- [ ] **KP-117** Room: at 1280x800 Write's first row starts 320 px down (40 % of the window: the example's bar, the top
  bar, the "2 flagged" pill on its own line, the column heads and the section heading) and two rows show; Review's
  starts 465 px down (the "sent for review" note, a hint line and What's changed) and one row shows. With the timeline
  unfolded two thirds of the window is bars and panels. A row with two pictures is about 380 px tall for one
  sentence. Slimmer layouts are mock-ups for Kiva (RM-1 to RM-3), nothing built.
- [ ] **KP-118** Busy screens: 50 to 59 controls show at once in Write, 70 to 83 with comments open, 83 to 86 with the
  timeline unfolded, 71 to 76 in the Export / Share pop-up (against 18 on the scripts list). Six common row actions
  (add, delete, section, flag, add a file, edit a clip) are hidden until the row is hovered.

## Last (the user's order: these wait until everything above is done)

- [-] **CC-2** Update the script to match the video (CC-1's choice C; the user: "maybe", 2026-12-02): offer the
  differences CC-1 found (said differently, ad-libs, not said) as a new version of the script, so the script stays
  the record of what was said. To talk through after CC-1.

## Decisions

- **Settled:** a web app on GitHub Pages; scripts in a shared folder (a mapped network drive;
  OneDrive works too) opened through the browser (no
  Microsoft sign-in: the user's work IT will not approve apps); Chrome and Edge on desktop only; roles (writer,
  reviewer, editor) on trust, protected by who has the folder; "… is editing" instead of live co-editing, with
  conflict resolution; the repo is public. Mock-ups of the five screens (open folder, list, Write, Review,
  History) were shown before planning. The script format is one section per row with labelled fields (SF-1).
- **Settled:** Svelte 5 + TypeScript (AP-1).
- **Changed (the user, 2026-11-19, issue #240, board 87):** official versions are no longer one count v1, v2 … (AP-10,
  RV-9): r for a send for review, w for one published by hand, ap for approved, each counted on its own, and Approve
  now makes a version (AP-10 had left Approved out). Versions made before keep their v numbers (AP-60).
- **Rejected:** accepting a whole section's (or one person's) suggestions at once (suggested 2026-11-14, turned down
  by the user): each person has to engage with each comment, one at a time. Don't suggest it again.
- **Rejected:** a scratch read-aloud of rows without a take, in the browser's built-in voice (suggested 2026-11-14,
  turned down by the user).
