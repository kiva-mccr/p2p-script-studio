// Export › Published video while it is open (YT-1): video.md's fields as typed, saved a moment after the last key
// whether or not Publish was pressed (Kiva's words). Made by the export screen, so the top bar reads it too.

import { knob } from './knobs';
import { problem } from './problems';
import { NO_VIDEO, readVideo, saveVideo, type Video } from './published';

/** Typing is saved this long after the last key. Tests shorten it. */
const SAVE_AFTER = knob('video-save-after', 800);
export const VIDEO_UNREAD = "The video's page couldn't be read. If the shared folder is busy, wait a moment and try again.";
export const VIDEO_UNSAVED = "Couldn't save. If the shared folder is busy, wait a moment: it is tried again when you type.";
const FIELDS = ['title', 'description', 'link', 'thumbnail', 'published', 'branch'] as const;

export class VideoPage {
  video = $state<Video>({ ...NO_VIDEO });
  // unread: video.md is there but couldn't be read, so nothing is typed over it.
  state = $state<'reading' | 'saved' | 'saving' | 'failed' | 'unread'>('reading');
  #dir: FileSystemDirectoryHandle;
  #base: Video = { ...NO_VIDEO }; // the file as last read or written
  #timer: ReturnType<typeof setTimeout> | undefined;
  #writing: Promise<void> = Promise.resolve();

  constructor(dir: FileSystemDirectoryHandle) {
    this.#dir = dir;
    void this.read();
  }

  async read() {
    this.state = 'reading';
    try {
      this.#base = await readVideo(this.#dir);
      this.video = { ...this.#base };
      this.state = 'saved';
    } catch (e) {
      problem(VIDEO_UNREAD, "reading the video's page", e);
      this.state = 'unread';
    }
  }

  // A field was typed in.
  changed() {
    if (this.state === 'reading' || this.state === 'unread') return;
    this.state = 'saving';
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => void this.save(), SAVE_AFTER);
  }

  // Saves now what is typed (Publish, and leaving the screen). One write at a time.
  save(): Promise<void> {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    if (this.state === 'reading' || this.state === 'unread') return Promise.resolve();
    return (this.#writing = this.#writing.then(() => this.#write()));
  }

  // Leaving: only what is still waiting.
  leave() {
    if (this.#timer !== undefined) void this.save();
  }

  async #write() {
    const mine = $state.snapshot(this.video);
    this.state = 'saving';
    try {
      const out = await saveVideo(this.#dir, this.#base, mine);
      // What was typed during the write stays; the rest is the file's, with anyone else's change to another field.
      for (const k of FIELDS) if (this.video[k] === mine[k]) this.video[k] = out[k];
      this.video.more = out.more;
      this.#base = out;
      if (this.#timer === undefined) this.state = 'saved';
    } catch (e) {
      problem(VIDEO_UNSAVED, "saving the video's page", e);
      this.state = 'failed';
    }
  }
}
