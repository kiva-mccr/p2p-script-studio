# `src/lib/previewhost.svelte.ts`

What the timeline's preview shows (RL-3, out of `Timeline.svelte`): `onScreen` (the shot at the playhead),
`showing` (its pictures, card, tag and each video's edit, new only at a cut), `upcoming` (the next shot, made ready
under it, PB-1), `words` and `title` (the text over it, SB-23), and the videos to copy ahead (`want`, CR-5).

- **Used by:** `screens/Timeline.svelte`, which passes them to `TimelinePreview.svelte`. **Tests:**
  `tests/e2e/timeline.spec.ts`, `previews.spec.ts`, `videokeep.spec.ts`, `playguard.spec.ts`.

## Rules and pitfalls

- Also made by `screens/HistoryPlayer.svelte` (HI-7) for an old version: `voice` there is only its `takes`.

- What a block shows at a moment and each picture's edit are lib/onscreen.ts (`shotOf`, `editsOf`), shared so the
  video export's test can hold its plan to the same.

- A clip fitted to its row (AS-20) gets its turn from its row's block in `describe` (`inSlot`), so the key changes
  with the row's length too.

- Made while the Timeline is being set up: the `want` effect is the Timeline's, and runs while the script is open.
- `showing` and `upcoming` go through a string key (`describe`), so the preview's layers change only at a cut, not
  on every frame of `into`.
- SB-23: the Text switches (`PreviewText.svelte`) show in Write and Review alike (unlike Wide / Upright); the on-screen
  text is `title` and the dialogue's words `words` here (both at once since SB-26); the dialogue's time is `into` (lib/playhead.svelte.md), read every frame
  while that row plays, else `into`;
  the 100 ms tick missed short words under load. Since SB-24 it sits in the View panel (`TimelineView.svelte`).
- `backSoon` (PB-26): the reversed clips coming next (the rest of this row's sequence and the next two rows with
  pictures; holds and placeholders skipped), with where each starts (its cut's
  end, `Infinity` for the file's end); Timeline.svelte opens them early (lib/backwards.md `early`).
- It tells the cache which videos to copy (`want`, CR-5): the one on show and the next ones in the script, 3 in all
  (`soon`), and none while folded with no preview on show.
- A block an earlier row's clip covers is asked through `coveredAt` (lib/timeline.md), never `t < covered.seconds`:
  one covered wholly shows the clip to its very end, and `nextCut` skips its own shots (Kiva saw its picture flash).
- AS-12: a collage shows each place's picture of the moment, and `nextCut` is the first cut in any place. A cut
  inside one place is a new shot (a new layer) holding the other places' pictures again, so a collage with turns
  gives `ats`, each picture's own seconds: a video elsewhere is made ready ahead at its moment and carries on, where
  without it it started again (timeline.spec holds it). A collage without turns gives `at`, the row's time, as a
  plain shot does (PB-24a): without it, a clip in one that waited for its file was never put back (catchup.spec).
  A hold after such a collage gives `ats` too (each place's last picture, since its own turn began).
- AS-22: `inset` is the inset clip of the moment (`insetAt`, from the playhead's block start plus `into`); its video, and the next inset's, are copied ahead with the shots'.
- AS-22 review: the inset videos to copy ahead are one key (`#insetSoon`: the one on show and the next video after the playhead), so the list is not made again every frame.
- AS-25: `insets` (once `inset`) is every inset clip of the moment (`insetsAt`); all their videos are copied ahead.
- KP-66: `coming` is the clips on top due next (`insetsSoon`), through a string key so it is new only when a clip comes
  or goes, none while the playhead is dragged; their videos are copied ahead with the others.
