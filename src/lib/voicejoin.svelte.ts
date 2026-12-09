// Export > Voice-over (EX-11, #237), while the export screen is open: the takes decoded once, when the format is
// first picked (`active`), and moved to the voice-over's worker (lib/voicefile.ts); the settings only line them up
// again. The worker makes the joined .wav and the .mp3 again when the settings change; the preview plays the .wav
// meanwhile, and Save waits for the file it saves. Made in Export.svelte's setup (it uses $effect).
import { problem } from './problems';
import { numbered, readSeconds } from './exported';
import { speaking } from './readtime.svelte';
import type { Script } from './script';
import { lineUp, readClips, type Clip } from './voiceexport';
import { VoiceFile } from './voicefile';
import { peaksOf } from './waveform';

export const RATE = 48000;
const BARS = 60; // a take's waveform in the preview
const GAP = 0.5; // s between takes, with "a gap between rows"
export const VOICE_FAILED = "The voice-over couldn't be put together. If the shared folder is still syncing the takes, wait a moment and try again.";

type How = { gap: boolean; silence: boolean; mp3: boolean };

export class VoiceJoin {
  clips = $state<Clip[] | null>(null); // null until decoded
  failed = $state(false);
  file = $state<Blob | null>(null); // the .wav
  mp3 = $state<Blob | null>(null);
  sound = $state(''); // the .wav's URL, for the preview

  // Each of these is read on its own: `get` also reads which format is showing, and an effect that called it made the
  // .wav and the .mp3 again at every change of format (AR-3: 0.6 s of freeze each time on 300 takes).
  #script = $derived.by(() => this.get().script);
  #gapOn = $derived.by(() => this.get().how.gap);
  #silence = $derived.by(() => this.get().how.silence);
  #mp3On = $derived.by(() => this.get().how.mp3);

  constructor(private get: () => { active: boolean; dir: FileSystemDirectoryHandle; script: Script; how: How }) {
    $effect(() => () => this.#maker?.stop());
    $effect(() => {
      const { active, dir, script } = this.get();
      if (!active || this.#maker || this.failed) return;
      const maker = (this.#maker = new VoiceFile((e) => this.#fail('making the voice-over', e)));
      // Each take's waveform is drawn as it is decoded, then its sound goes to the worker.
      const keep = ({ row, samples }: { row: number; samples: Float32Array }): Clip => {
        const clip = { row, length: samples.length, peaks: peaksOf(samples, BARS) };
        maker.take(row, samples);
        return clip;
      };
      readClips(dir, script, RATE, keep).then((c) => (this.clips = c), (e) => this.#fail('putting the voice-over together', e));
    });
    $effect(() => {
      const clipsNow = this.lined;
      const gapNow = this.gap;
      this.file = null;
      if (!this.clips?.length || !this.#maker) return;
      let stale = false;
      this.#maker.make('wav', clipsNow, RATE, gapNow).then(
        (made) => !stale && made && (this.file = made),
        (e) => !stale && this.#fail('making the voice-over .wav', e),
      );
      return () => (stale = true);
    });
    $effect(() => {
      if (!this.file) return;
      const url = URL.createObjectURL(this.file);
      this.sound = url;
      return () => URL.revokeObjectURL(url);
    });
    $effect(() => {
      const clipsNow = this.lined;
      const gapNow = this.gap;
      this.mp3 = null;
      if (!this.#mp3On || !clipsNow.length || !this.#maker) return;
      let stale = false;
      this.#maker.make('mp3', clipsNow, RATE, gapNow).then(
        (made) => !stale && made && (this.mp3 = made),
        (e) => !stale && this.#fail('making the voice-over .mp3', e),
      );
      return () => (stale = true);
    });
  }

  #maker: VoiceFile | null = null;
  #fail(doing: string, e: unknown) {
    problem(VOICE_FAILED, doing, e);
    this.failed = true;
  }

  // Each row's read time, for rows with no take ("silence for rows with no take").
  reads = $derived.by(() => numbered(this.#script).map(({ row }) => readSeconds(row, speaking.wpm)));
  lined = $derived.by(() => this.clips ? lineUp(this.clips, this.reads, RATE, this.#silence) : []);
  gap = $derived.by(() => this.#gapOn ? GAP : 0);
  saved = $derived.by(() => this.#mp3On ? this.mp3 : this.file); // what Save saves, once made
  missing = $derived.by(() => this.clips ? this.reads.length - this.clips.length : 0); // rows with no take
}
