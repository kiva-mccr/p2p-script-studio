# `src/lib/takesound.ts`

A take's sound in the one player (AR-5): `takePlayer` is handed the two `<audio>` the Editor draws with
`<MediaPlayer kind="audio" led>` (PB-2: they take turns), and `Sound.open(file, take, rate)` puts a take in it: its cropped part (`span`), at
its gain and ride through one Web Audio gain, at any speed. `play(offset)`, `pause`, `time` (seconds into the take),
`rate`, `onended`, `close`.

- **Used by:** `lib/play.svelte.ts` (the only one that plays a take), `screens/Editor.svelte` (`takePlayer`).
  **Tests:** `tests/e2e/takesound.spec.ts`, `play.spec.ts`, `voice.spec.ts`, `speed.spec.ts`, `cleanup.spec.ts`.

## Rules and pitfalls

- Why (measured, perf/ar-5 in the project files): the take used to be decoded whole into its own AudioContext before
  every ▶ (58 ms for 8 s, 186 ms for 30 s, the silence between rows in Play), and at a speed other than 1× our own
  stretch ran on the page's thread (0.8 s for an 8 s take at 0.75×). The element streams, and keeps the pitch itself.
- Two elements, one take in each at a time (PB-2, Kiva's pick, 2026-12-09): `owners` holds the `Sound` in each. A take
  opens in the element `keep` (else `live`, the take last played) isn't in, closing what was there, so the next row's
  take is made ready (`cue`: sought to its start, `#cued`) while one plays, and its first `play()` from the start needs
  no seek. Everything a `Sound` does to its element is behind `#mine`, so one that lost the element (its load ended
  by the next, or closed late by its caller's turn guard) can't pause or empty someone else's take.
- Why two (measured, the example with the processor slowed 4×): loading and seeking the next take after the row
  before ended left 160 to 354 ms of silence between rows, with the clock waiting; made ready ahead, 33 to 44 ms.
- `load` sets `src` and then listens: emptying the element for a new take fires `emptied` at once, which must end the
  load before, not this one.
- `close` empties the element (`load()` with no `src`), and that throws away its waiting events: never count on a
  `pause` or `ended` event after it.
- The crop's start is a seek (`play` waits for `seeked`, and for nothing when it is already there); its end is looked
  for every 10 ms while it plays, so it lands within about that, not on the sample as the decoded buffer did. A pause
  that comes while the seek is on its way wins (`#wanted`).
- The gain goes over 1 and follows the ride, which an element's own volume can't: the element is wired into Web Audio
  once (`wired`: `createMediaElementSource` throws the second time), in one AudioContext for the page. The ride is set
  from where the element is, at each look, so a pause or a new speed needs nothing.
- A recording from a browser that writes no length (`duration` Infinity) is taken as `take.seconds` long; its own end
  (`ended`) still ends it. A file that goes while it plays (`error`) ends the row too.
- A take that stands still while it plays (PB-19: the sound moved to another device, and Chrome's element stopped
  moving with the row waiting for it forever) is paused and played again from where it stands once its time hasn't
  moved for `STALL` (500 ms) in `#look`, as Pause and Play did by hand; `onrestart` tells the player (its drift starts
  again there) and the sensor "play: stall" records how long it stood. A paused or seeking element isn't standing. A restart whose `play()` is refused calls `onfailed` (CR-12), and the
  player lets the rest of the row pass in silence, as for a take that can't be played: it used to be swallowed with
  the look stopped, and the row and `play`'s wait hung there for good. A restart whose `play()` (or the page's audio
  waking before it) hasn't settled within `RESTART` (2 s) is given up on the same way (CR-12's leftover, not seen for
  real): paused (which ends a play() still on its way), then `onfailed`. The limit runs for the waking and for the
  play() each on its own, so a slow device switch doesn't eat the play()'s time. PB-19's own pause and play
  (`#restarting`) isn't the browser's pause below. Only a restart has the limit: a
  take's first `play()` waits as before. A row given up on this way ends late by the time it stood and waited (its
  time didn't move meanwhile). The
  browser's `devicechange` and the AudioContext's `statechange` only wake the page's audio (`resume`): restarting
  then would hitch a take that is still moving. Tested by freezing an element's `currentTime` (takesound.spec.ts), with its restart refused or never settling.
- A take whose element the browser pauses itself (PB-27: on Kiva's work PC, Bluetooth earbuds disconnecting; no
  stall fired, since a paused element isn't standing) is let go as a pause and `onstopped` tells the player, which
  pauses the script there; the Editor's notice says why (until OK or Play). Sensor "play: stopped" (its ms: how far
  into the take). Not ours: our `pause` and `close` clear `#wanted` first, PB-19's restart sets `#restarting` (cleared
  by its own `pause` event, so a browser pause while the restart waits still counts), and its own end fires `pause`
  with `ended` set. Checked when the event runs, so an element playing again by then is left alone. The browser
  starting an element the player didn't ask for (media keys, Chrome's toolbar, earbuds back) is paused again
  (`#unasked`): it would sound with no crop or clock. A play() cut short by such a pause keeps the take for Play
  (play.svelte.ts). Tested by pausing the element from the page (takesound.spec.ts); a real disconnect only on Kiva's PCs.
- `play` resolves only once the element's time has moved (PB-15, `#moving`), or it was paused, ended or let go: on
  Kiva's first computer the first take after Play said it played and then stood 0.3 to 0.8 s (the page's audio
  starting), and the clock and drift counted from before. One wait covers a start and PB-19's restarts within it. A take made ready ahead
  (`#cued`, the next row's) doesn't wait: the sound is already going there, and the wait is noticed by the 10 ms look,
  which a busy page at a cut held back up to 0.5 s on the live big example while the sound was on time (the row gap
  read 31 to 350 ms instead of 4 to 30).
- Every player is wired into Web Audio the first time any is (`levelOf`, PB-15): wiring the second one used to happen
  as the first take began, when the next take was read beside it.
- `led` on the MediaPlayer: the script's player takes the turn (lib/onesound.ts) for sounding and silent rows alike; if
  the element claimed too, it would pause the player that had just started it.
- Never heard here: tests play made-up WAVs, the timing runs made-up webm recordings. A real voice at other speeds,
  takes recorded by older Chrome, and mp3 or m4a takes in this player are in docs/known-gaps.md.
- Leaving the script, the Editor calls `takePlayer(null)`: both elements are unwired from Web Audio and let go. Kept, the
  page's AudioContext held the element, and Svelte's handlers on it held the whole script's screen in memory
  (`tests/e2e/memory.spec.ts` failed in CI, PR 491).
