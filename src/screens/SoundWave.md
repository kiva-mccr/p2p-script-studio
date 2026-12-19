# `src/screens/SoundWave.svelte`

A sound file's tile in Reuse a file (AS-16d, Kiva 2026-12-13: "sound waveforms for sure"; mock-up
https://claude.ai/artifact/AFXYLLyV5izy86qxVaK93S): its waveform, drawn by wavesurfer.js once the tile is seen, and
hover to hear: the pointer resting on it a quarter of a second plays from that point, moving it jumps there (the
Hover plugin draws the line and the time), leaving stops it and goes back to the start. `onLength` gives the tile
its length badge (and the List its Length).

- **Used by:** `screens/SharedFiles.svelte`. **Tests:** `tests/e2e/shared.spec.ts`, `tests/unit/csp.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- It plays through the one player: a bare `MediaPlayer` (`kind="audio"`) hands its element to wavesurfer as `media`,
  so taking turns (AU-13) still works and no `<audio>` of its own is drawn (oneplayer.test.ts).
- wavesurfer.js and its Hover plugin are fetched only when a sound tile is first seen; the file is read then too.
  At most two waveforms are worked out at once (lib/waveturn.ts, shared with the player bar): each reads and decodes its whole file. Not behind `quiet`:
  the person is looking at the tile, waiting for it, as for a thumbnail.
- Rested on before the waveform is ready, it plays once it is (`pending`). The length badge takes no pointer, so
  moving onto it doesn't count as leaving.
- Taking turns: the element's own `play` event claims the turn in MediaPlayer, whoever called `play()`.
- wavesurfer's own `<style>` is allowed by its hash in the page's policy (lib/csp.md, `WAVESURFER_STYLE`).
- `sampleRate: 3000`: the waveform is worked out from the sound at 3,000 samples a second, enough for a tile, and a
  long music bed then takes little memory. `interact: false`: a click on the tile still ticks it.
- Colours are read from tokens.css on the box (`getComputedStyle`), since a canvas can't take `var(--…)`.
- `.sound` has `z-index: 0` so wavesurfer's own z-index 10 stays inside the picture, under the length badge.
