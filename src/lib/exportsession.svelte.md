# `src/lib/exportsession.svelte.ts`

The export screen while it is open (AR-3): `ExportSession` holds what outlives a change of format. The takes (read
once, when a timed format first shows: `needTakes()`), each row's `length` and the script `laid` out in time from
them, the voice-over (`voice`, lib/voicejoin.svelte.ts, with its settings `voiceHow`), and a zip or a video being made
(`edit`, `video`), so it carries on and can be stopped when its format is shown again.

- **Used by:** `screens/Export.svelte` (makes it), `ExportVoice`, `ExportEdit`, `ExportVideo`, `ExportSubtitles`.
  **Tests:** the exports' browser tests; `voice.spec.ts` counts the voice-over's workers across changes of format.

## Rules and pitfalls

- Made in a component's setup: it starts `$effect`s (its own, `kept` and `VoiceJoin`'s).
- A format's own settings and its preview live in its file (`screens/Export*.svelte`) and are only worked out while it
  shows. Only what is slow to make again, or still being made, belongs here.
- `laid` is the timeline's own `layout` with every row's length: the same timings as under the script. The video
  lays the script out again itself only when rows with no take are left out.
- The made video's object URL is freed when a newer one is made (`ExportVideo`) or the screen closes (here).
