// A take's sound (AR-5), played by the one player: the two `<audio>` the Editor draws with `MediaPlayer` and hands
// here (`takePlayer`); they take turns, so the next row's take is ready in one while a take plays in the other (PB-2). Its cropped part, at its gain and ride (as set in Settings), at any speed with the voice's pitch
// kept by the browser. See takesound.md.
import { rideAt, span } from './cleanup.svelte';
import { mediaRate } from './media';
import type { Take } from './voice.svelte';
import { sample } from './sense';

const WATCH = 10; // ms between looks at the crop's end and the ride while it plays
const STALL = 500; // ms a playing take's time may stand still before it is started again (PB-19)
const RESTART = 2000; // ms a restart's waking of the page's audio, then its play(), may each take before it is given up on (CR-12)

let players: HTMLMediaElement[] = [];
let context: AudioContext | null = null; // one for the page: a gain over 1 and the ride need Web Audio
type Wired = { source: MediaElementAudioSourceNode; level: GainNode };
const wired = new Map<HTMLMediaElement, Wired>();
const owners = new Map<HTMLMediaElement, Sound>(); // the take each element holds now
let live: Sound | null = null; // the take last played: a take made ready goes in the other element

/** An element takes play in (the Editor's two `<MediaPlayer kind="audio" led>`), or null when its screen is left. */
export function takePlayer(media: HTMLMediaElement | null) {
  if (media) return void (players.includes(media) || (players = [...players, media]));
  // Left: unwired, or Web Audio keeps the elements, and through them the whole script's screen, in memory (PF-7).
  for (const w of wired.values()) (w.source.disconnect(), w.level.disconnect());
  wired.clear();
  owners.clear();
  live = null;
  players = [];
}

// The element's gain. An element can be wired into Web Audio only once, so it is kept while the element is a player.
// Every player is wired the first time any is (PB-15): wiring the second while the first take played was one of the
// first take's own costs, and the stall Kiva measured came just then.
function levelOf(media: HTMLMediaElement): GainNode {
  context ??= listened(new AudioContext());
  for (const m of players.includes(media) ? players : [...players, media]) {
    if (wired.has(m)) continue;
    const source = context.createMediaElementSource(m), level = context.createGain();
    source.connect(level).connect(context.destination);
    wired.set(m, { source, level });
  }
  return wired.get(media)!.level;
}

// PB-19: the sound going to another device (headphones in or out) can leave the page's audio waiting and a playing
// take standing still. On the browser's word of it, the page's audio is woken; a take that still stands is started
// again by its own look (`STALL`), as Pause and Play did by hand.
function listened(made: AudioContext): AudioContext {
  const wake = () => void (live && made.state !== 'running' && made.resume().catch(() => {}));
  made.addEventListener('statechange', wake);
  navigator.mediaDevices?.addEventListener('devicechange', () => void made.resume().catch(() => {}));
  return made;
}

// The element with `url` in it, ready to seek. Fails when it can't be read as sound, or another take took the player.
function load(media: HTMLMediaElement, url: string): Promise<void> {
  media.src = url; // before listening: putting it in empties the element, which ends the load before this one
  return new Promise((resolve, reject) => {
    const done = (e: Event) => {
      for (const type of ['loadedmetadata', 'error', 'emptied']) media.removeEventListener(type, done);
      if (e.type === 'loadedmetadata') resolve();
      else reject(new Error(`take not loaded (${e.type})`));
    };
    for (const type of ['loadedmetadata', 'error', 'emptied']) media.addEventListener(type, done);
  });
}

// `going`, or a failure once `ms` have passed without it settling.
function within<T>(going: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, fail) => (timer = setTimeout(() => fail(new Error(`not settled in ${ms} ms`)), ms)));
  return Promise.race([going, late]).finally(() => clearTimeout(timer));
}

