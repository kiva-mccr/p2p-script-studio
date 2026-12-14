// Play the script (AU-2, mock-up 14): the rows in order, each for as long as its take, with the take's sound. A row
// with no take waits in silence for its read time, so the timing stays true (the user's choice over skipping it).
import { rows, type Script } from './script';
import { claim } from './onesound';
import { layout } from './timeline';
import { clipSeconds } from './cliplength.svelte';
import { Sound } from './takesound';
import { lastsOf, rowLength, takeFile, type Take } from './voice.svelte';
import { playback } from './speed.svelte';
import { opening, sample, sense, sensors } from './sense';

// One turn: a row (its id), or a hold or placeholder after one (SB-1: "hold:<id>", "placeholder:<id>", always
// silent); how long it lasts, whether it has a take to hear, and when it starts (seconds from the top). `set`: its
// length was set by hand (SB-30), so its take is cut at the step's end or followed by silence; any other take plays
// to its own end, whatever the rounding of its length.
export type Step = { id: string; seconds: number; take: boolean; start: number; set?: true };

// What plays, in order: the storyboard timeline's blocks (lib/timeline.ts layout), so the two always agree. A row
// with no take lasts its dialogue's read time at `speed` words a minute; a row with no take and no dialogue lasts a
// placeholder length (SB-22, `placeholderLength`), and one with nothing to show is skipped. No gap between rows.
export function plan(script: Script, takes: Record<string, Take>, speed: number): Step[] {
  const set = new Set(rows(script).filter((row) => lastsOf(row)).map((row) => row.id));
  return layout(script, rowLength(takes, speed), clipSeconds).blocks.map((b) => ({
    id: b.id, seconds: b.seconds, take: b.kind === 'row' && b.take, start: b.start, ...(b.kind === 'row' && set.has(b.id) ? { set: true as const } : {}),
  }));
}

const TICK = 100; // ms between looks at how far it has played
const STEADY = 0.5; // s a take plays before the next one is read beside it (PB-15), or less when it ends within `LEAD`
const LEAD = 1.5; // s before a take ends that the next one is read anyway

// Plays a plan. Kept as state: the Editor makes one, the top bar shows its time and Write tints its row.
export class Player {
  steps = $state.raw<Step[]>([]);
  i = $state(-1); // the step being played, -1 when stopped
  on = $state(false); // playing (not paused)
  elapsed = $state(0); // seconds into the step
  following = $state(true); // the page follows the row being played, until you scroll (UX-12, lib/followrow.ts)
  only = $state(''); // a take's own ▶ (AU-13): plays just this row, then waits paused at its end
  #dir: FileSystemDirectoryHandle | null = null;
  #takes: Record<string, Take> = {};
  #sound: Sound | null = null;
  #timer: ReturnType<typeof setInterval> | undefined;
  #due: ReturnType<typeof setTimeout> | undefined;
  // The next step's take, read and made ready in the other element while this one plays (PB-2): which step, of which
  // plan, and the sound on its way (null when it couldn't be).
  #ahead: { i: number; steps: Step[]; sound: Promise<Sound | null> } | null = null; // a silent step's end, when it falls before the next tick (PB-1)
  #last = 0; // when the silent clock was last read (ms)
  #loading = false; // a take's sound is on its way: the clock waits for it (#265: the bar stepped back)
  #turn = 0; // goes up with every step and stop, so a take that loads late is dropped
  #gap: ((data?: Record<string, number | boolean>) => void) | null = null; // sensor: a row ended, until the next is heard
  #anchor: { wall: number; at: number } | null = null; // sensor: where the take was when it last started playing, and when
  #steady = -1; // PB-15: the step whose take plays, its next one read once it has played `STEADY`

  // The browser paused the take itself (PB-27: headphones or speakers disconnected): the script has paused with it, and
  // the screen says why (the Editor's notice).
  onstopped: () => void = () => {};

  // What to play, made fresh at each start (the Editor's script, takes and speaking speed): null when nothing can.
  source: () => { dir: FileSystemDirectoryHandle; steps: Step[]; takes: Record<string, Take> } | null = () => null;

