# `src/screens/Editor.svelte`

One script: its tabs, comments, flags, takes and messages. Opening, saving, History, "… is editing" and combining
saves made at the same time are `lib/saving.svelte.ts` (a `Saving`, `file` here, made by the session); a clash is shown with
`Conflict.svelte`. Its side jobs are their own files too (CR-6): the script's sound (`lib/playing.svelte.ts`, `playing`
here, with `voice` and `player`), its comments and flags (`lib/notes.svelte.ts`, `noted`) and its tab counts
(`lib/tabnew.svelte.ts`, `fresh`). The screens themselves are separate files: the bar at the top
(`Header.svelte`), Write (`Write.svelte`), Review (`Review.svelte`), History (`History.svelte`), Assets (`Assets.svelte`), the print
version (`Print.svelte`), the teleprompter (`Teleprompter.svelte`, saves what is waiting first) and the messages at the
bottom (`Toasts.svelte`).

- **Used by:** `App.svelte`. **Tests:** `tests/e2e/editor.spec.ts`, `history.spec.ts`, `conflict.spec.ts`, `print.spec.ts`,
  `teleprompter.spec.ts`, `assets.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- DR-2: `plugs.commenter` keeps a drawing made on a frame (`drawn`: its row, "At 0:12: " and the file) and goes
  to Review, which opens the comment box with it and clears it (`onDrawn`).
- IM-1: History, Export, Print, Storyboard, Teleprompter, Credits, Review, Tour, Wiki and Plugins are fetched when
  first shown, each through `lib/lazy.ts` with a `{:catch}` (a failed fetch clears its flag and says so; without
  that, `busy` stayed true and Print couldn't be tried again); import their types with `import type`, or the file comes back
  into this one.
  Code that shows one and then looks for what it draws must wait for the file first, as Open in Review does
  (`reviewScreen()`, then two ticks): one tick found Review not drawn yet.
- The spell check's words (SP-1, lib/words.ts) are read here, for every tab of the open script (`spell.open`), not in
  Write: comments and Planning use them too.
- HI-9 `deleteVersion`: saves what waits (`file.leave`), reads History and the branches fresh and refuses ("it stays")
  when something was built on the version meanwhile or, for a split, the working copy has typing or someone else in
  it. A branch open here is handed over (`leaveRemoved`) and the script opens on the line it came from, on History,
  where Undo is offered (its origin closed meanwhile: script.md); otherwise History is drawn again (`historyAt`) and
  Undo doesn't move you. A record still being written is put back when the version can't be taken. Undo of a version
  refuses when someone saved on its base meanwhile (two newest). An opening whose chosen branch is missing goes back
  to script.md only when its newest record says deleted (`wasRemoved`), not while one is still syncing.

- PB-27's notice (`STOPPED`: the browser paused a take, headphones gone) is set by `player.onstopped` and cleared by
  the `player.on` effect when the script plays again; AR-8 may move notices elsewhere.
- The bottom message (`Toasts.svelte`) shows `CopyDetails` (AP-41): it appears only for messages given to `problem()`, so hints
  shown there get no icon.
- "Use in script" (RV-12, `useFile`) copies a comment's file through `addAsset` (never overwrites), adds the line
  to the row and saves as any edit; a file still syncing gives a plain message.
- History on an open script is `recentVersions` (PF-11, lib/history.md): Review's note, the round's end, holds, the tab
  counts and RV-15's marks (read back to the last visit). Print, the exports and Send for review read all of it.
- Review's note (RV-8) and the version when the last review ended (RV-4) are read from History when Review opens
  and again after a status change's entry is written (`readReview`): the status changes before its entry exists,
  so reading only on the status change missed the new entry. Only the newest read counts.
- Saving's rules (History, saves at the same time, a lost OK, status changes) are in `lib/saving.md`. The Editor
  reads `file.script`, `file.dir`, `file.status` and `file.clash` through `$derived`, and binds Write's and Credits'
  `script` with a function binding that sets `file.script`.
- Opening, the 5 s check, takes, the "… is editing" file, away and closing are the session's (`session`,
  `lib/session.svelte.ts`; its rules are in that file's note). The Editor hands it what a look inside brings up to
  date (`parts`: takes, comments, missing files, the counts) and has no timer of its own (`session.test.ts`).
- No browser dialogs (the user's rule): deleting shows an Undo bar; messages sit at the bottom of the window.
  Only a failed save keeps the browser's "Leave site?" prompt, because leaving then would lose work.
- HI-12, an older save looked at (`viewing`, the History ring dropped on it, `moveTo`): `script` is that save parsed,
  read-only through `frozen` (`lock.on`, the guards, Header's `locked`), and every `bind:script` setter is
  `keepScript`, which never writes it over `file.script`. Restore and Join clear it first: they work on the line
  worked in. Comments and flags are refused on it (`noteHere`, `flag`): they would land on the line worked in,
  whose rows may differ. Print, Export and Copy for Teams name it by its own official name, if any (`versionNow`).
  `arriveOnHistory` is set inside `goInto`, after the save, so a failed save never leaves it for the next opening. The bar is `OlderSave.svelte`. A drop on another line's newest save goes in through `goInto` and
  `arriveOnHistory`, so the script opens there on History.
- Review and History are shown only once what is waiting is saved; `switchMode` keeps the newest mode asked for, so
  one that finishes late never replaces a mode picked meanwhile (History then Write at once stayed on History).
  Every change of mode goes through `switchMode` (or `showReview`/`showHistory`), never `mode = …`.
- Write stays alive once shown (TS-1): another tab puts it aside (`aside`, lib/aside.md) instead of ending it, so
  coming back draws nothing again. `switchMode` notes the tab's place as you leave it (rows drawn since the last
  scroll move it), and `Places` puts it back. The Export screen still ends it.
- Comments are read on opening and every 5 s (`lib/comments.ts`); the Comments panel's tab shows how many are open.
- Tab counts (RV-21, `lib/tabcounts.ts`): Write's and Review's "what's new for you", worked out on opening, with the
  5 s check, and on a change of mode or status (`readCounts`; Review's only there, never per keystroke, since it
  reads History). A tab is marked seen (`lookAt`) on entering and on leaving it, and on leaving the script, so the
  tab you are on never shows a number and what came while you were on it is seen.
- Flags (AP-9): `flagged` comes from the comment notes (`flags()`), read every 5 s like comments; `flag` writes a
  `flag` or `unflag` note. Before Approve they come first, as `flag:<row id>`, and `showLoose` takes them back to
  Write, to that row's note.
- Before Approve (RV-5): `loose` lists open comments and suggestions, then missing files, for the Header's panel;
  `showLoose` draws (`drawCard`: a far card is a box, AR-1b), scrolls to and clicks that card in Review (`article[data-id]`), or opens Assets for the files.
- In tests the person is Sam: a test version by "Sam" counts as yours (a test failed on this).
- A new job that isn't showing the script (something read, counted or kept for it) goes in a file of its own, given
  what it needs as getters (CR-6; `tests/unit/notes.test.ts` holds the three moved so far out of this file).
- Split up (cleanup asked by the user, twice): the header and Print's choices are `Header.svelte`, the rows are
  `Write.svelte` and `WriteRow.svelte`, finding two saves' heads is `lib/history.ts`, and saving and
  History are `lib/saving.svelte.ts`. Put a new screen or panel in its own file, not in this one.
- Each tab keeps its place (UX-3, `lib/tabplace.ts`): the mode effect calls `places.go`, and a jump to a row after a
  switch (`showRow`, `showLoose`, `jump`) calls `places.stop()` first, or the held place would pull the page back.
- A card in the Comments panel brings its row into view only when it isn't already (UX-6, `showRow` uses `bring`).
- While playing and not following (UX-12), "↓ Back to row N" (↑ when the row is above) sits under the top bar, clear of
  the timeline drawer and the messages; it shows only while the playing row is out of view (`playing.look()` on scroll
  and on every new row, lib/playing.svelte.ts). A hold or placeholder step counts as its row.
- Ctrl+Z in Write (`step`, lib/steps.md): text steps come back as a place for the cursor; takes and flags as an act,
  run here. `flag` pushes an act for every flag set, cleared or changed; `offer` pushes one for a toast with `again`.
- Deleting happens in Write, but the Undo bar, its 5 s timer and the carry-on listeners (capture phase) are here (`lib/undo.svelte.ts`, UX-1), so it stays up
  across the tabs. Write's `onDeleted` (a delete's words; Undo takes its Ctrl+Z step back) and `onUndo` (any `Offer`: a take, a file) feed it, and so
  does Restore (UX-11: `file.restore` returns the text before, Undo is `file.putBack`). A failed Undo shows a message.
  Several deletes in a row are undone one by one from the bar (`lib/deletes.ts`, each marked with its Ctrl+Z step).
- `Print.svelte` is mounted here, at the top level, never inside another element (its print CSS needs that).
- Print saves what is waiting first. Its choices come from `Export.svelte`. It shows "r3" only while the newest version is
  official and script.md still matches it (`file.version()`); otherwise "Draft".
- Copy for Teams (`shareNow`, EX-10) saves what is waiting, then gives `lib/share.ts` the shared link (`?review`, RV-10), the version, the newest History
  entry's person and time (none for "Outside the app"), open comments and rows with a take.
- Exports (`openExport`, EX-9) save what is waiting, use the same `version()`, and show `Export.svelte` in place of
  the top bar and the tabs (the messages, the teleprompter and the print version stay outside it, so printing from
  it works). It makes and downloads the files itself.
- Missing files (`lostFiles`) are worked out here, not in `Assets.svelte`, so the tab's count shows in every tab. They
  are checked when the Files lines change (`untrack`, or every keystroke would re-check), when the tab opens and with
  the 5 s check. `jump` goes back to Write and focuses that row's Dialogue.
- The top bar's length (`voiceText`, AP-12) is Play's total: takes, plus read time for rows with none. Play is
  offered from the rows with a take (`taken`), not from that text, which shows with no take too.
- `voice` (a `VoiceOver`) holds the voice-over takes for Write and the top bar's total; it is read at open and with
  the 5 s check (not while recording), so someone else's take appears.
- `player` (a `Player`, `lib/play.svelte.ts`) plays the script (AU-2): the top bar's Play, and a row's number in
  Write plays from that row. It is offered in Write and Review (AU-9) with at least one take (`canPlay`), and stops when that
  ends, when a recording or a single take starts, and when the teleprompter opens. Space plays and pauses (AU-13: from the
  top when stopped) and Esc pauses (SB-25: there is no Stop), but not from a text field, a dialog, the teleprompter, Credits, Export or print
  (and Space on a button stays that button's, or Play would toggle twice). `player.source` gives the player its plan.
- The teleprompter opens at the block the cursor was last in (`cursorBlock`, from `focusin` on `[data-block]`), else
  the first one on screen (AU-7, `whereAmI`). The cursor's block counts even off screen: ⋯ is at the top of the page
  (the top bar is sticky only while playing), so reaching it scrolls back up and "on screen" would always be the top.
- The planning panel (`Planning.svelte`, AP-24) sits beside `main` in a flex row (`.page`), on Write and Review only;
  it reads and saves plan.md itself, apart from the script's saving and History.
- `review` (a shared link, RV-10) only sets the first tab; nothing is left to save at that point, so no `leave()`.
- Comments in Write (RV-13): the side panels' sides, open and tabs (`side`, a `Docks`, DK-1) and the card being read
  (`talking`) live here, so a bubble in Write can open the panel at a card. `readReview` also runs in Write: the
  send back (`back`, from `backNote`) while the status is draft. It opens the panel on Comments once per send back
  (`seen-back` in this browser), and never for your own.
- Changed since you last looked (RV-15): on opening (after History is started and clashes are combined, so their
  entries count) the time this browser last opened the script is read and replaced by this opening's
  (`visitKey`, localStorage), and `sinceVisit` works out the marks once, kept in `visits` (`lib/visitmarks.svelte.ts`:
  Seen, the stepped row, Got it and Show the edits). The bar (`VisitBar.svelte`) is above Write, and above Review only when
  that has no `reviewedAt` (`showVisit`).
- The Credits window (`Credits.svelte`, AP-31) is mounted here (`crediting`) and changes `script.front` through
  `bind:script`, then `changed()`, so credits save like any edit. Print gets the credits only when the export's
  Credits switch is on.
- On hold (RV-19): `ends` (sends for review and official versions) is read with the review state (`readReview`) and
  passed to Review and Comments; `noted.open` (bubbles, tab counts, lib/notes.svelte.md) leaves held ones out, Approve's check lists them.
- `main` has no bottom padding when it holds the timeline (#187): the drawer is the page's end, and padding under it
  left it resting 64 px above the window's bottom when scrolled to the end.
- Starting Play clears `talking` (#186): the read comment's row and the playing row were lit at once. Only the start
  does (the effect reads `player.on` alone), so picking a card while it plays still works.
- AU-14: `toHear` hands `voice.hearAll` every take of the script not heard yet, in Write only (not Review, not during a
  clash, not the row being recorded), so its words are timed before anyone presses Play (`lib/spoken.md`).
- Write's side panel has the Wiki (AP-69): `wikiNav` opens it from a citation card.
- Loading signs (AP-75): on opening, comments, takes and the missing-files check start together; `notesRead` and
  `filesChecked` turn the panels' and tabs' spinners off (`voice.read` for the takes). "Opening the script…" shows until
  the script is read, or `openFailed`. `going` spins the Review or History tab while `file.leave()` saves first.
- The takes' player (AR-5): one `<MediaPlayer kind="audio" led>` (muted with `playback.muted`, AU-16) above `<main>`, handed to lib/takesound.ts
  (`takePlayer`); every take the script's player plays sounds in it. Nothing else may play in it.
- HI-4d: everything read of History for the open script is the open branch's own (`recentVersions` with
  `file.branch`, then `ofBranch`); only holds' ends and `out` look at every branch. `out` (the branch out for
  review, named by `reviewed`) is read again only when another send becomes the newest; `elsewhere` is it when it
  is not the branch open here: the top bar's pill, Review's strip (`ReviewElsewhere.svelte`), and `setStatus`
  refuses a send meanwhile.
- HI-4d: `joinHere` lets the comments on the taken cells come along (`comeAlong`) after the join is written, and
  its Undo sends them back before it puts the text back: the other way round the save saw their words go.
- The lock (YT-1c): `locked` is the branch's status `published`; it sets `lock.on` (lib/lock.svelte.md) and is
  checked again in `apply`, `useFile`, `restore`, `join`, `joinHere`, `setStatus` and `step`, which can be
  reached without a button. `video` (video.md) is read on opening, after the Published video page and when the
  status changes; `outThere` is another branch being the published one, named on the top bar's pill.
  `unpublish` (the strip) puts the status back, then clears `published` and `branch` in video.md, as the page does.
- Archived (AP-80): `archived` is the status `archived`; with `locked` it is `held`, the line's own lock (restore and
  join stop on it, with `heldWhy`), and the Planning tab goes as when published. The grey `.archived` bar holds
  Unarchive; ⋯ (Header's `archive`) holds Archive script or Unarchive, only on the working line (the list reads
  script.md's status) and none while an older save is looked at. Publish is refused while archived (it would write
  a new p version over the archive and lose the status it had). A failed Archive or Unarchive says so (`notice`).
  **Tests:** `tests/e2e/archive.spec.ts`.
- Plugins (PL-1a, lib/plugins.md): `plugs` (a `Plugged`) is what this browser agreed to run for the folder; the Plugins
  window and a window plugin are mounted here, a tab plugin is Planning's `plugins` snippet. `openPlugin` goes to Write
  for a tab plugin, where the side panel has its Plugins tab. PL-1c: `plugs.reader` gives the rows' words as they
  read (`plain`); `plugs.suggester` checks a plugin's suggestion (`checkSuggestion`), refuses it on a published
  script and writes it through `noted.add` in the plugin's name. A plugin never reaches `apply`: only Accept does.
- `keepFile` (RV-12's Use in script, and PL-1b's Save as a new file): a file made elsewhere goes through `addAsset`
  (never over one there) and, with a row, onto that row as any edit; with no row it stays in assets/ and a message
  says where. Refused on a published script.
- `row` (IM-3): a link to one row. A fresh object per opening of a link (App), so the same link again still goes
  there. A row not in the script: a notice. Otherwise `ringed`, Review, then the row brought to the middle once Review
  has drawn it (`places.stop()` first, or the tab's remembered place scrolls back over it).
- `comment` (CM-5): opened from a reply on the script list, Write opens Comments at that card once the comments are
  read, and brings its row into view.
- Write and Review take turns (RF-1, lib/turns.md): `closed` (the tab the status closes) and the effect that keeps
  you off it; `quick` (RF-1b) opens Write during review until Done, another tab or a status change; `sentAt` (this
  round's send) lets Review tag rows changed since.
- The lock (`locked`, `archived`, `held`) comes from the line's own status (`file.script`), never from the older save
  the History ring is on: read from `script` it let Restore overwrite a published or archived script (KP-68).
  `deleteVersion` checks `held` itself, since History's Delete shows while an older save is looked at.
- `searched` (IM-2): a row found by the script list's search. The script opens in script.md (the list searched it),
  on Write, with Find open holding the words (`seek`, handed to Write's Find); used once, like a row link.
