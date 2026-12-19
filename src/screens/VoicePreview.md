# `src/screens/VoicePreview.svelte`

Export > Voice-over's preview (EX-11, #237 on board 86): the joined file's player, and every row with its take's
waveform and length. While it plays, the row being heard is lit (pale blue, bold), scrolled into view, and its
waveform fills in blue up to the playhead. Click a row to hear the file from there.

- **Used by:** `screens/ExportVoice.svelte`, which makes the file and the lined-up clips. **Tests:** `tests/e2e/voice.spec.ts`.
- **Tour:** none.

## Rules and pitfalls

- Waveforms are the 60 bars worked out as each take was decoded (lib/voicejoin.svelte.ts; `wavePath` from
  lib/waveform.ts), each take scaled to its own loudest moment. A row with no take, or one silent for its read time, is a flat line.
- The time is read every animation frame while playing (timeupdate alone moves the fill in jumps, 4 times a second).
- Nothing is lit before the first play (time 0, paused), in a pause between takes, or after the end.
- The filled part is a second copy of the waveform clipped with `clip-path: inset(…)` in a style attribute, which the
  policy allows (lib/csp.md); no <style> tags are made.
- Scrolling into view is `block: 'nearest'`, only when the lit row changes while playing, so a paused list stays put.
- The joined file plays with the site's player bar (`PlayerBar`, its waveform as the bar; Kiva's pick 2026-12-19),
  not the browser's controls. A row's click still moves the element; the bar follows the element's own events.
