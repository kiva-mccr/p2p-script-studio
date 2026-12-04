// Export > Voice-over (EX-11, #237), while the export screen is open: the takes decoded once, when the format is
// first picked (`active`); the settings only line them up again. The joined .wav is made a slice at a time (PF-6),
// again when the settings change, and the .mp3 from the same clips in a worker; the preview plays the .wav meanwhile,
// and Save waits for the file it saves. Made in Export.svelte's setup (it uses $effect).
import { problem } from './problems';
import { countWords, speaking } from './readtime.svelte';
import { rows, type Script } from './script';
import { lineUp, mp3File, readClips, wavFile, type Clip } from './voiceexport';

export const RATE = 48000;
const GAP = 0.5; // s between takes, with "a gap between rows"
export const VOICE_FAILED = "The voice-over couldn't be put together. If the shared folder is still syncing the takes, wait a moment and try again.";

type How = { gap: boolean; silence: boolean; mp3: boolean };

export class VoiceJoin {
  clips = $state<Clip[] | null>(null); // null until decoded
  failed = $state(false);
  file = $state<Blob | null>(null); // the .wav
  mp3 = $state<Blob | null>(null);
  sound = $state(''); // the .wav's URL, for the preview

  constructor(private get: () => { active: boolean; dir: FileSystemDirectoryHandle; script: Script; how: How }) {
    $effect(() => {
      const { active, dir, script } = this.get();
      if (!active || this.clips || this.failed) return;
      readClips(dir, script, RATE).then((c) => (this.clips = c), (e) => (problem(VOICE_FAILED, 'putting the voice-over together', e), (this.failed = true)));
    });
    $effect(() => {
      const clipsNow = this.lined;
      const gapNow = this.gap;
      this.file = null;
      if (!this.clips?.length) return;
      let stale = false;
      wavFile(clipsNow, RATE, gapNow, () => stale).then((made) => {
        if (!stale) this.file = made;
      });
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
      if (!this.get().how.mp3 || !clipsNow.length) return;
      let stale = false;
      mp3File(clipsNow, RATE, gapNow, () => stale).then(
        (made) => !stale && (this.mp3 = made),
        (e) => !stale && (problem(VOICE_FAILED, 'making the voice-over .mp3', e), (this.failed = true)),
      );
      return () => (stale = true);
    });
  }

  // Each row's read time, for rows with no take ("silence for rows with no take").
  reads = $derived.by(() => rows(this.get().script).map((row) => (countWords(row.dialogue) / speaking.wpm) * 60));
  lined = $derived.by(() => this.clips ? lineUp(this.clips, this.reads, RATE, this.get().how.silence) : []);
  gap = $derived.by(() => this.get().how.gap ? GAP : 0);
  saved = $derived.by(() => this.get().how.mp3 ? this.mp3 : this.file); // what Save saves, once made
  missing = $derived.by(() => this.clips ? rows(this.get().script).length - this.clips.length : 0); // rows with no take
}
