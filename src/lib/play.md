# `src/lib/play.svelte.ts`

Play the script (AU-2, board 14): `plan` (the rows in order, each with how long it lasts and when it starts) and
`Player` (plays a plan: the step, playing or paused, the time; start, toggle, seek, stop).

One player for every ▶ (AU-13): `source` (set by the Editor) makes the plan at each start, and `playPause` (top bar,
Space, the preview), `playFrom` (a row's number), `playOnly` (a take's ▶), `pick` (a line clicked) and `cue` (the
timeline's ruler) all go through it. `only` is the row a take's ▶ plays on its own.

- **Used by:** `screens/Editor.svelte` (makes one), `screens/Write.svelte`, `screens/WriteRow.svelte`, `screens/Review.svelte` (AU-9). **Tests:** `tests/unit/play.test.ts`,
  `tests/e2e/play.spec.ts`.

## Rules and pitfalls

- A take that stood still and couldn't be started again (`onfailed`, CR-12) lets the rest of its row pass in
  silence (`#silent`), as a take that can't be played at all: the row keeps its length and playback goes on.

- `following` (UX-12) is true from `start` until you scroll yourself (`lib/followrow.ts`); Write and Review only bring
  the playing row into view while it is true.
- `plan` is the storyboard timeline's `layout` (SB-1): holds and placeholders are silent steps after their row
  (ids `hold:<row>`, `placeholder:<row>`), so the timeline and Play always agree.
- A row with no take waits in silence for its read time (its words at the teleprompter's speed), so the timing
  stays true: the user's choice over skipping it. A row with no dialogue either lasts a placeholder length in silence
  (SB-22: On screen words' reading time, a picture 3 s, a video its length; `placeholderLength` in lib/timeline.ts);
  only a row with nothing to show is skipped. No gap between rows. An outdated take still plays.
- Play is there with no takes at all (SB-22): the Editor's `canPlay` asks for a plan with any step, not a take.
- A take plays as `Sound` (lib/takesound.ts, AR-5: in the one `<audio>`; cropped, at its gain, AU-4) and lasts `takeLength`; `start` is handed the takes for that.
- A take ends when its sound ends (`onended`), not when its noted length is up: the length in the JSON is timed
  by the clock while recording and can be a little off. The time shown is capped at the noted length meanwhile.
- A take that can't be read or played (still syncing) passes in silence for its noted length.
- Loading a take is awaited, and the person may stop or jump meanwhile: `#turn` goes up with every step and stop,
  and a take that arrives for an old turn is dropped.
- `seek` (SB-12, the timeline's playhead dropped; AU-13, a line clicked) goes part way into a step: a silent one starts
  its clock there, a take starts its sound there (`Sound.play(offset)`, only the first time it plays). It keeps
  playing or paused as it was (AU-13, as in video editors; it used to always play), clears `only`, and sets
  `following` again. `start` with `on: false` puts the playhead somewhere paused, from stopped.
- `playFrom` and `playOnly` on the row the player is at pause and carry on, never restart (AU-13: pause keeps the
  place). A row played `only` waits paused at its end (`#end`); carrying on goes to the next row; its take's ▶ pressed
  then plays it again.
- While a take's sound loads, the clock waits (`#loading`): it used to count on in silence and step back when the
  sound arrived (the bar jumped back, seen with a take's ▶ pressed twice, #265).
- Sensors (AR-11b, lib/sense.md): "play: take" (asking for a take until it is heard), "play: seek", "play: row gap"
  (a row ending until the next is heard, or its silence begins) and "play: drift" (once a second while a take plays:
  where the sound is against the clock since it last started, `drift` in ms, + ahead). The drift's starting point is
  set again on every play, pause, speed change and take; a take held at its end is not drift.
- A take started again after standing still (PB-19, `Sound.onrestart`) sets the drift's starting point again.
- A take the browser paused itself (PB-27, `Sound.onstopped`) pauses the player where the sound stopped, as Pause
  would, and calls `onstopped` (the Editor shows its notice). Play carries on from there.
- Starting or carrying on calls `claim` (lib/onesound.ts), so a file preview playing is paused, and `pause` lets it
  pause the script. `toggle` hands `play` the elapsed time, so a take paused before it began still starts part way.
- Playback speed (AU-15, `lib/speed.svelte.ts`): a take opens at `playback.rate`, a silent step's clock counts real time
  × the rate, and `retime` (the Editor calls it when the speed changes) hands the new speed to the take playing. Step
  lengths, starts and the time shown stay the script's own.
- The plan is made when Play is pressed: rows changed while it plays are picked up on the next Play. Carrying on from
  paused (`playPause`, not a row played `only`) makes it again from `source` at the same time (SB-25: with one cursor
  the player waits paused most of the time, and a take recorded or a row edited meanwhile must play as it is now);
  it keeps `following` as it was, so a page scrolled away while paused stays put (UX-12). `pick` of a block not in
  the plan (added since) starts from a fresh plan, playing or paused as it was.
- Nothing stops it from the screen (SB-25: no ■; Esc pauses). It stops when the script is left, at its end (the
  playhead goes back to 0:00), and when a recording, a take alone or the teleprompter starts.
- Never heard with real takes here: tests play the fake WAV takes (see `voice.md`).
- PB-2: once a step's take plays (or a silent step starts), the next step's take is read and opened in the other
  element, sought to its start (`#readyNext`, `#ahead`, with the plan it was made for). `#take` uses it only for that
  step of the same plan, from its start (`#readied`); a seek part way, a new plan or a stop lets it go (`#unready`).
  The speed is set again when it is used (it may have changed meanwhile).
- PB-15: playing, the next take is read once the one playing has played `STEADY` (0.5 s), or is within `LEAD` (1.5 s)
  of its end (`#steady`, looked at in `#tick`), not beside its start, where Kiva's first computer stood. Paused, it is
  read at once.
- `smooth` (PB-1): `now`, with a silent step's clock read to the moment rather than at the last tick; the timeline
  reads it every frame while playing. A silent step whose end falls before the next tick is looked at again then
  (`#due`), so the next row starts on time, not up to 100 ms late.
- SB-30: a row's length set by hand (`lasts`) can differ from its take. Shorter: `#tick` ends the step at its length
  and the rest of the take goes unheard. Longer: when the take ends, `#rest` drops the sound and the step carries on
  as a silent row until its length. A take as long as its step still ends when its sound does, as before.
