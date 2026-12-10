// The export screen while it is open (AR-3): what outlives a change of format, so coming back to one doesn't do its
// slow work again. The takes are read once, the first time a format that is timed asks; the script is laid out in
// time once from them (Resolve / Premiere, Subtitles; the video lays it out again only for "Left out"); the
// voice-over's takes stay decoded; a zip or a video being made carries on. Made in Export.svelte's setup.
import { clipSeconds } from './cliplength.svelte';
import { kept } from './exportkept.svelte';
import { speaking } from './readtime.svelte';
import type { Script } from './script';
import { layout } from './timeline';
import { readTakes, rowLength, type Take } from './voice.svelte';
import { VoiceJoin } from './voicejoin.svelte';

export class ExportSession {
  takes = $state<Record<string, Take> | null>(null); // null until read
  #asked = false;
  // .mp3 by default (#237): about a tenth the size; .wav for full quality.
  voiceHow = kept('export-voice', { gap: false, silence: false, mp3: true });
  voice: VoiceJoin;
  // Resolve / Premiere: the zip being made, the files that couldn't be read for the last one, and whether it failed.
  edit = $state({ making: false, leftOut: [] as string[], failed: false });
  // The video: how far along it is (null when none is being made), a click on Stop, the one made, its missing files and
  // the videos shown still, and whether the last one failed (shown in the page, never only in the console).
  video = $state({ progress: null as number | null, stop: false, made: null as { url: string; mp4: boolean } | null, missing: [] as string[], stills: [] as string[], failed: false });

  constructor(private get: () => { dir: FileSystemDirectoryHandle; script: Script; voiceShowing: boolean }) {
    this.voice = new VoiceJoin(() => ({ active: this.get().voiceShowing, dir: this.get().dir, script: this.get().script, how: this.voiceHow }));
    $effect(() => () => {
      if (this.video.made) URL.revokeObjectURL(this.video.made.url);
    });
  }

  // Called by a format that is timed (Resolve / Premiere, Video, Subtitles) when it shows.
  needTakes() {
    if (this.#asked) return;
    this.#asked = true;
    void readTakes(this.get().dir).then((t) => (this.takes = t));
  }

  // Each row's length (its take, or its read time), and the script laid out in time, as the timeline under the script.
  length = $derived.by(() => (this.takes ? rowLength(this.takes, speaking.wpm) : null));
  laid = $derived.by(() => (this.length ? layout(this.get().script, this.length, clipSeconds) : null));
}
