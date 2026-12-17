# `src/lib/voice.svelte.ts`

Voice-over per line (AU-1, board 13): `record` (the microphone through MediaRecorder), `VoiceOver` (the takes by row
id as state, with start, stop, current, remove and load), `readTakes` (a folder's takes, also for the script list's lengths), `takesSpeed` (all takes' words a minute, offered in Settings), `wpm`, `outdated` and `takeFile` (a take's sound, also for Play the script, `lib/play.svelte.ts`).

- **Used by:** `screens/Editor.svelte` (makes one), `screens/Write.svelte`, `screens/WriteRow.svelte`, `lib/play.svelte.ts`. **Tests:** `tests/unit/voice.test.ts`, `tests/unit/checkreads.test.ts`,
  `tests/e2e/voice.spec.ts`.

## Rules and pitfalls

- `rowLength` keeps each row's answer with the row (CR-3, `lib/rowmemo.ts`): matching a take's heard words to the
  line was the slowest thing a key press did. It is made again when the dialogue, the take, its heard words, its
  played part or the speed changes; a take's `words` are replaced, never changed in place.
- Undo (UX-1, UX-2): `hold` reads a take's sound into memory (a `Held`) before it is deleted or recorded over;
  `putBack` writes those bytes and the JSON back. `stop` and `useFile` resolve with the new take as written (`made`,
  a `Held`), never read back from the folder: the row shows the take the moment it is written, and Undo must be ready
  by then (KP-43); and with the take it replaced (`was`), held in the take's own turn in `#saves`, just before it is
  written. Holding it in Write before calling `stop` kept the mic recording through a slow read (KP-45), and a take
  made while the row's earlier take was still queued held the one before that, so Undo skipped it (KP-46).
  `hold` uses the sound of a take written this visit (`#sounds`, same `at`) instead of reading the file just written,
  and tries a read again for a few seconds (`patiently`): a busy file once gave no old take, and Undo deleted the new one.
- `readTakes` reads the take files eight at a time (PF-10, `lib/atonce.ts`).
- `fitTurns` (AS-20) gives a row's tiles and Edit window each clip's turn as the timeline lays it out (`rowLength`,
  then `turnsIn`), and what decides it, for a clip fitted to its row (lib/clipedit.md).
- `rowLength` is the one rule for how long a row lasts (its take, else its read time): the timeline, Play and the
  Resolve / Premiere export all use it. Change it there, not in a copy.
- A take is voice/row-<id>.webm plus voice/row-<id>.json (by, at, seconds, text). The length is timed while
  recording and kept in the JSON: Chrome's recorded webm has no duration in it.
- `text` is the dialogue as it was read; the take is "Outdated" once the line no longer matches it.
- AU-8: the × in Outdated calls `current`, which rewrites the JSON with the line as it reads now as `text`. That is
  the only time `text` changes after recording, so wpm moves to the new words only then.
- `wpm` counts the take's `text`, never the row's current dialogue: it used to, so typing in a recorded row changed
  the figure against the old recording.
- These files are rewritten when a take is recorded again (unlike `.studio/`, which is written once).
- `record` uses the mic picked in Settings (`lib/mic.ts`); `start` returns true when that mic was unplugged and the
  default recorded instead, and Write says so.
- Tests replace the microphone with `window.studioRecord`, which returns a short real WAV so playback works.
- AU-4: `start` sets `cue` for a second (the ring in Write); `cancel` throws a take away. `stop` decodes the take and
  `measure`s it (`lib/cleanup.svelte.ts`): `from`, `to` and `gain` go in the JSON beside `seconds` (still the whole
  recording, as timed). Nothing heard, or a take from before: none, and it plays whole.
- Everything that times or plays a take goes through `span`/`takeLength`/`Sound`, never `take.seconds` alone: Write's
  ▶, wpm, the top bar, the script list, Play the script and the joined WAV (`voiceexport.cleaned`).
- `readTakes` keeps each take note it read per script folder, with the file's date and size, and opens it again only
  when they change (PF-1). The 5 s check and the script list both call it.
- Playing a take is not here (AR-5): `Sound` is lib/takesound.ts, in the one `<audio>`, and only the script's player
  (lib/play.svelte.ts) plays one. The store's own player (`play`, `playing`, `at`, `stopPlaying`) is gone: it was
  reached only when the script couldn't play, which never happens with a take on show.
- SB-8: `words` in a take's JSON are what the speech model heard (`lib/hear.ts`), each word with its start in the
  whole recording (before the crop), and since AU-14 its end (`[word, start, end]`; older ones have no end, and older
  apps keep the third number). Hearing waits while the script plays or a take is recorded (PB-16, `wait`, set by `Playing`): the take being heard finishes, the next starts once that stops. `hearAll` hears the takes the Editor hands it (every take not heard yet, Write only, AU-14),
  one at a time; it writes them only if the take wasn't recorded again meanwhile (same `at`). `[]` means heard with
  no words, and is not heard again. One failure stops it until the script is opened again (`failed`).
  `readTake` keeps only the fields it knows: a new field in the JSON must be read there too (`words` once wasn't, so a
  reload heard every take again).
  `rowLength` hands the heard words (aligned, `heardWords`) to the timeline, Play and the exports.
