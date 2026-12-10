# `src/lib/subtitles.ts`

Subtitles (CC-1, EX-5; mock-up agreed 2026-12-02): `combine` lines up what the speech model heard in the finished video
with the script's dialogue, `fromTimeline` gives the script's words timed like the timeline (no video yet), `cut`
makes subtitles from either, `toLines` breaks one into lines, and `subtitleFile` writes .srt or .vtt.

- **Used by:** `screens/Subtitles.svelte`. **Tests:** `tests/unit/subtitles.test.ts`, `tests/e2e/subtitles.spec.ts`.

## Rules and pitfalls

- The video decides what was said; the script decides how it's spelled. Words the same once `plain` takes off case
  and punctuation are `same` (the script's word, punctuation and all). A heard word that `soundsLike` the script's
  (the same number, or a few letters apart; words under 4 letters must match) is a `fix`, spelled as the script.
  Everything else is gathered into one `diff` per stretch: said differently, said and not in the script, or in the
  script and not said (left out, its time where it would have been).
- Lining up is an edit distance in a band of 300 words round the diagonal (a long video doesn't need n × m cells).
  A reworded word costs as much as one left out plus one added, so ties don't matter: the stretch is one `diff`.
- A `diff` never runs across two rows, so a subtitle never does either.
- `cut` limits: `lines` × `perLine` letters, 7 s, ended by a 1.5 s pause or a new row; after a sentence end once the
  subtitle is past 60% of a line or the next word waits 0.3 s. Too long: split after the last full stop, else comma,
  in its latter part. Times: at least 1 s where there's room, 2 frames (0.08 s) clear of the next.
- `toLines` scores every space: as even as can be, a full stop or comma at the end of line 1 preferred, never ending
  line 1 on a small word ("the", "of"). Text typed with a line break keeps its own lines.
- The screen keeps a user's swaps by the piece (`start|heard|script`) and edits by the cue's pieces (`from-to`), so a
  change to Each subtitle's settings, which cuts again, can drop typed-over text and nudges.
- `timelineFile` is the file "from the script's timeline" in one call, for Published video (YT-1): the same
  `fromTimeline`, `cut` and `toLines` the Subtitles screen uses, so the two can't drift apart.
