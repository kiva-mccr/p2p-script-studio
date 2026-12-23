# `src/screens/HistoryPlayer.svelte`

A version played beside its changes in History (HI-7; Kiva's pick 2026-12-23, "Play button + side player", mock-up
https://claude.ai/artifact/M1a1xXbksb1cmy2BkcHswm): the timeline's preview (`TimelinePreview.svelte`, docked, with its
`PreviewHost` and `Playhead`) fed the version's rows, led by a `Player` of its own; Then / Now over it, ✕, and a thin
line of how far it has played.

- **Used by:** `screens/History.svelte` (Play this version). **Tests:** `tests/e2e/historyplayer.spec.ts`,
  `cover.spec.ts`; the takes `tests/unit/history.test.ts` (`oldTakes`).
- **Tour:** none.

## Rules and pitfalls

- Takes and replaced files are rewritten in place: an old version plays today's. Which takes fit is
  `oldTakes` (lib/history.ts): a take fits a row when it read that row's words (its `text`); a row with one that
  doesn't passes in silence at reading pace and is tagged "words changed since, no take". Now plays every take, as Write does (an outdated one too).
- `now` is the newest save of the line worked in (History's `mineAt`), left out when that is the version picked: no
  switch then. Kiva's brief said "the version it is compared with"; Claude read Now as today's script and said so.
- A player of its own, never the Editor's: that one is stopped on History (lib/playing.svelte.ts `can`), and its plan
  is the open script's. The plan is made here on each start (`go`), from this version. Both use the same two
  `<audio>` elements (lib/takesound.md) and `claim` (lib/onesound.ts).
- Fresh-eyes review: Then / Now never hands the step's very end as the time (a row shorter in the other version
  started the row after it); rows get ids (`giveIds`: a hand-written script has none, and everything here is kept by
  id); `hush` (the Editor's windows over the script) pauses it, as Space and Esc are that window's then.
- It starts once the takes and the videos' lengths are read (`readTakes`, `readClipLengths`), on the first changed row that is in the plan, else the top. Then /
  Now keeps the row and how far into it, playing or paused; a row not in the other version keeps the time.
- The dialogue is always shown over the picture (the old words are the point); the on-screen title follows the
  version's own setting. The words are TimelinePreview's `data-hide`.
- The Playhead gets no tracks (`box: undefined`): nothing here drags it. The pictures' addresses are made here and
  freed on closing or switching; the videos kept in memory (`kept.urls`) are used when they are there.
- A silent row's length uses the open script's `silent rows` setting (lib/voice.md `silent`), not the old version's.
- Esc closes and Space plays through `keys` (a layer while it is open). Picking another version closes it
  (History's `light`).
