// Making the video (SB-3), for Export › Video and Export › Published video (YT-1): the plan from the script laid out
// in time, the text on the picture, and Save. The video being made and the one made are the export session's.

import { stillToFind } from './assets';
import { clipSeconds } from './cliplength.svelte';
import { download } from './download';
import { EDIT, plan } from './editxml';
import { kept } from './exportkept.svelte';
import type { ExportSession } from './exportsession.svelte';
import { during } from './leaving';
import { problem } from './problems';
import type { Script } from './script';
import { HOW } from './subtitles';
import { layout, shapeOf } from './timeline';
import { makeVideo, videoFps, videoFrame, type VideoHow } from './video';
import { videoText } from './videotext';
import { leaveOutUntaken } from './voice.svelte';

export const VIDEO_FAILED = "The video couldn't be made. If the shared folder is still syncing, wait a moment and try again.";

// missing: the script's files not in the folder (the Editor's check), for what placeholders still need (#227).
// how: Export › Video's settings. shows: the text on the picture, for this export only (EX-30).
type At = { session: ExportSession; script: Script; dir: FileSystemDirectoryHandle; name: string; missing: Set<string>;
  how: VideoHow; shows: { dialogue: boolean; onScreen: boolean } };

export class VideoMake {
  #at: () => At;
  constructor(at: () => At) {
    this.#at = at;
  }

  readonly subs = kept('export-subtitles', HOW); // the subtitles are cut as Export › Subtitles' settings say
  readonly shape = $derived.by(() => shapeOf(this.#at().script.front));
  readonly length = $derived.by(() => {
    const { session: { takes, length }, how } = this.#at();
    if (!takes || !length) return null;
    return how.skip ? leaveOutUntaken(takes, length) : length;
  });
  // Rows with dialogue but no take left out: the script is laid out again without them. Otherwise the layout is the session's.
  readonly laid = $derived.by(() => {
    const { session, script, how } = this.#at();
    return how.skip ? (this.length ? layout(script, this.length, clipSeconds) : null) : session.laid;
  });
  readonly planned = $derived.by(() => {
    const { script, how, missing } = this.#at();
    return this.laid ? plan(script, this.laid, { ...EDIT, stacked: false, markers: false, captions: false }, how.find ? (row) => stillToFind(row, missing) : undefined, clipSeconds) : null;
  });
  readonly words = $derived.by(() => {
    const { session, script, how, shows } = this.#at();
    return session.takes && this.laid && this.length && (shows.dialogue || shows.onScreen)
      ? videoText(script, this.laid.blocks, this.length, session.takes, this.subs, { ...shows, lit: how.lit }) : null;
  });
  // Save stays greyed while a Custom box (#217) holds something that isn't a size or a rate.
  readonly ready = $derived.by(() => !!videoFrame(this.#at().how, this.shape) && !!videoFps(this.#at().how));
  // Something to make, nothing being made, and settings that make sense.
  readonly can = $derived.by(() => !!this.planned?.total && this.#at().session.video.progress === null && this.ready);

  async save() {
    const { session, dir, name, how } = this.#at();
    const planned = this.planned;
    const v = session.video; // the session's, so the making carries on if another format is shown meanwhile
    if (!planned || v.progress !== null || !this.ready) return;
    v.progress = 0;
    v.stop = false;
    v.missing = [];
    v.stills = [];
    v.failed = false;
    try {
      const out = await during(makeVideo(dir, planned, $state.snapshot(how), this.shape, this.words, (done) => (v.progress = done), () => v.stop)); // the drive coming back waits for it
      if (out) {
        if (v.made) URL.revokeObjectURL(v.made.url);
        v.made = { url: URL.createObjectURL(out.video), mp4: out.mp4 };
        v.missing = out.missing;
        v.stills = out.stills;
        download(`${name}.${out.mp4 ? 'mp4' : 'webm'}`, out.video);
      }
    } catch (e) {
      problem(VIDEO_FAILED, 'making the video', e);
      v.failed = true;
    } finally {
      v.progress = null;
    }
  }
}
