# `src/screens/ClipBar.svelte`

A row's clip that is longer than the row, drawn on the video's own tile in the timeline (SB-21, the user's mock-up
https://claude.ai/artifact/VC9NDzfzvKSZQX4MQrtGUj): the video's ▶ grows into a see-through dark bar to where the clip
ends, finished by a white box with an icon and a word for what it does ("under next", "waits", "cut", or "plays on" for
a clip still running at the script's end). Running on, a faded, hatched tail of the video lies over the start of what
follows; stopping, a stitch's thread (purple, dashed, a dot on the row's edge) at the row's end; waiting, the same at the clip's end, where the row now ends (SW-2, `data-ready`). A click on the bar opens the three choices (a menu); the row's
panel (`TimelinePanel.svelte`) keeps them too.

- **Used by:** `screens/TimelineTracks.svelte`, one per `clipBars` entry (lib/timeline.ts). **Tests:**
  `tests/e2e/timeline.spec.ts` (SB-20, SB-21), `tests/unit/timeline.test.ts` (`clipBars`).
- **Tour:** none.

## Rules and pitfalls

- What's drawn comes from `clipBars`, which reads `layout`'s blocks, never its own sums: the bar, Play and the exports
  always agree. A clip whose length isn't known draws nothing (it stops, as before SB-20).
- The bar is a sibling of the row's button in the blocks lane, not inside it (no button in a button); it is placed in
  % like the blocks, inset 4 px. The row's own ▶ badge on that picture is hidden (`.blk.barred`) so it isn't drawn twice.
- The menu is `position: fixed`, opened above the bar: the tracks' box scrolls and would clip it. It closes on a click
  elsewhere, Escape, a choice or a resize, but not on scroll: focusing it scrolled the window in tests and closed it
  at once.
- A short tile keeps the box's icon; its words are cut first (ellipsis).
- In Review (read only) the bar is a picture, with no menu; a click goes through to the block (a comment).
- No script text in it (only the app's words and a length), so nothing for Feedback's Cover.
- SB-29 (Kiva, 2026-12-14, option A of https://claude.ai/artifact/Hh3k1Tr4PGEG6ja9Caou5n): the tail runs full height
  and starts 6 px back on the clip's own tile, so the 3 px seam between tiles never splits it from its clip, and
  `.whole` draws one outline round the clip's part of the tile and the tail (accent when the row is picked). The row
  under it shows its number where its own picture starts (`TimelineTracks.svelte`).
- Its menu's words are `CLIP_NAME` from `RunOn.svelte`, the one set every place uses (AS-27).
- Esc in the open menu stops there (`stopPropagation`): in Full it otherwise also reached the layout's Esc and went
  back to the drawer with the menu (found by TL-2c, when changing a clip moved to Full).
