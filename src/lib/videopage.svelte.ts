// Export › Published video while it is open (YT-1): video.md's fields as typed, saved a moment after the last key
// whether or not Publish was pressed (Kiva's words). Locked while the drive is down (KP-119): video.md has no History, so a
// change from here hours later would replace a teammate's for good. Made by the export screen, so the top bar reads it too.

import { doubt } from './drive.svelte';
import { isAway } from './isaway';
import { knob } from './knobs';
import { problem } from './problems';
import { mergeVideo, NO_VIDEO, videoNow, writeVideo, type Video } from './published';
import { keepLost, keepTyped, lostOf, sendTyped, settleVideo, sinceNow, typedOf, videoPage, type Lost } from './videokept';

/** Typing is saved this long after the last key. Tests shorten it. */
const SAVE_AFTER = knob('video-save-after', 800);
const SLOW = knob('video-slow', 8000); // a save that takes longer: is the drive there?
const EVERY = knob('drive-every', 15_000); // locked with no scripts kept on this computer: asked this often if it is back
const ANSWER = knob('video-answer', 20_000);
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
  #sent: Video | undefined; // what a save that hasn't said how it ended was writing
  #failed = false; // a save failed since the last that worked: time has passed, so a teammate's change stays
  #left = false;
  #turn = 0; // raised when the page locks and when it is read: what began before no longer counts
  #giveUp = () => {}; // lets go of whoever waits for a save that may never end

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
    const [dir, name, still] = [this.#dir, this.#dir.name, this.#turnOver()];
    const turn = this.#turn;
    const away = isAway(dir);
    const kept = typedOf(this.#folder, name);
    const sent = kept && !away ? await sendTyped(dir, this.#folder, name, still).catch(() => null) : null;
    const now = sent ?? (await videoNow(dir));
    if (turn !== this.#turn) return; // another try took its place
    if (!still()) throw new Error('The drive went meanwhile');
    clearTimeout(this.#retry);
    const waits = !sent && kept; // away, or it can be read and not written to
    this.#base = waits ? kept.base : now;
    this.#sent = waits ? kept.sent : undefined;
    this.video = waits ? (away ? mergeVideo(kept.base, kept.mine, now) : { ...kept.mine }) : { ...now };
    this.lost = lostOf(this.#folder, name);
    this.#failed = this.waiting = !!waits;
    this.state = away ? 'away' : waits ? 'failed' : 'saved';
  }

  // What was begun before is given up, should the drive answer it at last. Returns whether what begins now still counts.
  #turnOver(): () => boolean {
    this.#turn++;
    this.#giveUp();
    this.#writing = Promise.resolve();
    return this.#sinceNow();
  }
  #sinceNow(): () => boolean {
    const [turn, there] = [this.#turn, sinceNow()];
    return () => turn === this.#turn && there();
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
  #keep = () => keepTyped(this.#folder, this.#dir.name, { base: this.#base, mine: $state.snapshot(this.video), sent: this.#sent });

  // Saves now what is typed (Publish, and leaving the screen). One write at a time; done, too, once it is given up.
  save(): Promise<void> {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    if (this.#locked) return Promise.resolve();
    this.#keep();
    const still = this.#sinceNow();
    const given = new Promise<void>((done) => {
      const before = this.#giveUp;
      this.#giveUp = () => (before(), done());
    });
    return (this.#writing = Promise.race([this.#writing.then(() => (still() ? this.#write(still) : undefined)), given]));
  }

  /** Published or unpublished: the script already says so, so should the drive have gone just now, this waits for it. */
  async stand(published: string, branch: string) {
    Object.assign(this.video, { published, branch });
    if (!this.#locked) return this.save();
    this.#keep();
    this.waiting = true;
  }

  // Leaving: only what is still waiting. Locked with something kept, it still asks after the drive, to send it.
  leave() {
    if (this.#timer !== undefined) void this.save();
    this.#left = true;
    if (!this.waiting) clearTimeout(this.#retry);
  }

  /** What was typed in `field` and lost to a teammate's is copied, or not wanted. */
  putAway(field: keyof Lost) {
    const { [field]: _, ...rest } = this.lost;
    keepLost(this.#folder, this.#dir.name, (this.lost = rest));
  }

  async #write(still: () => boolean) {
    const mine = $state.snapshot(this.video);
    const turn = this.#turn;
    this.state = 'saving';
    // A drive that hangs may never say that it failed. There again at the second look: this save is given up, or every
    // later one would wait behind it.
    let slow = setTimeout(async () => {
      await this.#ask();
      if (!done && turn === this.#turn) slow = setTimeout(() => {
        if (turn !== this.#turn) return;
        this.#keep();
        this.#turnOver();
        this.#failed = true;
        this.state = 'failed';
      }, SLOW);
    }, SLOW);
    let done = false;
    try {
      const theirs = await videoNow(this.#dir);
      if (!still()) throw new Error('The drive went meanwhile');
      const { out: merged, lost, won } = this.#failed ? settleVideo(this.#base, mine, theirs, this.#sent) : { out: mergeVideo(this.#base, mine, theirs), lost: {} as Lost, won: [] };
      this.#sent = merged;
      this.#keep();
      const out = await writeVideo(this.#dir, merged, theirs, still);
      if (!still()) throw new Error('The drive went meanwhile');
      // What was typed during the write stays; the rest is the file's, with anyone else's change to another field.
      // Where a teammate's stayed, all that you typed there is handed back.
      for (const k of won) [lost[k], this.video[k]] = [this.video[k], out[k]];
      if (Object.keys(lost).length) keepLost(this.#folder, this.#dir.name, (this.lost = { ...this.lost, ...lost }));
      const more = FIELDS.some((k) => !won.some((w) => w === k) && this.video[k] !== mine[k]);
      for (const k of FIELDS) if (this.video[k] === mine[k]) this.video[k] = out[k];
      this.video.more = out.more;
      this.#base = out;
      this.#sent = undefined;
      this.#failed = this.waiting = false;
      if (more || this.#timer !== undefined) return this.#keep(); // its own save is on its way
      keepTyped(this.#folder, this.#dir.name, null);
      this.state = 'saved';
    } catch (e) {
      if (turn !== this.#turn) return; // locked: what was typed is kept already
      this.#failed = true;
      this.state = 'failed'; // told to whoever waits (Publish), the page closed or not
      if (this.#left) return;
      problem(VIDEO_UNSAVED, "saving the video's page", e);
      this.#keep();
      void this.#ask();
    } finally {
      done = true;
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
    this.#turnOver();
    this.#failed = this.waiting = true;
    this.state = 'away';
    this.#wait();
  }
  // Each try gets so long: on a drive that hangs one may never end.
  #wait() {
    this.#retry = setTimeout(() => {
      if (this.#left && videoPage.open === this.#dir.name) return; // open again: that page sends it
      const late = new Promise((_, fail) => setTimeout(() => fail(new Error('No answer')), ANSWER));
      Promise.race([this.#open(), late]).catch(() => this.#wait());
    }, EVERY);
  }
}
