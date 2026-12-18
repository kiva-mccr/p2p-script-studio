# `src/screens/TimelinePanel.svelte`

The panel under the storyboard timeline's tracks (SB-1) for the block picked: a row's pictures as one line by place
(`PictureLine.svelte`, AS-31b: link, split, reorder, + Add, only for the timeline), the picked picture's bar (`PickedPicture.svelte`: In the
timeline, Use as, Sequence or Collage, ▶ Play from here), the collage's places (`CollagePlaces.svelte`: Where, Size,
Arrange with its layouts, step 3), cut on a word (SB-6), what a clip
longer than the row does (SB-20: runs on, the row waits, or stops), and + Hold or + Placeholder; for a hold or
placeholder, its seconds and words (`AfterEditor.svelte`) and ✕ Remove. Split out of `Timeline.svelte` (CU-1).

- **Used by:** `screens/TimelineTracks.svelte` (Write only: Review is read only and has no panel; hidden while playing).
  **Tests:** `tests/e2e/timeline.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Every choice goes into the row's `Timeline:` line through `onTimeline` (`changeChoices`, `lib/timeline.ts`), or
  its Files through `onFiles`, as everything on the timeline: never keep its state here.
- + Hold and + Placeholder pick the new block (`selected`), so its editor opens at once; ✕ Remove picks the row.
- A picture added here is copied into `assets/` and marked timeline only (`markTimelineOnly`); a failed copy is a
  message (`onNotice`), never a raw error.
- The small pictures come from Timeline's `picture` snippet and keep its styles; `.mini` only sizes them (`:global`).
- Feedback's Cover: the pictures' names and the cut words are the script's, in `data-hide`.
- Cut on a word: the dialogue's words as buttons; a click toggles a cut there (at most one fewer than the
  pictures). Saved as the words (`cuts at "water"`), matched again in order; a repeated word is saved with the
  words after it that tell it apart (`cutWords`), never as the word alone, which would land on its first time.
  The look (board 78, option B): a blue line with the next picture's number before each cut word, the word outlined,
  a dashed line on hover where a cut would go. With every
  cut used, a click moves the nearest cut; the first word takes none. The word just clicked shows no hover line
  until the pointer leaves it (`quiet`): taking a cut off left the dashed line behind, which looked like a cut.
- SB-8: every take is heard in Write by the Editor since AU-14 (`toHear` there), cut on a word or not. The cut panel's `.timed` line says where the cut times come from (`timedBy`): heard in
  the take, or estimated (no take, not heard yet, being heard, couldn't be heard). Status, so not `help`.
- AS-12: Cut on a word shows for a sequence, and for a collage's one place whose pictures take turns (`cutPlace`); its
  numbers are the pictures' numbers in the row (`first`), and the room for cuts is that place's. With two such places
  there is no line (whose cuts would they be?). A collage's places change through `setPlaces`: Files and the Timeline
  line in one `onFiles(id, files, line)`, so it is one change to undo.
- SB-30: a row with a length set by hand says "set by you" in its top line, with the warning when it overrides a take
  or a read time (`paceWarning`), "Back to …" (takes `lasts` off), and on a silent row "Use 4 s for every silent
  row" (`onStill`: the script's `silent rows`; Write puts silent rows set to that same length back to it). The top
  line stays one line: nothing new takes room in the panel (Kiva: the timeline is tall enough).
- AS-22: a row's inset clips are the inset track's, so the panel's picture list leaves them out; since AS-31c they
  show in the line's Clips on top box (`topWays`, `onSwapTop`, `onPickTop`).
- AS-27: the clip-longer-than-the-row choice is `RunOn.svelte`. SW-2: it is the row's clip's end line ("Its end"), Stop, Run on, Waits; the clip always starts with its row, so it has no start line (Kiva's card 3: ready-mades only, a sequence stitches to words).
- AS-28: under Cut on a word, Cut at a time (`TimeCuts.svelte`) for the same pictures: the sequence's `block.shots`, or in a collage the place with turns (`block.places`).
- Step 3: a place set by hand is written with its layout's name (`collage side by side` when it was the app's own),
  or past three places with every place's box, so the other places never move. A box belongs to its place, not its
  pictures: `setPlaces` hands it to the pictures now there (a swap, a move along the line).
- Saved layouts are read from the picked folder (`root`) when the panel shows and after each save or delete; a delete
  offers Undo through `onUndo` (a Ctrl+Z step too, `again`).
- Step 7 (AS-30d): the collage place picked (`picked`) and lit (`lit`) are bound up through TimelineTracks to Timeline.svelte, so the big preview's boxes pick and light them; a place set by hand is `placeByHand` (lib/places.ts), shared with the preview.
- Use as (AS-31a, lib/swap.ts): the picked picture's bar has `UseAs` with only that picture's ways (AS-31b: Kiva 21:20Z
  called the old one, every picture × every way, "in no way usable"); each chip has the same ways on its right-click
  (`waysOf`, `onSwap`). A chip carried into a place's box or onto "Drop here: own place" is the same swap (join, own).
- AS-31b: the picture picked (`pickPath`) and the collage's place picked (`picked`, bound up to the preview) follow
  each other through two `$effect`s, each writing only the other inside `untrack`: picking a chip picks its place, a
  place picked elsewhere picks its first picture. `chosen` falls back to the place's first picture when `pickPath`
  is another row's.
- The line's picked chip is `chosen` itself (a function binding), so the line and the bar never disagree after another
  row is picked; In the timeline makes the picture shown in the bar the picked one before it toggles.
- A sequence is one place in the line: a move there changes only the Files order (never `same place`, which would
  join them all when Collage is switched on), but a new last picture sets `clip stops` (`reorder`, as swap.ts does).
  A split turns Collage on with the two places, drops the cuts (they were the whole sequence's and would land on
  other pictures) and pins a wordless row's length.
- #846 (Kiva, 2026-12-17: "Doesn't have a reuse???"): the picture line's Add and the bar's Add (no picture picked) are one
  `PictureAdd` (snippet `addMenu`): Choose a file… or Reuse a file… (only where Write passes `root`). Reused files come in
  as chosen ones do: timeline only, last in the row. Needs `here` (the script's folder name) for Reuse a file.
