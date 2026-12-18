# `src/lib/framedraw.svelte.ts`

The preview's pencil (DR-2), out of `Timeline.svelte`: `frameDraw(at)` gives the pencil's doing (pause, copy the
preview's picture with lib/framegrab.ts, hand it to the plugin picked as a row's file is handed, with its moment),
and tells lib/moment.svelte.ts where rows start and how to show a moment again.

- **Used by:** `screens/Timeline.svelte` (made there). **Tests:** `tests/e2e/framedraw.spec.ts`.

## Rules and pitfalls

- From the fresh-eyes review (PR 923): one copy at a time (`busy`): a second press put the stage's size back under
  the first and handed over a blur. The file's seconds are the playhead's into its block plus the block's start
  after its row, both from one layout; "Show" adds them to the player's own start for the row once it has a plan
  (made at its last start), since `cue` seeks in that plan: after a row before it changed length while paused, the
  layout's start landed seconds off.
- Made while the Timeline is being set up, never later: its effect belongs to that screen (as lib/playhead.svelte.md).
  The Timeline's values come in as getters.
- A hold's or placeholder's frame belongs to the row before it, as a comment on one does; its seconds are counted
  from that row's start, so they can be longer than the row.
- Playing is paused first, so the picture copied is the one the person stopped on.
- "Show" needs `canPlay` (the playhead can't be put anywhere while a take is being recorded); it opens the preview
  if it was closed, and never unfolds the drawer (folded, the preview shows above its bar).