  get started() { return this.i >= 0; }
  get row() { return this.steps[this.i]?.id ?? ''; }
  get total() { const last = this.steps.at(-1); return last ? last.start + last.seconds : 0; }
  // Seconds from the top, and how far through the row (0 to 1).
  get time() { const step = this.steps[this.i]; return step ? step.start + Math.min(this.elapsed, step.seconds) : 0; }
  // Seconds into the step now, read from the sound itself rather than the 100 ms clock (AU-14: the word lit keeps up).
  get now() { return this.on && this.#sound ? this.#sound.time : this.elapsed; }
  // As `now`, but a silent step's clock is read to the moment too (PB-1: the preview cuts on the frame it is due, not
  // on the 100 ms tick after it). Read every frame by the timeline; never past the step's end.
  get smooth() {
    const step = this.steps[this.i];
    if (!step) return 0;
    if (!this.on || this.#sound || this.#loading) return Math.min(this.now, step.seconds);
    return Math.min(this.elapsed + ((performance.now() - this.#last) / 1000) * playback.rate, step.seconds);
  }
  get at() { const step = this.steps[this.i]; return step ? Math.min(1, this.elapsed / step.seconds) : 0; }

  // Play from step `from` (or `time` seconds from the top). `on: false` puts the playhead there paused (AU-13: a line
  // or the timeline picked while stopped); `only` plays just that row's step, then waits (a take's own ▶).
  async start(dir: FileSystemDirectoryHandle, steps: Step[], from = 0, takes: Record<string, Take> = {},
    how: { on?: boolean; only?: boolean; time?: number } = {}) {
    this.stop();
    if (how.time !== undefined) from = Math.max(0, steps.findLastIndex((s) => s.start <= how.time!));
    if (!steps[from]) return;
    this.#dir = dir;
    this.#takes = takes;
    this.steps = steps;
    this.on = how.on ?? true;
    this.only = how.only ? steps[from].id : '';
    this.following = true;
    if (this.on) claim(this);
    this.#timer = setInterval(() => this.#tick(), TICK);
    await this.#go(from, how.time === undefined ? 0 : Math.max(0, how.time - steps[from].start));
  }

  // Pause, or carry on from where it paused. At the end of a row played on its own, carrying on goes to the next.
  get #ended() {
    const step = this.steps[this.i];
    return !this.on && !!this.only && !!step && this.elapsed >= step.seconds;
  }

  toggle() {
    if (!this.started) return;
    if (this.#ended) {
      this.only = '';
      this.on = true;
      claim(this);
      return void this.#go(this.i + 1);
    }
    this.on = !this.on;
    this.#last = performance.now();
    this.#anchor = null;
    if (this.on) {
      claim(this);
      // Part way in, if it was paused before it began. A play() cut short by a pause (yours, or the browser's: PB-27)
      // keeps the take for the next Play; only one refused while it should play lets the row pass in silence.
      this.#sound?.play(this.elapsed).then(() => this.#heard(), () => this.on && this.#silent());
    } else this.#sound?.pause();
  }

  // The ways in (AU-13, one player): each plays through `source`, so every ▶ in the app means the same.
  #from(how: { id?: string; time?: number; on?: boolean; only?: boolean }) {
    const got = this.source();
    if (!got) return;
    const at = how.id ? got.steps.findIndex((s) => s.id === how.id) : 0;
    if (at < 0) return; // a row with nothing to play (no take, no dialogue) isn't in the plan
    return this.start(got.dir, got.steps, at, got.takes, how);
  }
  // ▶ Play and Space: from the top when stopped, else pause or carry on from the playhead. Carrying on makes the plan
  // again (SB-25): with one cursor the player waits paused most of the time, and rows edited meanwhile must play as
  // they are now. A row played on its own carries on as before.
  playPause() {
    if (!this.started) return this.#from({});
    if (this.on || this.only) return this.toggle();
    const following = this.following; // scrolled away while paused: carrying on leaves the page where you are (UX-12)
    const going = this.#from({ time: this.time });
    this.following = following;
    return going;
  }
  // A row's number: from that row on. On the row it's at (playing or paused), pause or carry on instead.
  playFrom(id: string) {
    return this.row === id ? this.toggle() : this.#from({ id });
  }
  // A take's own ▶: just that row, then wait at its end. On the row it's at, pause or carry on.
  // Pressed again once it has ended, it plays the take again.
  playOnly(id: string) {
    return this.row === id && !this.#ended ? this.toggle() : this.#from({ id, only: true });
  }
  // A line clicked: the playhead goes to its start. Playing plays on from there; paused or stopped, it waits there.
  pick(id: string) {
    if (!this.started) return this.#from({ id, on: false });
    const step = this.steps.find((s) => s.id === id);
    if (step) return this.seek(step.start);
    return this.#from({ id, on: this.on }); // a block added since the plan was made
  }
  // The timeline's playhead dropped (or its ruler clicked) at `time`: as `pick`, part way into a row.
  cue(time: number) {
    return this.started ? this.seek(time) : this.#from({ time, on: false });
  }

  // The speed changed (AU-15): the take playing carries on from the same moment at the new speed. Silent rows read
  // the speed at every tick.
  retime() {
    if (this.#sound) this.#sound.rate = playback.rate;
    this.#anchor = null;
  }

  // Pause (another sound started, lib/onesound.ts).
  pause() {
    if (this.on) this.toggle();
  }

  // Jump to `time` seconds from the top (#207: the timeline's playhead, AU-13: a line clicked) part way into its
  // step. Playing goes on playing from there; paused stays paused (AU-13, as in video editors). The page follows the
  // row again, and a row played on its own becomes the whole script.
  async seek(time: number) {
    if (!this.started) return;
    const i = Math.max(0, this.steps.findLastIndex((s) => s.start <= time));
    this.only = '';
    this.following = true;
    await sense('play: seek', () => this.#go(i, Math.max(0, time - this.steps[i].start)));
  }

  stop() {
    this.#gap?.({ left: true });
    this.#gap = null;
    this.#turn++;
    clearInterval(this.#timer);
    clearTimeout(this.#due);
    this.#unready();
    this.#drop();
    this.i = -1;
    this.on = false;
    this.only = '';
    this.elapsed = 0;
  }

  // The end of a row played on its own: wait there, paused.
  #end(i: number) {
    this.#drop();
    this.on = false;
    this.elapsed = this.steps[i].seconds;
  }

  #next(i: number) {
    this.#gap = opening('play: row gap', performance.now());
    if (this.only && this.steps[i]?.id === this.only) return this.#end(i);
    return this.#go(i + 1);
  }

  async #go(i: number, offset = 0) {
    const step = this.steps[i];
    if (!step || !this.#dir) return this.stop();
    const turn = ++this.#turn;
    this.#drop();
    this.i = i;
    this.elapsed = Math.min(offset, step.seconds);
    this.#last = performance.now();
    this.#loading = step.take;
    if (!step.take) return (this.#heard(), this.#readyNext(i));
    // Sensor: from asking for the take until it is heard (or ready, paused).
    await sense('play: take', () => this.#take(i, step, turn, offset), () => ({ partWay: offset > 0, playing: this.on }));
  }

  async #take(i: number, step: Step, turn: number, offset: number) {
    let held: Sound | null = null; // the take, once opened: a play() cut short by a pause keeps it (PB-27)
    try {
      const ready = this.#readied(i, offset);
      const sound = ready ? await ready : await Sound.open(await takeFile(this.#dir!, step.id), this.#takes[step.id] ?? { by: '', at: 0, seconds: step.seconds, text: '' }, playback.rate);
      if (!sound) throw new Error('take not ready');
      if (turn !== this.#turn) return sound.close();
      held = sound;
      sound.rate = playback.rate;
      // SB-30: a row set longer than its take holds in silence after it, for the rest of its length.
      sound.onended = () => turn === this.#turn && (step.set && step.seconds - Math.max(this.elapsed, sound.time) > 0.05 ? this.#rest(sound) : this.#next(i));
      sound.onrestart = () => turn === this.#turn && this.#heard(); // PB-19: drift counts from its new start
      sound.onfailed = () => turn === this.#turn && this.#silent(); // CR-12: the rest of the row in silence
      sound.onstopped = () => turn === this.#turn && this.#stopped(sound);
      this.#sound = sound;
      this.#loading = false;
      if (this.on) await sound.play(offset);
      if (turn !== this.#turn) return;
      if (this.on) this.#heard();
      // PB-15: playing, the next take is read once this one plays steadily (#tick), not beside its start.
      if (this.on) this.#steady = i;
      else this.#readyNext(i);
    } catch {
      // A take that isn't there (still syncing) or can't be played: its length passes in silence. One whose play()
      // was cut short by a pause (PB-27: the browser's) is kept for Play.
      if (turn === this.#turn && (this.on || !held || this.#sound !== held)) this.#silent();
    }
  }

  // PB-2: the take after step `i` is read and made ready (sought to its start) in the other element, so the next row
  // is heard as this one ends rather than once its file is read and loaded. Only the very next step, and only a take.
  #readyNext(i: number) {
    const next = this.steps[i + 1];
    if (!next?.take || this.#ahead?.i === i + 1) return;
    this.#unready();
    const dir = this.#dir!, take = this.#takes[next.id] ?? { by: '', at: 0, seconds: next.seconds, text: '' };
    const sound = takeFile(dir, next.id).then((file) => Sound.open(file, take, playback.rate, { cue: true, keep: this.#sound })).catch(() => null);
    this.#ahead = { i: i + 1, steps: this.steps, sound };
  }
  // The take made ready for step `i` of this plan, from its start; any other is let go.
  #readied(i: number, offset: number) {
    const ahead = this.#ahead;
    if (ahead && ahead.i === i && ahead.steps === this.steps && offset === 0) return (this.#ahead = null), ahead.sound;
    this.#unready();
    return null;
  }
  #unready() {
    void this.#ahead?.sound.then((s) => s?.close());
    this.#ahead = null;
  }

  // Sensors: the row before has ended and this one is heard (or its silence has begun); a take's drift is read from here.
  #heard() {
    this.#gap?.();
    this.#gap = null;
    this.#anchor = this.#sound && sensors.isOn ? { wall: performance.now(), at: this.#sound.time } : null;
  }

  // PB-27: paused where the sound stopped, as Pause would; Play carries on from there.
  #stopped(sound: Sound) {
    if (!this.on) return;
    this.elapsed = sound.time;
    this.on = false;
    this.#anchor = null;
    this.onstopped();
  }

  // The take has ended before its row (SB-30): the row carries on in silence from where the take ended.
  #rest(sound: Sound) {
    this.elapsed = Math.max(this.elapsed, sound.time);
    this.#drop();
    this.#last = performance.now();
  }

  #silent() {
    this.#loading = false;
    this.#drop();
    this.#last = performance.now();
    this.#heard();
    this.#readyNext(this.i);
  }

  #drop() {
    this.#sound?.close();
    this.#sound = null;
    this.#anchor = null;
    this.#steady = -1;
  }

  // A take ends when its sound does; a silent row when its time is up.
  #tick() {
    const step = this.steps[this.i];
    if (!step || !this.on) return;
    if (this.#sound) {
      this.elapsed = this.#sound.time;
      // SB-30: a row set shorter than its take ends at its length, the rest of the take unheard.
      if (step.set && step.seconds < this.#sound.duration - 0.05 && this.elapsed >= step.seconds) return void this.#next(this.i);
      if (this.#anchor) this.#drift(this.#anchor);
      if (this.#steady === this.i && (this.elapsed >= STEADY || this.#sound.duration - this.elapsed < LEAD)) {
        this.#steady = -1;
        this.#readyNext(this.i);
      }
      return;
    }
    const now = performance.now();
    if (this.#loading) return void (this.#last = now);
    this.elapsed += ((now - this.#last) / 1000) * playback.rate; // a silent row passes at the speed too (AU-15)
    this.#last = now;
    if (this.elapsed >= step.seconds) return void this.#next(this.i);
    // Its end falls before the next tick: looked at again then, so the next row starts on time, not up to 100 ms late.
    const left = ((step.seconds - this.elapsed) / playback.rate) * 1000;
    clearTimeout(this.#due);
    if (left < TICK) this.#due = setTimeout(() => this.#tick(), left);
  }

  // Sensor "play: drift": how far the take is from where the clock says it should be since it started playing (ms,
  // + ahead, - behind), once a second.
  #drift(anchor: { wall: number; at: number }) {
    const sound = this.#sound!;
    if (sound.time >= sound.duration - 0.05) return; // held at its end: not drift
    const due = anchor.at + ((performance.now() - anchor.wall) / 1000) * playback.rate;
    const drift = Math.round((sound.time - due) * 1000);
    sample('play: drift', Math.abs(drift), { drift, rate: playback.rate });
  }
}
