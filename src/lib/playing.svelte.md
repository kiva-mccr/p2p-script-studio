# `src/lib/playing.svelte.ts`

An open script's sound, out of `Editor.svelte` (CR-6): a `Playing` holds the takes (`voice`, a `VoiceOver`), the one
`player` for every ▶, the top bar's length (`length`), whether Play is offered (`can`), the videos' lengths and
addresses, hearing new takes for their word times, the keys (Space, Esc) and "Back to row N" (`away`, `number`,
`look`, `back`).

- **Used by:** `screens/Editor.svelte`. **Tests:** `tests/e2e/play.spec.ts`, `voice.spec.ts`, `timeline.spec.ts`,
  `videokeep.spec.ts`; `tests/unit/notes.test.ts` (the Editor makes no player of its own).

## Rules and pitfalls

- TR-5: `feedback.tour === 'play'` (the tour's Watching it play card) plays from the top with `playback.muted` set
  for now (not kept: `setMuted` would keep it) and stops on leaving, the sound as it was. Not with reduced motion.

- Made while the Editor is being set up, never later: its effects belong to that screen and end with it.
- The screen's values come in as getters, not one function returning them all: each effect must follow only what it
  reads. One function made the videos' effect run again on every change of tab (found while moving it).
- The script is read inside `untrack` where the Editor did so (`readClipLengths`): the list of videos decides when
  that runs, not the script's reference.
- `sounding` is what Away asks (PF-14): playing or recording keeps the script in use. A take's own ▶ is the player
  too (AR-5: the voice store has no player of its own any more).
- While playing and not following (UX-12), `look` runs on every scroll (the Editor's window listener) and on every
  new row; a hold or placeholder step counts as its row.
- Hearing is background work (PB-16): an effect tells the voice to wait while the player is on or a take is being
  recorded. In Kiva's reading it ran beside Play the whole time, and the page froze 24 times.
- Leaving the script: the Editor stops the player and the voice, and frees the videos (`forgetVideos`).
- SB-30: it sets `silent.seconds` (lib/voice.md) from the open script's front matter (`stillOf`), so every length
  worked out while the script is open uses its silent row length.
