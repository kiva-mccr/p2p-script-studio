// A take's sound (AR-5), played by the one player: the `<audio>` the Editor draws with `MediaPlayer` and hands here
// (`takePlayer`). Its cropped part, at its gain and ride (as set in Settings), at any speed with the voice's pitch
// kept by the browser. See takesound.md.
import { rideAt, span } from './cleanup.svelte';
import { mediaRate } from './media';
import type { Take } from './voice.svelte';

const WATCH = 10; // ms between looks at the crop's end and the ride while it plays

let player: HTMLMediaElement | null = null;
let context: AudioContext | null = null; // one for the page: a gain over 1 and the ride need Web Audio
let wired: { media: HTMLMediaElement; source: MediaElementAudioSourceNode; level: GainNode } | null = null;
let owner: Sound | null = null; // the take the player holds now

/** The element takes play in (the Editor's `<MediaPlayer kind="audio" led>`), or null when its screen is left. */
export function takePlayer(media: HTMLMediaElement | null) {
  // Left: unwired, or Web Audio keeps the element, and through it the whole script's screen, in memory (PF-7).
  if (wired && wired.media !== media) {
    wired.source.disconnect();
    wired.level.disconnect();
    wired = null;
  }
  player = media;
}

// The element's gain. An element can be wired into Web Audio only once, so it is kept while the element is the player.
function levelOf(media: HTMLMediaElement): GainNode {
  if (wired?.media !== media) {
    context ??= new AudioContext();
    const source = context.createMediaElementSource(media), level = context.createGain();
    source.connect(level).connect(context.destination);
    wired = { media, source, level };
  }
  return wired.level;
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

  // Throws when there is no player, or the file can't be read as sound (still syncing).
  static async open(file: File, take: Take, rate = 1): Promise<Sound> {
    if (!player) throw new Error('no player for takes');
    owner?.close();
    const media = player;
    const sound = (owner = new Sound(media, file, take));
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
    return sound;
  }

  get #mine() { return owner === this; }

  // Seconds into the take.
  get time() { return this.#started && this.#mine ? Math.min(this.duration, Math.max(0, this.#media.currentTime - this.#from)) : 0; }

  // From `offset` seconds into the take the first time (a playhead dropped part way through a row, #207).
  async play(offset = 0) {
    if (!this.#mine) return;
    this.#wanted = true;
    const media = this.#media;
    if (!this.#started) {
      this.#started = true;
      const sought = new Promise((done) => media.addEventListener('seeked', done, { once: true }));
      media.currentTime = this.#from + Math.min(Math.max(0, offset), this.duration);
      if (media.seeking) await sought;
    }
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
    if (this.#mine) {
      owner = null;
      this.#media.pause();
      this.#media.removeAttribute('src');
      this.#media.load();
    }
    URL.revokeObjectURL(this.#url);
  }
}
