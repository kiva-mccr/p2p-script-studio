# `src/screens/History.svelte`

The History screen (mock-up 5): versions newest first (what changed, who, when); the picked one's changes, old
struck through and new in green, compared with the version it was made from; Restore this version. Publish
official version (mock-up 7): a named version, w1, w2 … (#240; r for sends, ap for approvals, v for older ones); with any, the small saves between them fold into one line.

The timeline above the list is `HistoryTree.svelte` (HI-4a); a click there is `pick`, which also lets the list reach
that far back.

Lit dots (HI-4b): `picked` is the base and `others` are lit after it; `light` is the one way they change (the list, the
timeline, a drag, Back to my newest save). Back to my newest save (#780 and HI-12; was Back to where I am, before
that Return) lights the newest save of the line worked in alone (`home`, `mineAt`), as History opens, and leaves an
older save looked at (`onMove(null)`); it is off when that is all that is lit and no older save is looked at.

HI-12, the ring is you (Kiva's pick A, 2026-12-17): the ring dropped on a dot (`drop`) with nothing else lit is
`onMove`: an open line's newest save (`tips`, not closed) is worked in, any other save is looked at. The Editor holds
the older save (`viewing`, passed back as `looking`): History opens on it, "You are here" sits on it (`hereAt`), the
headline reads "You are at …". With dots lit for a join the drop only moves the base, as before. A click in the
list or on a dot still only looks. Split Off from here (over Write) opens History with the name box (`splitAsked`). It clears `moved`, or a Split Off's Cancel lit the old dots again. Looking
round, the headline says "Looking at r1 · you are in Working line" (it said "Starting from r1", which read as moving). With others lit, `HistoryJoin.svelte` takes the place of the
changes. Join Lines works when the base is the newest save (index 0) and a cell is taken: `onJoin` (Editor, `file.join`).
Otherwise it says why in a dark line beside it and shakes; it is never `disabled`, so the click can explain.

HI-7: Play this version (beside Restore, for a version with rows) opens `HistoryPlayer.svelte` right of the changes
(`.dock`); `playing` is the version it is open for, cleared by `light`, so another version picked closes it.

- **Used by:** `screens/Editor.svelte` (the Write · History switch). **Tests:** `tests/e2e/history.spec.ts`.
- **Tour:** its own cards, declared at the top of the file (lib/tour.md).

## Rules and pitfalls

- HI-9: Delete this version (or Delete this branch, on a split) sits beside Restore for a version `unchanged` allows,
  not while the script is locked; the timeline gets the same branches in `removable`, for the bin on their name. The
  Editor (`onDelete`) reads fresh, deletes, and draws History again; Undo is the Editor's.
- The versions Join Lines reads have repeated ids mended (`parseVersion`, lib/script.md) as they are parsed, base included: an
  old version can hold one row id twice (saved before KP-22), and the Join panel's rows are keyed by id (KP-23).

- A Files change shows previews (`FilePreviews`, Kiva 2026-12-10) only of the files put in (under the + lines) or
  taken out (grey, under the − lines), compared by path: a file whose credit or edit changed gets none.
- Join Lines goes through `land`: the timeline plays the join (HI-4f) for `join-glide` ms (750), then `onJoin`.
  With less motion asked for it doesn't wait at all; a second press while it plays does nothing.

- Old and new text show formatting, as Write does.
- UI-6 (Kiva's pick of board C, https://claude.ai/artifact/5fGeoutZwMkZ7gu72T9aF3): the changes are a list, no boxes.
  A Dialogue or On screen change shows one line with only the changed words marked (`wordChanges`, lib/wordchanges.md);
  null from it means before and after, as before. A comment shows as one line under its change (`brief`), the full
  card only at the bottom; those nothing changed for yet open from the "N comments not acted on yet" link (`restOpen`).
  The Status change is one quiet line under the changes (`statusChange`), and carries the tour's `changes` mark when
  it is the only change.
- AR-2: `versions` is `$state.raw` (a deep proxy of 2,000 slowed every lookup): replace the list, never change a
  version in place. Lookups by id go through `placeOf` and `officialAt`, never `find` or `indexOf` on the list: each
  shown entry asks, and walking 2,000 for each made listing every older version take four minutes.
- A send for review with a note shows the note under its entry (`message`, RV-8), lines kept. It and the reviewers'
  `notes` are drawn with `toHtml(showLists(…))` (KP-33), as Write's Comments tab shows them: marks drawn, the rest
  escaped. Not NoteText: the entry is a button, which can't hold its tick boxes and paragraphs.
- YT-1: a published video is "p1 · Published", shown as an approval is, with its link under the entry and as a
  link (only through `webLink`) in the detail. "Unpublished" is no version but keeps its own line (`isUnpublish`),
  never folded into the small saves.
- Comments (RV-6, board 48; shown as UI-6 says above): placed by `lib/historycomments.ts`; a version shows those placed on every version since
  the one it is compared with, so an official one gathers its folded saves. One placed under a cell the picked
  version's changes don't show (changed back since) goes to the bottom list. Read-only; "Open in Review" calls
  `onOpen`, which Editor sends to Review's card. `notes` come from Editor, read again as History opens.
  PF-4: `placeComments` gets `from`, the oldest version a shown one covers, so only those get comments; it grows
  as more are shown. Pass the covered range, not just the shown 50: an official version gathers saves far below.
- The newest version is the current one: no Restore button on it.
- An official version is compared with the official one before it, of any letter (the first with the version it was
  made from). Names come from `versionNames`, never a count of their own here.
- History opens where you are: the newest save of the branch worked in (#780, 2026-12-16; Kiva: "when I come back
  to the timeline it is marked on the latest version not where I actually am"). It used to open on the newest official
  version, which after a review put the ring on the pill.
- A send for review that made a version (RV-9) shows as one line, "r3 · Sent for review", without "Published by";
  one that made none is not folded and reads "Sent for review (still w2)". An approval is "ap1 · Approved" (#240).
- The Publish button sits outside the `Versions` nav, so the nav's buttons are only versions (tests count them).
- Publishing goes through `Editor.svelte` (`onPublish`): what is waiting is saved first, then script.md as it is
  on disk is what gets published.
- HI-3: only the newest 50 are listed, then "Show 50 older"; after that click a hidden marker under the list loads
  50 more whenever it comes within 400 px of view. It is watched again after each load, since older saves can fold
  into one line and leave the marker still in view. The picked version is always shown.
- HI-4c: "current" is `mineAt`, the newest version of the branch worked in (`branch`), which a join lands on and
  which has no Restore; in a named branch History opens on it. Split Off is offered for one lit dot (HI-4k: the newest of a
  line too, `tips`, to start a new named pass); it asks for a name in the bar (the user's pick), and the timeline previews the line
  under the name as it is typed. Off, a click says why, like Join Lines. The split itself and going into a branch are
  the Editor's (`onSplit`, `onGo`): the script opens again in that branch.
- HI-4j (Kiva, 2026-12-11): a click on a timeline dot lights it beside the base, so with exactly one dot lit and
  nothing taken, Split Off makes that dot the base (through `light`) and starts from it; the button isn't shown off
  then (`fromLit`), and Cancel or Esc puts the base back.
- HI-4k (Kiva, 2026-12-11): Split Off from the newest save of a line starts a new named pass ("Pass 2"); the old
  line stays open, one click on its name away. The timeline previews the new line from a newest dot only while the
  name box is open (`naming`), or every visit to History would show a "New branch" line. From a newest dot the split reads
  the folder again (`startOf`) and starts from that line's newest save as it is now: someone may have saved since.
  `load` closes the name box: open, it keeps `fresh` true and so keeps itself showing. The bar reads "Starting a new
  branch" while the box is open.
- HI-4g: a rename from the timeline is the Editor's (`onRename`, which reads the records fresh and updates the top
  bar); History puts the new record in `named` and offers Undo, which renames it back.
- HI-4c, second part: a join lands where the base is (`onto`): the newest version of an open branch joins onto that
  branch, anything else starts a new branch (named first, in the same box as Split Off, `naming`). The base's text
  is the join's base, never `versions[mineAt]`. `closable` are the open named branches whose newest version a taken
  cell came from; the tick box hands them to the Editor (`onJoin`'s `close`), which closes them after the join.
- `load` sets `picked` before `versions`: with the versions shown first, index 0 (the newest save of all, maybe
  another branch's) was the base for a moment and the bar read "Starting from …".
- HI-4d: History opens on a version of the branch worked in, not of any branch: on the working
  line with another branch's r version newest it read "Starting from r1". `reviewing` is `outForReview` of what
  is loaded, left out when that branch is closed or there are no named branches.
- A published branch (YT-1c, `lock.on`): no Restore. A join into the published branch is stopped by the Editor,
  with a message; Split Off stays, as that is how the next version starts.
- A version's line and a comment's author have the person's dot (ME-1); a version by several people, or made
  outside the app, has none.
- `quick` (RF-1b, lib/turns.md): an edit saved while in review is titled "Quick fix during review: …".
- A comment's and a reply's text are drawn with NoteText (KP-100), as Write's Comments draw them: a quote of the
  script (CM-7) is a grey-bar quote whose "— Row 3 · Dialogue" is a button to that row in Write (`onRow`, Editor's
  `writeRow`; a row gone gives a notice), and row links (RL-1) show as their plain words (no `peek`). The one-line
  comment under a change uses `linkWords(flatQuotes(…))`, never the Markdown (history.spec.ts). `.text` is a div
  around NoteText: no `white-space: pre-wrap` on it, or the space between NoteText's lines shows as blank lines.
