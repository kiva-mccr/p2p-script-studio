# sense.ts

Sensors built into the code (the core rebuild; the user, 2026-12-08): a timer around a function or an action that
records only while the sensors are on, so what is slow is measured on the finished product, on any computer, and
the readings can be analysed by path and by condition.

- `sense(name, run, data?)` runs `run`; `sensed(name, fn, data?)` gives `fn` with a sensor around it.
- A reading: its `path` (every sensor it ran inside), `ms`, `self` (without the sensors inside it), `waits` (it
  returned a promise: `ms` runs until it is done), `input` and `since` (what the person did in the second before),
  `during` (what was still waiting when it started) and `data` (the conditions, plus the sensor's own numbers).
- `sensors.rowsMade()`: row results made so far by every `perRow` (lib/rowmemo.ts), always counted; the speed guard
  reads it.
- `sensors.filesRead()`: files read from any folder so far (lib/read.ts), always counted.
- "input to frame" is recorded for every key and click: from the event to after the next frame is drawn.
- `opening(name)` (through `opens` in lib/opening.svelte.ts): something opening, from the click that opened it until
  its `done`. "scroll frame" and "drag frame": scrolling and dragging, one reading a frame. "freeze": any frame over
  50 ms (Chromium's long-animation-frame), its `sensed` the costliest sensors that ran in it.
- `sample(name, ms, data?, every = 1000)`: a value read again and again (a player's drift), at most one reading a
  second per name, its `ms` the value. "memory" every 30 s (Chromium): `mb` in use, `of` the most allowed.
- Every file read and folder listed (lib/read.ts) is "readFile" or "listFolder", through `timeReads`: read.ts stays
  free of imports.
- Turn on in Settings > Help and debugging > Speed sensors (`screens/SensorSettings.svelte`: a switch for this page only, off again after a reload, the
  count of readings, Download for the table as a .csv, Clear), or in the console:
- In the console: `sensors.on()` and `sensors.off()`, for this page only. `localStorage.sensors = 'on'` turns them on from
  the start of the next load only (the flag is removed as it is read).
  `console.table(sensors.summary())` lists each path, costliest own time first; `sensors.summary((r) => r.input ===
  'keydown')` narrows it; `copy(sensors.csv())` gives every reading as a table, one column per condition. Readings
  also show in the browser's Performance recording as "sense: …" measures.

## Rules and pitfalls
- Readings hold names and numbers, never the script's words, a file's name or a person's name: a file is its
  `kind` (its ending) and its size. `sensors.spec.ts` checks the table for the script's words.
- Off, a sensor is one test and the call: nothing is recorded and no listener is added. Keep it that way; a sensor in
  a loop over rows or words costs more than it tells (sense the loop, not each turn).
- A sensor never changes what it measures: it returns what `run` returns, throws what it throws, and conditions that
  throw are dropped.
- A function with a sensor is `function nameNow` and `export const name = sensed('name', nameNow)` after it. A
  constant isn't there before its line runs: don't call a sensed function while its own file is still loading.
- `self` of something that waits is only its work before its first wait; what it does after shows in the sensors
  inside it, which start a path of their own (a path follows calls, not waits).
- Conditions come from the screens (`sensors.conditions`, in an `$effect` so they go when the screen does). Read
  state inside `untrack`: a sensor inside a `$derived` would otherwise make it depend on the conditions.
- The most recent 100,000 readings are kept, then the older half goes.
- Sensors so far: parseScript, writeScript, diff, fold, merge, settle, layout, writeFile, makePreview, readFile,
  listFolder; saving's open script, edited, save, sync; the Editor's, Write's and the Timeline's whole-script values
  ("write: words"…); every screen, tab, panel and window opening; startup; input, scroll and drag frames; freezes;
  (AR-11b) play: take, play: seek, play: row gap, play: drift, play: stall (PB-19), play: stopped (PB-27); video: start, video: drift, video: resync (PB-24: `edited` for a cut or sped-up clip put back on its row), video: waiting (PB-24: `ahead` s of file loaded, `seek`); readTakes;
  build: read takes, wav, mp3, zip, video, fdx, fountain; each export format opening; speech: take, speech: word times (PB-16: the hearing alone), hear
  video, start listening; timeline: waveform; find, find: replace all; local copy, local copies: measure; memory; (PB-1) preview: cut; (AR-10l) preview: start, preview: decode, preview: draw (PB-23: `px`, the video pixels handed to the graphics card in it); (AR-10) wiki: page,
  wiki: calculator, panel: side, feedback: picture; (PB-17, lib/pictures.md, their own switch) picture: frozen,
  picture: black, picture: cut, picture: pace (PB-17c: `part` for one picture of a collage; PB-17d: `unread`);
  (PB-26) backwards: decode (a reversed clip's stretch, or part of one: `decoded` s from its key frame, `kept` frames).
- Openings, frames and freezes are what the person waits for, not work of their own: their `self` is 0, so
  `summary()` still ranks the work first.
- A freeze's `sensed` only finds sensors that don't wait: a slow frame with nothing sensed in it is a place to add one.
- `opening` adds to `during` until it is done; one never done stays there, so `opens` ends it when the screen goes
  (`left: true`).