export class Sound {
  onended: (() => void) | null = null;
  onrestart: (() => void) | null = null; // started again after standing still (PB-19)
  onfailed: (() => void) | null = null; // couldn't be started again (CR-12): the rest of the row passes in silence
  onstopped: (() => void) | null = null; // the browser paused it itself (PB-27: headphones disconnected): the script pauses
  duration = 0; // seconds of the take it plays (at 1×)
  #media: HTMLMediaElement;
  #url: string;
  #from: number;
  #gain: number;
  #ride: number[] | null;
  #level: GainNode;
  #started = false;
  #cued = false; // sought to its start ahead of time (PB-2): the first play from the start needs no seek
  #wanted = false; // play was asked for and not paused since: a seek that lands after a pause doesn't start it
  #watch: ReturnType<typeof setInterval> | undefined;
  #stood = { at: -1, since: 0 }; // where the playing element last moved to, and when (performance.now)
  #moving: { started: Promise<void>; done: () => void } | null = null; // PB-15: `play` waits on it until the element's time moves
  #restarting = false; // PB-19's own pause is on its way: its `pause` event isn't the browser's

  private constructor(media: HTMLMediaElement, file: File, take: Take) {
    const { from, gain, ride } = span(take);
    this.#media = media;
    this.#url = URL.createObjectURL(file);
    this.#from = from;
    this.#gain = gain;
    this.#ride = ride;
    this.#level = levelOf(media);
  }

