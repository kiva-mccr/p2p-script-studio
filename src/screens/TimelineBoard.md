# `src/screens/TimelineBoard.svelte`

The timeline's Storyboard layout (BD-2, Kiva's picks 2026-12-18, mock-up https://claude.ai/artifact/7hEfv6aX7sdz2h6e2cUJDn):
Export / Share's storyboard (`Storyboard.svelte`) filling the window, its frames from the timeline's own layout, with
the details' ticks, S/M/L and Print… in a bar above it. The frame under the playhead is outlined; a click on a frame
moves the playhead there (the board stays), a double click or Enter goes to it (back to the drawer, its row picked).

- **Used by:** `screens/Timeline.svelte`, when `shownAs.is` is `board` (lib/shownas.svelte.md). **Tests:**
  `tests/e2e/timelineboard.spec.ts`, `cover.spec.ts`.
- **Tour:** none (Timeline's own card names it).

## Rules and pitfalls

- One set of settings with Export's (lib/storyhow.svelte.ts): Kiva's mock-up showed them shared.
- The ticks sit in the bar, not a drop-down: a button menu of a screen's own is against screens.md (only AddMenu).
- Files missing from the folder show their names, not "Still to find": the Editor's check of missing files reaches only
  Export. A row's "to find" notes do show.
- Printing goes through the Editor (`onPrint`, the same `printBoard` as Export's), through Write or Review.
- The Timeline keeps its tracks laid out under the board, hidden (`.timeline.board .body`): one timeline in every
  layout, so zoom, scroll and the picked block carry over, and the playhead moves under the board.
- TL-2a (Kiva's pick 2026-12-21, "Bigger frames"): the board spans the page's whole width, however wide the window
  (it stopped at 1,240 px before); S/M/L stay 5/4/3 to a line, so the frames grow.
