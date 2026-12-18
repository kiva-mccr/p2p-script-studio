# `src/lib/readymade.ts`

Ready-made stitches (SW-2, Kiva's go 2026-12-18 15:05Z, mock-up https://claude.ai/artifact/FPe3m7qF8nQ27iANwCNP7L): a
clip on top's end as one choice. `endWay` reads which one its words say (Its own length, Stop at the row's end, Fit
its turn, Exactly…, or a stitch); `readyEnd` gives the clip's words and its Files line's edit for a ready-made.

- **Used by:** `screens/ClipTiming.svelte` (the choices and their names), `screens/TimelineTracks.svelte` (`readyEnd`,
  written with `changeInset` and `withInsetEdit` in one change). **Tests:** `tests/unit/readymade.test.ts`.

## Rules and pitfalls

- No new words (Kiva's card 1, today's names): each ready-made writes what today's switch wrote (`stops`, `fit turn`,
  `for` with `fit row`, a speed), so an old script reads as the same choice and plays the same. The test holds it.
- "Stop at the row's end" is a cap, not a pull: a clip shorter than its row ends at its own length, no held frame.
- Picking one lets go of an end stitch in the same change (one Undo step); a start stitch stays, and so does `fits`
  while a start stitch is left.
- Stop keeps a length typed (`for 12 s stops`: a 12 s picture cut at its row's end), and reads before Exactly….
- Fit its turn keeps ` stops` (it says whether the fill stops at its row's end, the panel's run-on choice under it);
  Its own length and Exactly… drop it (they run on).
- The speed stays in the edit for every way, but the Files line writes no speed under a fit (`fit row`, `fit turn`).
