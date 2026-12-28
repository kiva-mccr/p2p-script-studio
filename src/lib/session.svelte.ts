// An open script's life (CR-8's script session, out of Editor.svelte): opening it, the one clock behind every
// background look (others' saves, takes, who is here, this person's "… is editing" file), being away, and closing.
// The script on disk itself is the saver's (`file`, lib/saving.svelte.ts). See session.svelte.md.
import { Away } from './away';
import { knob } from './knobs';
import { closing, saver } from './leaving';
import { doubt } from './drive.svelte';
import { looked } from './mirror';
import { News } from './news';
import { Saving } from './saving.svelte';
import type { Version } from './history';

// How often each thing happens, in ms. The clock ticks every `tick`; the rest are counted in its ticks, so nothing
// else in an open script runs on a timer of its own. (The full look, every 2 minutes, is the news folder's:
// lib/news.ts. Away, after 2 minutes, is worked out when asked: lib/away.ts.)
const EVERY = {
  tick: 5000, // a look for someone else's save while someone else has the script open (PF-15)
  // The same look while nobody else has it open (PF-16): 5 s only matters when someone else is in it. Tests use 5 s
  // (playwright.config.ts) and shorten or lengthen it through `alone-every` in this browser's storage.
  alone: knob('alone-every', 30_000),
  // Others' takes (PF-8): a round that looks inside the script lists voice/ at most this often. Tests shorten it
  // through `takes-every`.
  takes: knob('takes-every', 30_000),
  here: 60_000, // the "… is editing" file is refreshed (PF-18: was 30 s)
};

// What a look inside the script brings up to date, each kept by its own file (the Editor hands them over).
export type Parts = {
  takes: { load: (dir: FileSystemDirectoryHandle) => Promise<unknown>; levelAll: (dir: FileSystemDirectoryHandle) => unknown; recording: unknown };
  notes: { refresh: (dir: FileSystemDirectoryHandle) => Promise<void> };
  files: () => Promise<void>; // the Files column's missing files
  counts: (listed?: Version[] | null) => Promise<void>; // the tab counts, given History as the sync listed it
  busy: () => boolean; // something goes on without a touch (playing, recording, the teleprompter): not away
};

export class Session {
  readonly file: Saving;
  looks = $state(0); // rounds that looked inside the script, for the planning panel
  #news: News;
  #away: Away;
  #parts: Parts | undefined;
  #clock: ReturnType<typeof setInterval> | undefined;
  #unlisten = () => {};
  #unsave = () => {};
  #checking = false;
  #again = false; // a note came last round: looked once more, in case the file it names came in after it
  #roundAt = 0; // when the last round started: alone, the next comes EVERY.alone after it (PF-16)
  #takesAt = 0; // when voice/ was last listed
  #takesDue = false; // a round looked inside since then: voice/ is listed once EVERY.takes has passed
  #hereAt = 0; // when the "… is editing" file was last due
  #opened: Promise<boolean> = Promise.resolve(false); // the opening, which `close` waits for
  #closed = false; // left, maybe while still opening (KP-32): the clock never starts then

  // name: this person, asked each time. notice: a message for the page. onEntry: a new status entry was written.
  constructor(folder: FileSystemDirectoryHandle, name: () => string, notice: (message: string) => void, onEntry: () => void) {
    this.file = new Saving(folder, name, notice, onEntry);
    this.#news = new News(folder);
    // Away (PF-14): 2 minutes with no touch and nothing playing stops the check and the "… is editing" file; the
    // first touch rejoins and catches up at once.
    this.#away = new Away(() => void this.file.back().then(this.check), () => !!this.#parts?.busy());
  }

