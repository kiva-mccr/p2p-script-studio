# `src/screens/Write.svelte`

The Write screen (mock-up 3): one script as rows of three columns. Edit in place, add, move and delete rows and
sections, add files, links and notes (`FilesCell.svelte`, with files from other scripts, AS-1), record a voice-over take for a row (AU-1), and follow the
script as it plays (AU-2). Each row is `WriteRow.svelte`; Write keeps what spans rows (adding, moving,
deleting, keys, the flag bar, find, quotes marked, removed rows, the word count by + Add row, AP-51). Any column but the last one open folds to a thin strip (AP-17).

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/e2e/editor.spec.ts`, `readtime.spec.ts` (word count), `format.spec.ts`, `voice.spec.ts`, `play.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Put aside while another tab is shown (`shown` false, TS-1, lib/aside.md): it keeps its rows and state, but its
  window keys, following the player, the spoken word and its quote highlights wait until it is shown again, its row
  window is paused, and its timeline isn't drawn.

- It changes the script it is given (`bind:script`) and calls `onChange`; saving is `Editor.svelte`'s.
- Ctrl+Z, Ctrl+Y and Ctrl+Shift+Z (`stepKey`, a layer of lib/keys.ts) undo and redo any change to the script through the
  Editor's `onStep` (`lib/steps.ts`), then put the cursor where the change is. Not in boxes outside the table and the
  find bar, nor in a flag's note: those keep the browser's own. A section title's `oninput` calls `onChange()` with
  nothing, since an argument of `true` means a formatting step.
