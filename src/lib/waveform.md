# `src/lib/waveform.ts`

A take's waveform for the storyboard timeline (SB-1): the take decoded at 8 kHz, cropped and made louder as it plays
(`cleaned`), then the loudest sample in each of 200 parts (`peaksOf`), drawn as an SVG path (`wavePath`).

- **Used by:** `screens/Timeline.svelte`; `lib/voicejoin.svelte.ts` uses `peaksOf` on each take as it is decoded,
  `screens/VoicePreview.svelte` draws them with `wavePath`. **Tests:** `tests/unit/waveform.test.ts` (the decoding only in e2e).

## Rules and pitfalls

- Two takes are read and decoded at a time (AR-5, `work`), and the timeline asks only for the takes in view or a
  view's width either side: it used to ask for all at once on every visit (40 takes: 5.9 MB read, 2 s, 9 s on a slow
  processor).
- Made once per take for the visit (keyed by row, recording time and crop); a take that can't be read gives null
  and the timeline shows no waveform for it.
