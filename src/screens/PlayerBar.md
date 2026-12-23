# `src/screens/PlayerBar.svelte`

The site's own player bar (Kiva 2026-12-19, mock-up https://claude.ai/artifact/R59gep4XXmDkUHaQ7t4CBC, option D, picked
player by player): the take's blue ▶ pill showing where it is, a bar with a round handle to drag or click (a blue dot
in the handle while paused), the length, and mute. A sound's bar is its waveform (`wave`), drawn by wavesurfer.js
with the played part in blue; a video's is a plain line under the picture (PX-2).

- **Used by:** `screens/VoicePreview.svelte` (Export > Voice-over), `Preview.svelte` (a sound in Images and files),
  `LookBig.svelte` (a sound or video shown big), `VideoPreview.svelte` (Export > Video's saved video),
  `Subtitles.svelte` (Export > Subtitles' video); `Preview.svelte` also for a video in Images and files. **Tests:** `tests/e2e/playerbar.spec.ts`, `previews.spec.ts`, `voice.spec.ts`,
  `tests/unit/waveturn.test.ts`.
- **Tour:** none.

## Rules and pitfalls

- Full screen (PX-3, Kiva's pick 2026-12-19, mock-up https://claude.ai/artifact/DdFhZgwc8iLS26VJCbzGwU): `full` is the
  box holding the video and this bar; the last button, F (outside text boxes) or a double-click on the picture put it
  in the browser's full screen, Esc or the same again bring it back. The box gets `player-full`: in full screen the
  video is fixed over the whole screen and the bar floats on a white strip along the bottom, fading (`idle`) after two
  seconds of a resting mouse while playing. A pause or play (Space, F, a click elsewhere) counts as a move: paused, the bar
  shows at once (code audit 12-23). Not on the small video in Images and files (Kiva: too narrow).
- It plays the element `MediaPlayer` hands over (`onMedia`) and draws no `<audio>` of its own (oneplayer.test.ts), so
  taking turns (AU-13) still works: the element's `play` event claims the turn in MediaPlayer.
- It follows the element's own events, whoever moves it (a row's click in Voice-over, another player taking the
  turn); where it is is read every frame while playing, as `timeupdate` comes only four times a second.
- The handle is Bits UI's `Slider` (already in the site): drag, click on the bar, Home and End; the arrow keys move five
  seconds (`jump`, ahead of the slider's own). It counts in thousandths of the length, always a whole number: a
  value off its steps is snapped and comes back as a change, which sought the element every frame while it played. Disabled
  until the length is known. The handle's name is "Where in …", its value text "0:02 of 0:06".
- The waveform is drawn only once the bar is seen, one of at most two at once (lib/waveturn.ts), from a file read
  whole: `sampleRate: 3000` keeps a long music bed small. Until it is drawn a plain line shows. Its colours are read
  from tokens.css (a canvas can't take `var(--…)`): unplayed `--faint`, the lightest grey allowed to mean something.
- `interact: false`: wavesurfer takes no clicks; the slider over it does.
- wavesurfer's own `<style>` is allowed by its hash in the page's policy (lib/csp.md, `WAVESURFER_STYLE`): a new
  wavesurfer.js version needs the hash again.
- On a dark ground (the big view) it sits in a white box: its colours are for a light ground.
- Mute is a plain button with Lucide's icon and a `title`, as the timeline's mute is, not an `IconButton`: with the
  tooltip's button, a real click on it while playing left the sound stalled (`waiting`) in the e2e browser, every
  run; the cause in Bits UI's Tooltip wasn't found.
- Preview and LookBig fetch it with the first sound (`{#await import(…)}`): both are in the start-up download, and it put Bits UI's
  Slider in the start-up download (+5.6 kB of the 260 kB ceiling).
- `.wave` has `z-index: 0`, so wavesurfer's own z-index 10 stays inside it, under the handle (as in SoundWave).
- `autoplay` starts each element once, in an effect that reads only `media` (fresh-eyes review): read in the events'
  effect, it played again on every pause and end, so the big view's sound couldn't be paused and looped.
- Keys on the handle stay the bar's: Space plays and pauses, ← → move five seconds, and none goes on to the page (the
  big view flips files on ← →, the Editor plays the script on Space; lib/playing.svelte.ts skips `[role="slider"]`).
- Preview and LookBig show something if the bar's file can't be fetched (`{:catch}`; a tab left open across a
  deploy): Preview calls `onFail`, LookBig shows the file's kind.