  // Reads the script. False when it isn't there. The news folder is looked at first, so a note written while the
  // script is read is caught by the first check.
  // `branch`: the branch to work in (HI-4c), '' for script.md.
  async open(path: string[], parts: Parts, branch = ''): Promise<boolean> {
    this.#parts = parts;
    const opened = (this.#opened = this.#news.look().then(() => this.file.open(path, branch)));
    opened.then((found) => void (found || doubt()), doubt); // the drive may be down (LF-2b)
    // Reload to a new version saves first (KP-11), from the moment the script shows: it can be typed in while the
    // opening still finishes and comments, takes and counts are read (NV-1: registered in `start`, that typing was lost).
    // It waits for the opening to finish first: before that, who else is editing isn't read and anyone would keep.
    this.#unsave = saver(async () => void ((await opened.catch(() => false)) && (await this.file.leave())), () => parts.busy());
    return opened;
  }

  // Once everything is read: the clock starts, and touches are listened for. `takes` were just read. Not once
  // closed: a script left while it still opened kept saying "… is editing" every 60 s (KP-32).
  start(): void {
    if (this.#closed) return;
    this.#takesAt = this.#hereAt = Date.now();
    this.#clock = setInterval(this.#tick, EVERY.tick);
    this.#unlisten = this.#away.listen();
  }

  // The one clock. Half a tick of slack: a time is noted a moment after its tick, so `>=` alone would skip one more.
  #tick = () => {
    const now = Date.now();
    const due = (since: number, every: number) => now - since >= every - EVERY.tick / 2;
    if (due(this.#hereAt, EVERY.here)) {
      this.#hereAt = now;
      if (!this.#away.away) void this.file.here();
    }
    if (this.file.editors.length || due(this.#roundAt, EVERY.alone)) void this.check();
  };

  // The check: who else is here, then, only when the news folder has a note about this script from someone else
  // (PF-15) or a full look is due, missing files, takes, comments, someone else's save and the counts.
  // One at a time: on a slow drive a round can take longer than a tick, and rounds piling up kept the folder busy.
  check = async (): Promise<void> => {
    const parts = this.#parts;
    const file = this.file;
    if (this.#checking || !parts || !file.dir || document.hidden || this.#away.away || !(await file.checkAccess())) return;
    this.#checking = true;
    this.#roundAt = Date.now();
    try {
      await file.readEditors();
      const fresh = await this.#news.look(true);
      const told = !!fresh?.has(file.dir.name);
      if (fresh && !told && !this.#again) return void (await this.#takesIfDue(parts, file.dir));
      this.#again = told;
      this.looks++;
      this.#takesDue = true;
      const files = parts.files();
      await this.#takesIfDue(parts, file.dir);
      await parts.notes.refresh(file.dir);
      await file.sync();
      await parts.counts(file.listed());
      await files;
      looked(file.dir.name);
    } finally {
      this.#checking = false;
    }
  };

  // Others' takes (PF-8): at most every EVERY.takes, and only after a round that looked inside (a note, or the full
  // look). Your own take is in `voice.takes` the moment it is saved.
  async #takesIfDue(parts: Parts, dir: FileSystemDirectoryHandle) {
    if (!this.#takesDue || parts.takes.recording || Date.now() - this.#takesAt < EVERY.takes) return;
    this.#takesDue = false;
    this.#takesAt = Date.now();
    await parts.takes.load(dir);
    void parts.takes.levelAll(dir);
  }

  // The tab is shown again: back from away rejoins (which checks), otherwise a check at once.
  shown(): void {
    if (this.#away.away) this.#away.touch();
    else void this.check();
  }

  // Leaving the script: the clock stops, what is waiting is saved and put in History, then "Sam was here" for the
  // others (AP-37). `who` is read now: leaving the example takes the Editor's props away before `leave()` is done
  // (the folder worked in is the saver's own, `file.work`). The writing goes on after the screen is gone (`closing`,
  // lib/leaving.ts). Left while still opening, it waits for the opening first, whose own "… is editing" file would
  // otherwise come after "left" (KP-32); meanwhile a Reload to a new version waits for that saving too.
  close(who: string): void {
    this.#closed = true;
    clearInterval(this.#clock);
    this.#unlisten();
    this.#unsave();
    const file = this.file;
    const leaving = this.#opened.catch(() => false).then(() => file.leave());
    const unsave = saver(() => leaving);
    closing(leaving.finally(() => (unsave(), file.here(true, who, file.work))));
  }

  // The tab is closing: saves what is waiting. Only a failed save or a lost OK, which would lose work, asks the
  // browser to hold the page.
  unload(event: BeforeUnloadEvent): void {
    const file = this.file;
    if (file.status === 'failed' || file.status === 'locked') return void (file.leave(), event.preventDefault());
    file.leave().finally(() => file.here(true)); // best effort: a tab closing may not finish it ("last seen" then)
  }
}
