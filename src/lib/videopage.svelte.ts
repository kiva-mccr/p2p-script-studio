// Export › Published video while it is open (YT-1): video.md's fields as typed, saved a moment after the last key
// whether or not Publish was pressed (Kiva's words). Locked while the drive is down (KP-119): video.md has no History, so a
// change from here hours later would replace a teammate's for good. Made by the export screen, so the top bar reads it too.

import { doubt } from './drive.svelte';
import { isAway } from './isaway';
import { knob } from './knobs';
import { problem } from './problems';
import { mergeVideo, NO_VIDEO, videoNow, writeVideo, type Video } from './published';
import { keepLost, keepTyped, lostOf, sendTyped, settleVideo, typedOf, videoPage, type Lost } from './videokept';

/** Typing is saved this long after the last key. Tests shorten it. */
const SAVE_AFTER = knob('video-save-after', 800);
const SLOW = 8000; // a save that takes longer: is the drive there?
const EVERY = knob('drive-every', 15_000); // locked with no scripts kept on this computer: asked this often if it is back
export const VIDEO_UNREAD = "The video's page couldn't be read. If the shared folder is busy, wait a moment and try again.";
export const VIDEO_UNSAVED = "Couldn't save. If the shared folder is busy, wait a moment: it is tried again when you type.";
const FIELDS = ['title', 'description', 'link', 'thumbnail', 'published', 'branch'] as const;

export class VideoPage {
  video = $state<Video>({ ...NO_VIDEO });
  // unread: video.md is there but couldn't be read, so nothing is typed over it. away: the drive is down, nothing can
  // be changed.
  state = $state<'reading' | 'saved' | 'saving' | 'failed' | 'unread' | 'away'>('reading');
  waiting = $state(false); // away: what was typed as the drive went is kept, and saved when it is back
  lost = $state.raw<Lost>({}); // what you typed in fields a teammate changed meanwhile, to copy
  #dir: FileSystemDirectoryHandle;
  #folder: string;
  #base: Video = { ...NO_VIDEO }; // the file as last read or written
  #timer: ReturnType<typeof setTimeout> | undefined;
  #retry: ReturnType<typeof setTimeout> | undefined;
  #writing: Promise<void> = Promise.resolve();
  #failed = false; // a save failed since the last that worked: time has passed, so a teammate's change stays
  #left = false;

  // `folder`: the shared folder's name.
  constructor(dir: FileSystemDirectoryHandle, folder: string) {
    this.#dir = dir;
    this.#folder = folder;
    void this.read();
  }

  async read() {
    this.state = 'reading';
    try {
      await this.#open();
    } catch (e) {
      problem(VIDEO_UNREAD, "reading the video's page", e);
      this.state = 'unread';
      void doubt();
    }
  }

  // Shows the file, once what waits from an outage is in it; from this computer's copy, what waits over it.
  async #open() {
    const [dir, name] = [this.#dir, this.#dir.name];
    const away = isAway(dir);
    this.#base = (!away && (await sendTyped(dir, this.#folder, name))) || (await videoNow(dir));
    const kept = away ? typedOf(this.#folder, name) : null;
    this.video = kept ? mergeVideo(kept.base, kept.mine, this.#base) : { ...this.#base };
    this.lost = lostOf(this.#folder, name);
    this.waiting = !!kept;
    this.#failed = false;
    this.state = away ? 'away' : 'saved';
  }

  // A field was typed in.
  changed() {
    if (this.#locked) return;
    this.state = 'saving';
    this.#keep();
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => void this.save(), SAVE_AFTER);
  }

  get #locked() {
    return this.state === 'reading' || this.state === 'unread' || this.state === 'away';
  }
  #keep = () => keepTyped(this.#folder, this.#dir.name, { base: this.#base, mine: $state.snapshot(this.video) });

  // Saves now what is typed (Publish, and leaving the screen). One write at a time.
  save(): Promise<void> {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    if (this.#locked) return Promise.resolve();
    this.#keep();
    return (this.#writing = this.#writing.then(() => this.#write()));
  }

  // Leaving: only what is still waiting.
  leave() {
    if (this.#timer !== undefined) void this.save();
    this.#left = true;
    clearTimeout(this.#retry);
  }

  /** What was typed in `field` and lost to a teammate's is copied, or not wanted. */
  putAway(field: keyof Lost) {
    this.lost = { ...this.lost, [field]: undefined };
    keepLost(this.#folder, this.#dir.name, JSON.parse(JSON.stringify(this.lost)));
  }

  async #write() {
    if (this.#locked) return; // the drive went while this waited its turn: it is kept
    const mine = $state.snapshot(this.video);
    const outages = videoPage.outages;
    this.state = 'saving';
    const slow = setTimeout(() => void this.#ask(), SLOW); // a drive that hangs may never say that it failed
    try {
      const theirs = await videoNow(this.#dir);
      // Answered only once the drive was back: what was typed is kept, and goes by the rule for that.
      if (outages !== videoPage.outages) throw new Error('The drive went meanwhile');
      const { out: merged, lost } = this.#failed ? settleVideo(this.#base, mine, theirs) : { out: mergeVideo(this.#base, mine, theirs), lost: {} };
      const out = await writeVideo(this.#dir, merged, theirs);
      if (Object.keys(lost).length) keepLost(this.#folder, this.#dir.name, (this.lost = { ...this.lost, ...lost }));
      // What was typed during the write stays; the rest is the file's, with anyone else's change to another field.
      for (const k of FIELDS) if (this.video[k] === mine[k]) this.video[k] = out[k];
      this.video.more = out.more;
      this.#base = out;
      this.#failed = this.waiting = false;
      clearTimeout(this.#retry);
      if (this.#timer === undefined) {
        keepTyped(this.#folder, this.#dir.name, null);
        this.state = 'saved';
      } else this.#keep();
    } catch (e) {
      problem(VIDEO_UNSAVED, "saving the video's page", e);
      this.#failed = true;
      if (!this.#locked) this.state = 'failed';
      void this.#ask();
    } finally {
      clearTimeout(slow);
    }
  }

  // Is it the drive? Then the page is locked. With scripts kept on this computer the script is closed and opens again
  // from there, this page with it (lib/driveswap.ts); without, this page waits for the drive itself.
  async #ask() {
    if (!(await doubt()) || this.#left || this.#locked) return;
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#keep();
    this.#failed = this.waiting = true;
    this.state = 'away';
    this.#wait();
  }
  #wait() {
    this.#retry = setTimeout(() => void this.#open().catch(() => void (this.#left || this.#wait())), EVERY);
  }
}