- #228 (AU-10): `useFile` makes a take from a picked sound file: decoded (a file that won't decode throws `NotSound`),
  measured as a recording is, and its name kept as `file` in the JSON (Take shows "from …"). Its bytes are written
  as they are to row-<id>.webm, whatever the file was (mp3, m4a, wav): every reader decodes by content
  (`decodeAudioData`), never by the name, so keep it that way. `seconds` is the decoded length, not timed.
- Never tried with a real microphone here: the test browser has none.
- AU-11: `measure` also gives `ride` (the loudness inside the take), kept in the JSON; `readTake` keeps it only when
  every step is a positive number.
- AR-5c: `stop`, `useFile` and `levelAll` decode a take once (`study`) for its measure and its waveform (`wave`,
  lib/cleanup.md `waveOf`), both kept in the JSON. `levelAll` also gives a take with a ride but no `wave` its
  waveform, and leaves the rest of its note as it was (measuring again could move an agreed crop). `Sound` ramps its gain node through the ride from where it starts (`#follow`); the
  context's clock stops while paused, so the ramps stay in step. `levelAll` measures again, one at a time, the takes
  with no ride (from before), once a visit, and writes their JSON only if the take wasn't recorded again meanwhile.
- AU-11: `record` hangs an AnalyserNode on the mic for the live level (`level`, the loudest sample of the last
  ~40 ms in dBFS); its AudioContext closes with the recording. Tests' fake recordings may give their own `level`.
- `outdated` compares the line without its citations (AP-8): citing a sentence doesn't make its take outdated.
- FX-3: `#keep` writes each take file through `patiently`; still refused, the take is kept in memory (`#kept`) and
  tried every 10 s (`#again`) until it goes in, then `onLate` (the Editor's message). It throws `TakeKept` (the file
  and the browser's error) so Write says so. A newer take or a delete for the row drops the kept one. Kiva saw
  NoModificationAllowedError on Chrome/Linux: Chrome's name for the system's "access denied" (a file open elsewhere on
  a share, or no write permission); only faked in tests (`voice.spec.ts`).
- `saving` (FX-3) holds a stopped take's row and length (from the cue) while it is measured and written, so the
  timeline doesn't flick back to the old take meanwhile. `CUE` is exported for the timeline.
- `read` turns true after the first `load` (even a failed one): rows show "Reading the take…" until then (AP-75).
- `stop` ends only its own recording and its own `saving`: the button turns back once the sound is in hand, and a
  row recorded while the take before is still measured and written kept recording only since this was guarded (its
  end once cleared the newer recording; play.spec's SB-22 test timed out on CI, `voice.spec.ts` "still saving").
  The stopped takes are measured and written one after another (`#saves`), so a row recorded again before its last
  take was written ends with the newer take, files and JSON alike. `saving` still holds one row: the newest stopped.
  It is told by a count, never `this.saving === obj`: a `$state` field reads back as a proxy, so that was never true
  and `saving` stayed set (spoken.spec's caption never lit).
- KP-27: a recorder hears one `onstop`, so a recording is stopped once. A second `stop` on the same recording (a
  double click) returns the first one's promise, and Esc (`cancel`) after Stop does nothing: Stop came first. Before,
  the second stop took the `onstop`, the first never settled, and after Esc `saving` stayed set and the take was lost.
  Write calls `willStop` the moment Stop is clicked, so an Esc before `stop` runs keeps the take too. Write also makes one Undo per recording (told by `started`).
- KP-27: `remove` and `putBack` first `#settle` the row: a stopped take not yet written for it is dropped (`#gone`, a
  count per row taken when Stop is pressed), one being written is waited for, a kept one forgotten. Before, a take
  deleted or undone while the new one was saving came back when that save landed. It waits for the retry of kept
  takes too, and forgets the row's kept take again after (a save that failed meanwhile). `stop` resolves false when
  its take was dropped, and Write then makes no Undo. It waits for every row's saves, not just its own: simple, and
  a save is a second or so. `useFile` waits its turn behind the stopped takes, so the file picked last is the take; it is dropped (resolves
  false) like a recording when the row's take is deleted or put back meanwhile (KP-46: it once wrote after the
  delete).
- KP-38: `leaveOutUntaken` is Export › Video's "Left out": only a row with dialogue and no take goes to 0 s.
- SB-30: `rowLength` is `autoLength` (the take, read time or silent length) with the row's `lasts` over it
  (`lastsOf`, kept with the row); everything that times a row on the timeline goes through `rowLength`, so a length set by hand
  reaches the timeline, Play and the exports at once. The silent length comes from `silent.seconds`, the open
  script's `silent rows`, set by lib/playing.svelte.ts from its front matter.