  // Throws when there is no player, or the file can't be read as sound (still syncing). It goes in the element `keep`
  // (else the take last played) isn't in, so a take made ready (`cue`, PB-2) never stops the one playing.
  static async open(file: File, take: Take, rate = 1, how: { cue?: boolean; keep?: Sound | null } = {}): Promise<Sound> {
    const avoid = how.keep ?? live, cue = !!how.cue;
    const media = players.find((m) => !avoid || owners.get(m) !== avoid) ?? players[0];
    if (!media) throw new Error('no player for takes');
    owners.get(media)?.close();
    const sound = new Sound(media, file, take);
    owners.set(media, sound);
    try {
      await load(media, sound.#url);
    } catch (e) {
      sound.close();
      throw e;
    }
    // A recording made by an older browser has no length in it: the one timed while it was recorded stands in.
    const whole = Number.isFinite(media.duration) ? media.duration : take.seconds;
    sound.duration = Math.max(0, Math.min(whole, span(take).to ?? whole) - sound.#from);
    sound.rate = rate;
    sound.#level.gain.value = sound.#gain * rideAt(sound.#ride, sound.#from);
    media.addEventListener('ended', sound.#end);
    media.addEventListener('error', sound.#end); // the file went while it played (deleted, recorded again)
    media.addEventListener('pause', sound.#paused);
    media.addEventListener('play', sound.#unasked);
    if (cue && sound.#mine) {
      const sought = new Promise((done) => media.addEventListener('seeked', done, { once: true }));
      media.currentTime = sound.#from;
      if (media.seeking) await sought;
      sound.#cued = sound.#mine;
    }
    return sound;
  }

  get #mine() { return owners.get(this.#media) === this; }

  // Seconds into the take.
  get time() { return this.#started && this.#mine ? Math.min(this.duration, Math.max(0, this.#media.currentTime - this.#from)) : 0; }

  // From `offset` seconds into the take the first time (a playhead dropped part way through a row, #207). Resolves once
  // the sound has really started, its time moving (PB-15), or it was paused or let go meanwhile.
  async play(offset = 0) {
    if (!this.#mine) return;
    this.#wanted = true;
    const media = this.#media;
    live = this;
    if (!this.#started) {
      this.#started = true;
      // Made ready ahead (PB-2), the row before has the page's audio going: no wait for it to move (PB-15's wait is
      // noticed by a 10 ms look, which a busy page at a cut held up to half a second, though the sound was on time).
      if (this.#cued && offset <= 0) return this.#go(media, false);
      const sought = new Promise((done) => media.addEventListener('seeked', done, { once: true }));
      media.currentTime = this.#from + Math.min(Math.max(0, offset), this.duration);
      if (media.seeking) await sought;
    }
    return this.#go(media);
  }
  async #go(media: HTMLMediaElement, wait = true, limit = 0) {
    // A restart's limit runs for each wait on its own, so a slow device switch waking the page's audio (PB-19)
    // doesn't eat into the play()'s time.
    const settled = <T>(p: Promise<T>) => (limit ? within(p, limit) : p);
    await settled(context?.resume() ?? Promise.resolve());
    if (!this.#wanted || !this.#mine) return;
    await settled(media.play());
    if (!this.#wanted || !this.#mine) return;
    clearInterval(this.#watch);
    this.#stood = { at: media.currentTime, since: performance.now() };
    this.#watch = setInterval(this.#look, WATCH);
    // PB-15: the element says it plays before its sound does (the page's audio still starting): wait for its time to move.
    // One wait for a start and the restarts within it (PB-19), so none is left hanging.
    if (!wait) return;
    if (!this.#moving) {
      let done = () => {};
      const started = new Promise<void>((d) => (done = d));
      this.#moving = { started, done };
    }
    await this.#moving.started;
  }
  #moved() {
    this.#moving?.done();
    this.#moving = null;
  }

  pause() {
    this.#wanted = false;
    clearInterval(this.#watch);
    this.#moved();
    if (this.#mine) this.#media.pause();
  }

  // A new speed (AU-15): the browser keeps the voice's pitch (`preservesPitch`), from the same moment of the take.
  set rate(rate: number) {
    if (this.#mine) this.#media.defaultPlaybackRate = this.#media.playbackRate = mediaRate(rate);
  }

  // While it plays: the ride (AU-11) at this moment of the recording, and the end of the crop.
  // A take whose time stands still while it should play (PB-19) is started again from where it stands.
  #look = () => {
    const media = this.#media, at = media.currentTime, t = performance.now();
    if (this.#ride && context) this.#level.gain.setTargetAtTime(this.#gain * rideAt(this.#ride, at), context.currentTime, 0.01);
    if (at >= this.#from + this.duration) return this.#end();
    if (at !== this.#stood.at || media.paused || media.seeking) {
      if (at !== this.#stood.at) this.#moved();
      this.#stood = { at, since: t };
    } else if (t - this.#stood.since >= STALL) this.#restart(t - this.#stood.since);
  };

  #restart(stood: number) {
    if (!this.#mine || !this.#wanted) return;
    sample('play: stall', Math.round(stood), {}, 0);
    clearInterval(this.#watch);
    this.#restarting = true;
    this.#media.pause();
    // Refused, or not settled within `RESTART` (CR-12): the look is stopped, so nothing would start it again and the
    // row (and `play`'s wait) would hang: the player is told instead, and the rest of the row passes in silence, as a
    // take that can't be played at all. Paused here (which ends a play() still on its way), so one that plays late
    // can't sound with nothing watching it.
    this.#go(this.#media, true, RESTART).then(() => this.#wanted && this.onrestart?.(), () => {
      const failed = this.#mine && this.#wanted;
      this.pause();
      if (failed) this.onfailed?.();
    });
  }

  // PB-27: the element paused while the take should play, by no pause of ours: the browser stopped it (on Kiva's work
  // PC, Bluetooth earbuds disconnecting). It is let go as a pause, and the player told, so the script pauses with it.
  // Its own end fires `pause` too, with `ended` set.
  #paused = () => {
    const media = this.#media;
    if (this.#restarting) return void (this.#restarting = false); // that was ours: a later one is the browser's again
    if (!this.#mine || !this.#wanted || media.ended || !media.paused) return;
    sample('play: stopped', Math.round(this.time * 1000), {}, 0);
    this.pause();
    this.onstopped?.();
  };

  // The browser starting the element when the player didn't ask (Chrome's media keys or toolbar, earbuds tapped or back
  // after PB-27's stop): it would sound with nothing watching its crop or the clock, so it is paused again. Play is ours.
  #unasked = () => {
    if (this.#mine && !this.#wanted) this.#media.pause();
  };

  #end = () => {
    this.#moved();
    if (!this.#mine || !this.#wanted) return;
    this.pause();
    this.onended?.();
  };

  close() {
    this.onended = null;
    this.onrestart = null;
    this.onfailed = null;
    this.onstopped = null;
    clearInterval(this.#watch);
    this.#wanted = false;
    this.#moved();
    this.#media.removeEventListener('ended', this.#end);
    this.#media.removeEventListener('error', this.#end);
    this.#media.removeEventListener('pause', this.#paused);
    this.#media.removeEventListener('play', this.#unasked);
    if (live === this) live = null;
    if (this.#mine) {
      owners.delete(this.#media);
      this.#media.pause();
      this.#media.removeAttribute('src');
      this.#media.load();
    }
    URL.revokeObjectURL(this.#url);
  }
}
