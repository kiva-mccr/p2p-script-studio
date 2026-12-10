// A take's sound (AR-5), played by the one player: the two `<audio>` the Editor draws with `MediaPlayer` and hands
// here (`takePlayer`); they take turns, so the next row's take is ready in one while a take plays in the other (PB-2). Its cropped part, at its gain and ride (as set in Settings), at any speed with the voice's pitch
// kept by the browser. See takesound.md.
import { rideAt, span } from './cleanup.svelte';
import { mediaRate } from './media';
import type { Take } from './voice.svelte';

const WATCH = 10; // ms between looks at the crop's end and the ride while it plays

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
function levelOf(media: HTMLMediaElement): GainNode {
  let w = wired.get(media);
  if (!w) {
    context ??= new AudioContext();
    const source = context.createMediaElementSource(media), level = context.createGain();
    source.connect(level).connect(context.destination);
    wired.set(media, (w = { source, level }));
  }
  return w.level;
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

export class Sound {
  onended: (() => void) | null = null;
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

  // From `offset` seconds into the take the first time (a playhead dropped part way through a row, #207).
  async play(offset = 0) {
    if (!this.#mine) return;
    this.#wanted = true;
    const media = this.#media;
    live = this;
    if (!this.#started) {
      this.#started = true;
      if (this.#cued && offset <= 0) return this.#go(media);
      const sought = new Promise((done) => media.addEventListener('seeked', done, { once: true }));
      media.currentTime = this.#from + Math.min(Math.max(0, offset), this.duration);
      if (media.seeking) await sought;
    }
    return this.#go(media);
  }
  async #go(media: HTMLMediaElement) {
    await context?.resume();
    if (!this.#wanted || !this.#mine) return;
    await media.play();
    clearInterval(this.#watch);
    this.#watch = setInterval(this.#look, WATCH);
  }

  pause() {
    this.#wanted = false;
    clearInterval(this.#watch);
    if (this.#mine) this.#media.pause();
  }

  // A new speed (AU-15): the browser keeps the voice's pitch (`preservesPitch`), from the same moment of the take.
  set rate(rate: number) {
    if (this.#mine) this.#media.defaultPlaybackRate = this.#media.playbackRate = mediaRate(rate);
  }

  // While it plays: the ride (AU-11) at this moment of the recording, and the end of the crop.
  #look = () => {
    const at = this.#media.currentTime;
    if (this.#ride && context) this.#level.gain.setTargetAtTime(this.#gain * rideAt(this.#ride, at), context.currentTime, 0.01);
    if (at >= this.#from + this.duration) this.#end();
  };

  #end = () => {
    if (!this.#mine || !this.#wanted) return;
    this.pause();
    this.onended?.();
  };

  close() {
    this.onended = null;
    clearInterval(this.#watch);
    this.#wanted = false;
    this.#media.removeEventListener('ended', this.#end);
    this.#media.removeEventListener('error', this.#end);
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
