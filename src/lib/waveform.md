# `src/lib/waveform.ts`

A take's waveform for the storyboard timeline (SB-1): from the waveform kept in the take's JSON (`wave`, AR-5c,
`keptPeaks`), or for a take from before, the take decoded at 8 kHz; either way cropped and made louder as it plays
(`cleaned`), then the loudest sample of every WAVE_STEP (40 a second, `peaksOf`); `evenBars` cuts those to one bar every 3 px of
the take's width on screen, drawn as an SVG path (`wavePath`).

- **Used by:** `screens/Timeline.svelte`; `lib/voicejoin.svelte.ts` uses `peaksOf` on each take as it is decoded,
  `screens/VoicePreview.svelte` draws them with `wavePath`. **Tests:** `tests/unit/waveform.test.ts` (the decoding only in e2e).

## Rules and pitfalls

- Two takes are read and decoded at a time (AR-5, `work`), and the timeline asks only for the takes in view or a
  view's width either side: it used to ask for all at once on every visit (40 takes: 5.9 MB read, 2 s, 9 s on a slow
  processor).
- Made once per take for the visit (keyed by row, recording time and crop); a take that can't be read gives null
  and the timeline shows no waveform for it.
- AR-5c: a take keeps its waveform in its JSON (`wave`, made by `waveOf` in lib/cleanup.svelte.ts when it is
  measured), so the timeline draws it without reading or decoding the sound. Only a take from before AR-5c is still
  decoded here, and only until `VoiceOver.levelAll` has added its `wave` (once, for everyone). The decode path stays
  for a folder that can't be written. `keptPeaks` must stay a match for `peaksOf(cleaned(…))` (`waveform.test.ts`).
- KP-36 (Kiva 2026-12-14): never a fixed number of bars per take. 200 a take melted into a solid shape on a short
  take and thinned to lines on a long one. The timeline keeps the full-detail peaks and `evenBars` makes one bar
  every `BAR_EVERY` px from the take's width (TimelineTracks' `voWidth`); zoomed in past the detail, a peak repeats.