- Split up (the user asked for the large screen files to be split): one row is `WriteRow.svelte`, with its own
  rules. Write keeps everything that changes the blocks round a row (move, add, delete, § and ¶, paste) and the mic
  (stopping a take on another row needs that row's dialogue), and hands them to the row as callbacks.
- No browser dialogs (the user's rule): a delete is told to the Editor in words (`onDeleted`, before `onChange`
  notes its Ctrl+Z step), which shows the Undo bar; Undo takes that step back. Nothing is copied for it. A take recorded again offers "Undo, keep the old take" (`stopTake`, UX-2,
  through `onUndo`). Both, and a first take (`onAct`, no toast), are Ctrl+Z steps (UX-15): the new take is read back
  into memory after it is saved, so Ctrl+Y can write it again. A sound file used as a take (#228, `soundFile`) goes
  through the same `newTake`, so it has the same Undo; one that isn't sound says so (`NotSound`).
- The column headings are `position: sticky`: no scrolling box (`overflow`) may wrap the table, or they stick to
  it instead of the window. A narrow window scrolls the page sideways instead. They (and Find's wrapper) stick under
  the top bar, at `--bar-h` (set by `Header.svelte`, UX-4).
- Add section (AP-22) goes after the box in use: the button keeps the cursor on a click (`mousedown`
  preventDefault) so `document.activeElement` still says where, through `data-block` (the block's index). From a
  section's title it goes after that section's rows. A new section starts empty (grey "New section" placeholder)
  and takes the cursor (`focusIf`); an empty one is removed on blur, never while it has the cursor. The Editor
  leaves empty sections out of the file but not out of the page, so a save can't pull one from under the cursor.
- Paste a draft (AP-13): two or more paragraphs pasted into Dialogue (`TextField`'s `onparagraphs`, split by
  `paragraphs` in `lib/script.ts`) make rows (`pasteRows`); one line pastes as usual. It goes through the Undo bar
  (`onDeleted`), and is one Ctrl+Z step. New rows are set up
  in full before going into `script.blocks`: changing the plain object afterwards would not show (Svelte's proxy).
- Keyboard flow (AP-14) is one `keydown` on the table (`tableKeys`), for its text boxes only (section titles and
  textareas). Tab goes to the next box in the page, past the buttons and files; from the last box the browser carries
  on. Moving a row takes its box out of the page for a moment, so the cursor (box and selection) is put back after
  `tick()`, found again by `data-block`. Alt+Up/Down swaps with the block next to it, a section too, like ↑ and ↓.
  Shortcuts (AP-44) go through `shortcuts.match` (`lib/shortcuts.svelte.ts`), so changed keys work: Ctrl+Up/Down go
  to the same column (`.dialogue` / `.screen`) in the row above or below, skipping sections; Ctrl+Shift+Enter adds a
  row above; Ctrl+Shift+Backspace is `remove` (the Undo bar), then the cursor goes to the block now at that place.
- Text areas grow with their text through `field-sizing: content` (Chrome and Edge only, like the app).
- Folded columns are this browser's choice (`write-folded`, a `Folds` from `lib/folds.svelte.ts`; headings `FoldHeads.svelte`), for every
  script; never in the script, so nothing syncs. The grid's columns are set on each row (`columns`), not in the CSS.
- `talk` is the open comments (the bubbles); `marked` is those whose words are marked and row tinted: `talk` and the picked
  card, on hold or set aside too (KP-123, `markedOf`).
- Review comments (RV-13, board 37; the bubble and the quote click are `WriteRow.svelte`'s): a row with open ones (`talk`, from the Editor) shows a blue bubble with the count
  under its number (`.bubble`, `display: flex` or it sat over the number); the row tools, flag and § move down to
  clear it (`--down`), so such a row is a little taller. Quotes are marked with CSS highlights on the field's
  formatted text (`.shown`), so not while that box is focused; they are kept per field by `lib/quotemarks.ts`, and
  typing redoes only the fields whose text changed, once it pauses (PF-5). A click in Dialogue or On screen with the cursor in a quote's words (found in the raw text, so not
  across marks) opens its card (`onTalk`, given every comment on those words: the Editor goes to the next one and
  lights them all, RV-29). Over a quote's marked words, while the box isn't focused, the box shows a hand. The row of the card being read is tinted (`.talking`).
- Find and replace (AP-32): `Find.svelte` sits above the table in a sticky wrapper; the column headings stick below
  it (`--find-h`, its height). Ctrl+F is a layer of lib/keys.ts (`findKey`): it opens the bar, or comes back to it, but
  from inside the bar it is left to the browser. ⋯ › Find and replace opens it through the Editor (`finding`).
- Changed since you last looked (RV-15, board 45; the marks are `WriteRow.svelte`'s): `visit` (from the Editor) marks a row with RV-4's blue bar,
  "Changed"/"New", who and a ✓ Seen under the number (`.mark`, `.seen`); `data-visit` is what the bar's ‹ › scroll to,
  `.visit-on` the row stepped to. The row tools, flag and § sit below the bubble and the mark through `--down` (px,
  set on the row), which also makes the row's min-height. The row stays fully editable: Show the edits puts the old
  Dialogue or On screen in its own `.was` line above the box, never in it (Images & files shows no old names here;
  Review does). Removed rows are a grey line after the row they followed (`removedRows`).
- A section's read time (AP-12) sits after its title: its rows' dialogue at the speaking speed, hidden when 0.
- The storyboard timeline (SB-1): `Timeline.svelte` comes after the table; holds and placeholders are also a
  `TimelineBar.svelte` after their row. `chosen` (the block picked) is shared by both, and lights up its row
  (`lit` on `WriteRow`). Removing one goes through the Undo bar (`onDeleted`).
- Before you started (AP-38): `started` (the Editor's `file.started.rows`) goes to each row as `start`; Put it back
  (`putBack`) sets the field and goes through the Undo bar (`onDeleted`), like a paste.
- Find's matches in a section title (#190) are a see-through copy of the title behind its box (`.title-marks`), with
  the matched words tinted; the copy must keep the box's font and padding or the tint drifts off the letters. A title
  longer than its box and scrolled sideways while typing can drift; Find's marks are for reading, not typing.
- Who says each row (#221): since UI-4 (Kiva's go, 2026-12-13) there is no Speaker column. Each row gets its speaker
  button above the dialogue once the credits have a short name ("Speaks as") or a row still names someone (`cast`),
  and `named` (lib/whoshown.ts) says where it shows: where a named speaker starts, never for the narrator, and nowhere
  in a script with one voice.
- Citations (AP-8): the kit for its fields (`citeKit`) is derived from the citation order as a string, so typing
  doesn't redraw every cell. A "Needs a source" flag clears itself once its row cites something (an effect that
  calls `onFlag(row, null)` once per row).
- Published (YT-1c, lib/lock.svelte.md): with `lock.on` the section titles are read only, the tools, + Add row and
  + Add section are not drawn, the row keys only go from row to row, Ctrl+Z does nothing, Find has no Replace and
  the timeline is read only. A new way to change the script here reads `lock.on` too.
- AR-7c (screens/Lift.md): every block is in a `SortBlock` (a row, a far row's empty box and a section alike, named
  by `keyOf`), inside one `Lift`. A row carried over another takes its place in `script.blocks` at once (`rowCarry`,
  lib/carry.md), so the rows make room and the numbers follow; `onChange` is called when it is put down, and Esc takes
  it back to where it started. A file put down (`putDown`) is added to the row under it or, outside the rows, taken
  off its own with Undo. The logic is lib/carry.ts; Write only wires it. ↑ ↓ and Alt+↑ / Alt+↓ are unchanged.
- KP-27: `stopTake` acts once per recording (a second Stop click does nothing), calls `voice.willStop()` first, and makes no Undo when `stop` says the take was dropped (lib/voice.md).
- KP-43: `newTake` gets the new take from `stop`/`useFile` as written (still in memory) and offers its Undo at once.
  It used to read the take back after the row showed it, so a quick Ctrl+Z (a person's, or a test's) found no Undo.
- KP-45, KP-46: the take a new one replaces comes from `stop`/`useFile` too (`was`), read in the voice store's save
  queue; `newTake` no longer reads it first (that kept the mic on through a slow read, and skipped a queued take).
