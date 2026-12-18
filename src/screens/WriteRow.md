# `src/screens/WriteRow.svelte`

One row of Write (mock-up 3): its number (a Play button while there are takes), the comment bubble and RV-15's
mark, the row tools, flag and §, the mic, the three columns (or a dot for a folded one), the take line, and the
flag's note.

- **Used by:** `screens/Write.svelte`. **Tests:** `tests/e2e/editor.spec.ts`, `format.spec.ts`, `voice.spec.ts`,
  `play.spec.ts`, `flags.spec.ts`, `visit.spec.ts`, `comments.spec.ts`.
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- `fitTo` (AS-20, `fitTurns` in lib/voice.svelte.ts): each picture's turn in the row as the timeline lays it out,
  handed to FilesCell for clips fitted to their row. ReviewRow hands the same to FilePreviews.

- `{@attach near}` (lib/rowwindow.md) watches the row: in a long script, Write swaps it for an empty box once it is
  far from the screen (never while it holds the cursor or an open window).
- Delete the take (UX-1) reads its sound first (`voice.hold`), deletes it, then offers Undo (`voice.putBack`), with
  `again` so Ctrl+Z and Ctrl+Y work on it too (UX-15). A file
  taken out with × (UX-10) offers Undo with the list as it was (`FilesCell`'s `onRemoved`).
- Split out of `Write.svelte` (the user asked for the large screen files to be split): same markup and look. It edits
  its row in place (`bind:block`, a function binding in Write that sets `script.blocks[i]`) and calls `onChange`.
  Anything that changes the blocks round it (move, add, delete, §, a paste that makes rows, the mic) is a callback
  to Write. Its CSS is its own, so `.grid`, `.tools` and `.note` are also in Write for the heading and sections.
- `data-row`, `data-block` and `data-visit` stay on the row's outer element: Write, Find, the Editor and the tests
  find rows by them.
- The recording clock runs only on the row being recorded, and starts from now when recording starts.
- The speaker (AR-7d): a click opens the cast as a list (`speakerList.open`, lib/speakerlist.md); with the chip
  focused a first letter picks (`byLetter`), and the key goes no further (Write's row keys). Until the list has
  loaded a click steps to the next speaker. The ▾ after the name is the `speaker-list` helper (HP-5, starts off);
  the folded dot has none.
- Copy link to this row (IM-3) is in the menu only, no button (Kiva's pick): `lib/rowlink.svelte.md`.
- The row's right-click menu is `rowActs` (AR-7b, lib/acts.md): the same calls as the tools, the flag and §; a
  new tool goes in both. Inside Dialogue and On screen the browser's menu stays.
- The row tools' hover text names their key (`shortcuts.title`, AP-44), so a changed key shows there too.
- Row tools are placed over the number column so they never make a row taller.
- Dialogue and On screen are `TextField.svelte` (formatting toolbar, marks shown as formatting).
- The mic is its own grid column between the number and the dialogue, pulled into the gap (`translateX`), so a row
  with no take is no taller. It is drawn as an SVG in the shape the user picked, so it takes the text colour.
- A folded column's cells are not drawn at all (no hidden text fields); a grey dot marks a row with something there.
- Recording (AU-4): the mic records from the click; while `voice.cue` (the first second) a red ring fills round it and the
  line says "Getting ready…", then ■ and "● Recording". Esc then throws the take away (the Editor's keys). The ▶ shows the
  cropped length (`span`), its title how much was cut. The take line is `Take.svelte`, shared with Review.
- A sound file as the take (#228, AU-10): `.use-file` under the mic (not `.sound`: that is Preview's player, which tests find by it), placed absolutely so the row is no taller, seen on
  the row's hover or focus like the tools; it clicks a hidden file input and hands the file to Write (`onSoundFile`).
  Hidden while recording.
- The mic has no `title` (no hover text) in any state: it covered the line being read (user asked twice). Its
  name is only the `aria-label`. A test checks this.
- The takes live in the Editor's `VoiceOver` (`lib/voice.svelte.ts`); a row with no id yet can't record.
- Play the script (AU-2): the Editor's `Player` says which row is playing; that row is tinted (`.here`), scrolled
  to (by Write), and its take's bar fills (a row with no take shows a grey bar and "No take yet"). A row's number is a button
  ("Play from row n") only while there is something to play (`canPlay`). It shows ▶ while the mouse is anywhere on
  the row (AU-7, CSS only: `.n` and `.go`), and ❚❚ ("Pause at row n", pauses) on the row playing; paused there, ▶ stays shown ("Carry on at row n",
  `.paused`, AU-13). A take's ▶ plays that take alone through the player (`playOnly`); on the row being played its
  name is "Pause row n": tests tell it from the top bar's "Pause the script".
- A click on the row outside its fields and buttons (`pickLine`, AU-13) puts the playhead on it; never a click into
  the text (that is for typing) or with words selected.
- Flags (AP-9, mock-up 22): the flag button sits in the third slot of the row tools' top line (left 50px, clear of
  the mic), seen on hover and focus and always once flagged. A new flag puts the cursor in its note; the note is
  written on blur or Enter (`onchange`), not per key. "Needs a source" is offered while the note is empty. ‹ › above
  the table (Write's) step in row order (`stepped`, tinted `.stepped`); so do a flag's own ‹ n of m › (#256, AP-50, shown only with two or
  more flags), Write's `stepFrom`, which focuses the same arrow on the next flag. That group is named "Flag 2 of 4", never
  with "flags" in it: tests find the top one with `getByRole('group', { name: 'Flags' })`, which matches part of a name. The flag's Clear has no aria-label (the flag button
  already says "Clear the flag on row n"), so tests find it inside the row. Adding a flag goes through Write (`onToggleFlag`), which focuses the new note; saving is the Editor's (`onFlag`).
- Row to section and back (AP-30, mock-up 39): § sits under the flag (`.promote`, placed like the flag), ¶ in a
  section's tools (Write's). Both are Write's (`onToSection`) and go through the Undo bar (`onDeleted`). The Undo message is worked out before the splice: after
  it the row has no number. A section turned into a row gets a fresh id (no take, flag or comments).
- Before you started (AP-38, board 54): under a changed Dialogue or On screen cell (`start`, from `lib/started.ts`), a
  grey "▸ Before you started" (none if the cell was empty when you started) opens the old words, plain, in a grey box under the box (`opened`, per cell, closed at
  first; it resets when Write is left). Put it back is Write's (`onPutBack`, through the Undo bar). The buttons' and the
  box's names never contain "Dialogue, row n" or "On screen, row n": tests find the text boxes with `getByLabel`, which
  matches part of a name.
- `lit` (SB-1): the row's block is picked on the storyboard timeline; tinted like the row being played.
- The bubble of the row whose comment is chosen (`talking`) unselects it when clicked again (`onTalk('')`, issue #235);
  it is `aria-pressed` while chosen. A click on a quote still scrolls back to the chosen card (RV-17).
- The Speaker button (#221, board 88) is there only when `cast` is given (Write's: the script has a speaker). Since UI-4
  it sits at the top of the dialogue cell: a small uppercase name with the speaker's dot, as Review names them. Where
  `named` it is in the flow; elsewhere it waits unseen in the row's top padding (absolute, opacity 0) and shows on
  hover or with the keyboard, so rows never move. A click opens the list, an own Ctrl+Z step (`onChange(true)`); a
  name the credits no longer have shows grey (`tintOf`, lib/whoshown.ts). The name keeps `data-hide`.
- Until the takes are read once (`voice.read`), a line with dialogue says "Reading the take…" (AP-75); the mic still
  works meanwhile.
- Published (YT-1c): with `lock.on` the row tools, § and the mic cell are not drawn, the speaker's button is off,
  the cells are `locked`, a take has no Outdated × or delete, and Before you started is left out. The flag, its
  note, ▶ and the comment bubble stay.
- AR-7c (screens/Lift.md): `place` makes the row a thing that can be carried (Write's `SortBlock`), `carried` lifts
  it off the page (a shadow). The ⠿ grip in the number cell is faint on every row and full on hover (the `row-hold` helper, HP-4; off, it shows
  on hover only: `:root.no-row-hold`) and drags at once (the user's pick 3B); a
  held press anywhere outside the text boxes and buttons lifts it too (2C). No grip in a locked script.
- The keys under the row being typed in (HP-2, RowKeys.md) are the row's last grid cell, a box of no height from the
  dialogue column on: the line lies in the row's bottom padding. Left out while the script is locked.
- KP-27: the mic button drops a double click's second click (`e.detail < 2`): with a real microphone the take
  stops at once, the button turns into Record, and the second click started a new recording.
- Dialogue and On screen tell `lib/typingcell.svelte.ts` when typing starts and stops in them (CM-2), on `focusin` and
  `focusout` from outside the cell (its equation strip is inside), and when the row goes from the page while typed in.
