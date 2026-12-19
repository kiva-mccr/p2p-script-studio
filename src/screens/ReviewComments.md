# `src/screens/ReviewComments.svelte`

Review's comments beside the script (mock-up 4), split out of `Review.svelte` (AP-42): the new comment box (Comment
or Suggest a change, files through `AttachBox.svelte`), "Open · n" with the sort switch, then "On hold · n" and
"Resolved · n". The cards are `CommentCard.svelte`, shared with Write's Comments tab.

- **Used by:** `Review.svelte` (opens the box with `start`, binds `active`). **Tests:** `tests/e2e/review.spec.ts`,
  `hold.spec.ts`, `comments.spec.ts`.
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- DR-2: `start`'s `filled` opens the box with words and files already in it (a drawing made on a frame of the
  preview). It is a draft like any other: kept in this browser with its file, folded when another box opens.
- The comment's box and its reason are live Markdown (LM-3, `MarkdownBox`, `live`); a suggestion's new words are a
  plain textarea (`area`); `box.focus()` picks the one showing. CodeMirror is fetched as this screen is made, and a box
  made later takes the focus itself (`takeFocus`, false while words are still selected).
- Each card carries `data-id` (the comment's id): the list before Approve (RV-5) finds it by that.
- Only the cards near the list's view are drawn (AR-1b, `lib/cardwindow.md`): in a list over 40, a far card is an
  empty box in its slot (`[data-card]`). Code here that needs the card itself goes through `cardOf(id)`, which draws
  it first; the list following the row being played scrolls to the slot.
- Never `contain: paint` on `.list` (tried in AR-1b for speed, taken out the same day): it cut the picked card's
  ring 3 px short at the right edge, beside the scroll bar, and the gain was within the measurement's noise.
- A suggestion decided here stays in the open list with Undo until the screen is left (`recent`).
- On hold (RV-19): Put on hold keeps the card with Undo for 5 seconds (`holding`, a `Linger`), then it slides into
  "On hold · n" between the open cards and Resolved. "Open · n" leaves held ones out, and the ones set aside from a
  closed branch (#780, `setAside`, folded by `SetAside.svelte` after On hold): every count goes through `isOpen`. Every card is in a `.slot`
  wrapper carrying `out:slideAway`.
- No browser dialogs: an empty comment shows "Write a comment first." in the form.
- Edit and Delete show only when `who` is `me` (the name in Settings) and the thread is open. A deleted one stays
  in place as "… deleted. Undo" while its id is in `gone`, which empties when Review is left. While a card's own
  edit box is open its other actions are hidden (the aside is narrow; they wrapped).
- Files on comments (RV-11): the comment, reply and edit boxes are wrapped in `AttachBox.svelte`; a suggestion
  (and its edit box) has none; switching to Suggest a change hides picked files, which come back with Comment. A comment or reply may be
  only files. Cards show them with `Attached.svelte`. Snippets in the boxes are named `typing`.
- `show(id)` (RV-29): Review calls it after a click on a comment's words; it scrolls the card into view and flashes
  it. `lit` are all the cards on those words, lit like `active` (open ones only).
- Alt+N / Alt+P (AP-44, `stepComment`): a window key that picks the next open card in the order shown (through
  `active`, so Review opens a folded column) and scrolls the card and its row (`[data-play]`, Review's row) into view.
- Sorted (RV-16): `lib/commentsort.ts`; the switch (`SortSwitch.svelte`) is beside "Open · n", sharing Write's
  remembered choice. By Type, an `h3.kind` heading starts each kind in the open list.
- A suggestion's new words carry `SuggestPast` under them (CM-8): a note when they undo an accepted suggestion, with
  See it (`see`: Resolved opened, the card picked and flashed), and Pick from before, from `past` (the line's versions).
  It sits in `{#key}` on the draft's id (KP-62): Continue on a folded suggestion draft switches drafts without closing
  the box, and a kept SuggestPast would offer the first draft's wordings.
- A comment on words carries `UndoWarn` under its box (#787): a warning when the words are ones an earlier comment's
  or suggestion's change put in, with the line's earlier wordings inside it; a pick (`pickWording`) switches to
  Suggest a change with those words, the comment as typed becoming the Why. While suggesting, the same warning
  (without the wordings: Pick from before has them) shows only when CM-8's note doesn't.
- A suggestion's reason (RV-27): "+ Add a reason" opens "Why (optional)" (focused); it is sent as `text` only when
  not blank, and Cancel or sending clears and folds it again.
- What is typed is kept (UX-9): a draft's `said` holds the comment while suggesting, `changed` the new words while back
  on Comment. Since RV-32 other words open a fresh draft instead of taking the typed one along.
- Playing (#210, with #226, board 85): `playing` is the row being played (Review passes it only while
  `player.on`: since SB-25 a click on a timeline block leaves the player paused there, which must not flip the sort). The list sorts by `playSort` (`comment-sort-playing`, Line unless changed while playing; the
  switch shows and keeps it meanwhile), the playing row's cards are `.slot.now`, and the first of them (else the next
  row's) is scrolled to the top of `.list`. Paused or stopped, the sort is the remembered one again.
- Its own scroll (RV-30): the aside is as tall as the window under the top bar; `.top` (the new comment box,
  "Open · n", the sort switch) is pinned and `.list` (the cards, On hold, Resolved) is the scroll box, beside the
  script and under it too (the user's pick). Under it (`under`: not `beside`, measured against the `.review` row by a
  ResizeObserver, as the row wraps the aside when there's no room) it also leaves room for the timeline's drawer.
  Code that scrolls the list scrolls `scroller` (`.list`), never `aside` or the page; `scrollIntoView({ block: 'nearest' })` on a
  card already does.
- Drafts (RV-32, `lib/drafts.ts`): the box is the open draft of `drafts` (bound with Review, which keeps them and marks
  their words); the others fold to one line each (`.folded-draft`, Continue = `go`). `start` on new words moves a blank
  open box, else opens a fresh one and the started one folds; `go` folds or drops the box you were in. Sending a
  draft (`finish`) removes that one even if the box moved on meanwhile. Never set `openDraft = ''` without `leave`
  or `close`, or a blank draft stays in the list.
- Opened on selected words (RV-31): `start(t, true)` doesn't focus the box, so the words stay selected (Ctrl+C); a
  typed key (`typesText`, not Space or a
  shortcut) while no field has focus goes into the box. `blank()` is nothing written (a suggestion with the words
  unchanged counts as blank): only a blank box closes on Esc, `dismiss` (Review, a click in the script that selects
  nothing) or a mousedown outside the form, the folded drafts and the script's cells (`[data-field]`, whose mouseup
  decides).
- A click on a card (`activate`) picks it and asks Review to bring its row into view (`onShow`, `bring`), as Write's
  Comments tab does; a click on its buttons, links or boxes only picks it, so a reply under the script stays put.
- Add comment / Add suggestion says "Adding…" while it is written (`adding`, AP-75); `send` ignores a second
  submit meanwhile. Until the Editor has read the comments (`notesRead`), the list says "Reading comments…" and
  Open's count is a spinner.
- A letter typed while the comment's box is still being made (CodeMirror is fetched on the first box) is added to the
  draft and the box takes the cursor after it when made; without this the first letters were lost on a slow computer.
