# `src/lib/previewhost.svelte.ts`

What the timeline's preview shows (RL-3, out of `Timeline.svelte`): `onScreen` (the shot at the playhead),
`showing` (its pictures, card, tag and each video's edit, new only at a cut), `upcoming` (the next shot, made ready
under it, PB-1), `words` and `title` (the text over it, SB-23), and the videos to copy ahead (`want`, CR-5).

- **Used by:** `screens/Timeline.svelte`, which passes them to `TimelinePreview.svelte`. **Tests:**
  `tests/e2e/timeline.spec.ts`, `previews.spec.ts`, `videokeep.spec.ts`, `playguard.spec.ts`.

## Rules and pitfalls

- Made while the Timeline is being set up: the `want` effect is the Timeline's, and runs while the script is open.
- `showing` and `upcoming` go through a string key (`describe`), so the preview's layers change only at a cut, not
  on every frame of `into`.
- SB-23: the Text switches (`PreviewText.svelte`) show in Write and Review alike (unlike Wide / Upright); the on-screen
  text is `title` and the dialogue's words `words` here (both at once since SB-26); the dialogue's time is `into` (lib/playhead.svelte.md), read every frame
  while that row plays, else `into`;
  the 100 ms tick missed short words under load. Since SB-24 it sits in the View panel (`TimelineView.svelte`).
- It tells the cache which videos to copy (`want`, CR-5): the one on show and the next ones in the script, 3 in all
  (`soon`), and none while folded with no preview on show.
- A block an earlier row's clip covers is asked through `coveredAt` (lib/timeline.md), never `t < covered.seconds`:
  one covered wholly shows the clip to its very end, and `nextCut` skips its own shots (Kiva saw its picture flash).
