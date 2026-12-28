// Voice-over per line (AU-1, mock-up 13): one take per row, recorded in the browser and kept in the script's folder
// as voice/row-<id>.webm, beside voice/row-<id>.json (who, when, how long). By the row's id, so moving a row keeps
// its take. OneDrive shares them like any asset; nothing is uploaded anywhere else.
import { fileOf, listing, readFile, readText } from './read';
import { cleaning, measure, played, span, waveOf, type Measure } from './cleanup.svelte';
import { chosenMic, openMic } from './mic';
import { countWords, rowWords } from './readtime.svelte';
import { decoder } from './voiceexport';
import { announce } from './news';
import { eachAtOnce } from './atonce';
import { subdir } from './dirs';
import { heardWords, picks, placeholderLength, readChoices, STILL, turnsIn, type Heard, type Words } from './timeline';
import { perRow } from './rowmemo';
import { clipSeconds } from './cliplength.svelte';
import type { Row } from './script';
import { hear } from './hear';
import { marked } from './shown';
import { patiently, writeFile } from './files';
import { sensed } from './sense';

// text: the dialogue as it was read, so a take whose line has changed since shows as outdated (asked by the user).
// seconds: the whole recording, as timed. from, to and gain: where the speech is and how loud (AU-4), measured when
// it was recorded; a take from before, or with nothing heard, has none and plays whole.
// words: each word the speech model heard, with when it starts and ends (seconds from the recording's start), for cuts
// on a word (SB-8) and the word lit as it's spoken (AU-14); a take not heard yet has none.
// file: the sound file it came from, when it was brought in rather than recorded (#228).
// wave: its waveform for the timeline (AR-5c, `waveOf`), made when it was measured.
export type Take = { by: string; at: number; seconds: number; text: string; words?: Heard; file?: string; wave?: number[] } & Partial<Measure>;
export type Held = { take: Take; sound: Blob }; // a take kept in memory for Undo (UX-1, UX-2)
// A new take as written (`made`) and the row's take it replaced (`was`, null for a first take), both for Undo.
export type Made = { made: Held; was: Held | null };
// fellBack: the mic picked in Settings wasn't there, so the default is recording (AU-3). level: how loud the mic is
// right now, in dBFS (its loudest sample of the last moment), for the live level (AU-11).
export type Recording = { stop: () => Promise<Blob>; fellBack?: boolean; level?: () => number };

const FOLDER = 'voice';
export const CUE = 1000; // ms the ring takes to fill before the cue to read
const MEASURE_RATE = 16000; // takes are decoded at this rate to find the speech and its loudness

// A file picked as a take that the browser can't read as sound (#228).
export class NotSound extends Error {
  constructor(name: string) {
    super(`${name} isn't a sound file this browser can read`);
    this.name = 'NotSound';
  }
}

// A new take the folder wouldn't take, even after trying again for a few seconds: kept in memory and tried again
// every `RETRY` ms until it goes in (VoiceOver.#keep). file: the one that failed; error: the browser's own.
export class TakeKept extends Error {
  constructor(readonly file: string, readonly error: unknown) {
    super(`voice/${file} couldn't be written`);
    this.name = 'TakeKept';
  }
}
const RETRY = 10_000;

// A recording from the microphone picked in Settings (or the default). Tests stand in for it, and are handed the
// picked mic's id (tests/e2e/voice.spec.ts, settings.spec.ts).
async function record(): Promise<Recording> {
  const id = chosenMic().id;
  const fake = (window as unknown as { studioRecord?: (mic: string, noise: boolean) => Promise<Recording> }).studioRecord;
  if (fake) return fake(id, cleaning.noise);
  const { stream, fellBack } = await openMic(id, (c) => navigator.mediaDevices.getUserMedia(c), { noiseSuppression: cleaning.noise });
  const recorder = new MediaRecorder(stream);
  const parts: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && parts.push(e.data);
  recorder.start();
  // The live level (AU-11): what the mic hears, before any clean-up.
  const meter = new AudioContext();
  const analyser = meter.createAnalyser();
  analyser.fftSize = 2048;
  meter.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  return {
    fellBack,
    level: () => {
      analyser.getFloatTimeDomainData(samples);
      let top = 0;
      for (const v of samples) top = Math.max(top, Math.abs(v));
      return top > 0 ? 20 * Math.log10(top) : -Infinity;
    },
    stop: () =>
      new Promise((resolve) => {
        recorder.onstop = () => {
          meter.close().catch(() => {});
          stream.getTracks().forEach((t) => t.stop());
          resolve(new Blob(parts, { type: recorder.mimeType || 'audio/webm' }));
        };
        recorder.stop();
      }),
  };
}

// A take is outdated once its row's dialogue no longer reads as it did (spaces at the ends don't count).
export function outdated(take: Take, dialogue: string): boolean {
  return marked(take.text).trim() !== marked(dialogue).trim(); // a citation added isn't a new line (AP-8)
}

// Words a minute of a take: the words it read (its `text`), not the row as it reads now, so editing the line
// doesn't change the figure. `dialogue` only stands in for a take saved without its text. 0 when nothing to measure.
// Over the cropped length when cropping is on.
export function wpm(take: Take, dialogue: string): number {
  const words = countWords(take.text.trim() ? take.text : dialogue);
  const seconds = span(take).seconds;
  return words && seconds > 0 ? Math.round((words / seconds) * 60) : 0;
}

// How long a take plays: cropped or whole, as set in Settings.
export const takeLength = (take: Take): number => played(take).seconds;

// The open script's length for a silent row (SB-30): its front matter's `silent rows`, set by the Editor (`stillOf`).
// Kept as state, so the timeline, Play and the exports follow a change, as they follow the speaking speed.
export const silent = $state({ seconds: STILL });

// How long a row lasts on the timeline, in Play and in the Resolve / Premiere export: its take, or without one its
// dialogue's read time at `wpm` words a minute. With a heard take, also when each word is said (SB-8).
const timed = perRow(
  (row: Row, take: Take | undefined, from: number, seconds: number, wpm: number): { seconds: number; take: boolean; words?: Words | null } => {
    if (!take) return { seconds: (rowWords(row) / wpm) * 60, take: false };
    // Where each word falls, as heard in the take (SB-8); else the timeline estimates it.
    return { seconds, take: true, words: take.words ? heardWords(row.dialogue, take.words, from, seconds) : null };
  },
  (row, take, from, seconds, wpm) => [row.dialogue, take, take?.words, from, seconds, wpm],
);
// SB-30: a length set by hand on the row (`lasts 4 s` in its Timeline line), kept with the row.
export const lastsOf = perRow((row: Row) => readChoices(row.timeline).lasts, (row) => [row.timeline]);
// What a row would last without a length set by hand: its take, its read time, or its silent length (SB-22).
export function autoLength(takes: Record<string, Take>, wpm: number, clip: (path: string) => number | undefined = clipSeconds, still = silent.seconds) {
  const crop = cleaning.crop;
  return (row: Row) => {
    const take = takes[row.id];
    const { from, seconds } = take ? played(take, crop) : { from: 0, seconds: 0 };
    // Kept with the row (CR-3, lib/rowmemo.ts): matching a take's heard words to the line is the slow part.
    const length = timed(row, take, from, seconds, wpm);
    // No take and no dialogue: a placeholder length (SB-22), in silence.
    return !take && !length.seconds ? { seconds: placeholderLength(row, clip, still), take: false } : length;
  };
}
// A length set by hand wins (SB-30): a take longer is cut at the row's end, a shorter one has silence after it.
export function rowLength(takes: Record<string, Take>, wpm: number, clip: (path: string) => number | undefined = clipSeconds, still = silent.seconds) {
  const auto = autoLength(takes, wpm, clip, still);
  return (row: Row) => {
    const length = auto(row);
    const lasts = lastsOf(row);
    return lasts ? { ...length, seconds: lasts } : length;
  };
}

// Export › Video's "Left out" (KP-38): a row with dialogue but no take is left out (0 s); a silent row (no dialogue)
// and a row given a length by hand keep theirs, as on the timeline. It once left those out too.
export function leaveOutUntaken(takes: Record<string, Take>, length: (row: Row) => { seconds: number; take: boolean }) {
  return (row: Row) => (takes[row.id] || lastsOf(row) || !rowWords(row) ? length(row) : { seconds: 0, take: false });
}

// A clip fitted to its row (AS-20), for a row's tiles and Edit window: each picture's turn in the row as the timeline
// lays it out (`turnsIn`), and what decides it. A row with no take and no dialogue is as long as its placeholder.
export function fitTurns(takes: Record<string, Take>, wpm: number, row: Row): (path: string) => { seconds: number; what: string } | null {
  const turns = turnsIn(row, rowLength(takes, wpm)(row));
  const from = takes[row.id] ? 'voice-over' : rowWords(row) ? 'read time' : 'length (no voice-over or dialogue)';
  const what = picks(row).length > 1 ? `its turn in the row (by its ${from})` : `its row’s ${from}`;
  return (path) => {
    const seconds = turns.get(path);
    return seconds ? { seconds, what } : null;
  };
}

// A recording decoded once for what is kept with it: where the speech is and how loud (`measure`, null when nothing
// is heard), and its waveform (AR-5c). Null when it can't be read.
async function study(blob: Blob): Promise<{ measured: Measure | null; wave: number[] } | null> {
  try {
    return studied(await decoder(MEASURE_RATE)(await blob.arrayBuffer()));
  } catch {
    return null;
  }
}
const studied = (samples: Float32Array) => ({ measured: measure(samples, MEASURE_RATE), wave: waveOf(samples, MEASURE_RATE) });

// The sound of a row's take. Throws when there is none (or it hasn't synced yet).
export async function takeFile(dir: FileSystemDirectoryHandle, id: string): Promise<File> {
  return readFile(await subdir(dir, FOLDER), `row-${id}.webm`);
}

// Each folder's take notes read so far, by file name, with the file's date and size when read: a note is opened again
// only when they change (a new take of the row), not on every 5 s check. Null for one that isn't a take.
const read = new WeakMap<FileSystemDirectoryHandle, Map<string, { stamp: string; take: Take | null }>>();

// The takes in a script's folder, by row id (the script list reads them too, for each script's length).
async function readTakesNow(dir: FileSystemDirectoryHandle): Promise<Record<string, Take>> {
  const takes: Record<string, Take> = {};
  const had = read.get(dir);
  const known = new Map<string, { stamp: string; take: Take | null }>();
  try {
    const voice = await subdir(dir, FOLDER);
    const found: [string, string, FileSystemFileHandle][] = [];
    for (const handle of await listing(voice)) {
      const { name } = handle;
      const id = name.match(/^row-(.+)\.json$/)?.[1];
      if (id && handle.kind === 'file') found.push([name, id, handle as FileSystemFileHandle]);
    }
    // Eight at a time (PF-10): a take's date and size are a call each on the drive.
    await eachAtOnce(found, async ([name, id, handle]) => {
      try {
        const file = await fileOf(handle);
        const stamp = `${file.lastModified} ${file.size}`;
        const take = had?.get(name)?.stamp === stamp ? had.get(name)!.take : readTake(await file.text());
        known.set(name, { stamp, take });
        if (take) takes[id] = take;
      } catch {
        // Half-synced: read next time.
      }
    });
  } catch {
    // No voice folder yet.
  }
  read.set(dir, known);
  return takes;
}
export const readTakes = sensed('readTakes', readTakesNow);

function readTake(text: string): Take | null {
  const take = JSON.parse(text);
  if (typeof take.seconds !== 'number') return null;
  const found: Take = { by: String(take.by ?? ''), at: Number(take.at) || 0, seconds: take.seconds, text: String(take.text ?? '') };
  if ([take.from, take.to, take.gain].every((n) => typeof n === 'number')) Object.assign(found, { from: take.from, to: take.to, gain: take.gain });
  // AU-11: the ride, kept only if every step is a number.
  if (found.gain && Array.isArray(take.ride) && take.ride.length && take.ride.every((n: unknown) => typeof n === 'number' && n > 0)) found.ride = take.ride;
  // SB-8: the heard words, kept only if every one is a word and a time.
  if (Array.isArray(take.words) && take.words.every((w: unknown) => Array.isArray(w) && typeof w[0] === 'string' && typeof w[1] === 'number'))
    found.words = take.words;
  if (typeof take.file === 'string' && take.file) found.file = take.file;
  // AR-5c: the waveform, kept only if every step is a number.
  if (Array.isArray(take.wave) && take.wave.length && take.wave.every((n: unknown) => typeof n === 'number' && n >= 0)) found.wave = take.wave;
  return found;
}

// The takes' speed together, in words a minute (Settings offers it as the speaking speed, AP-12). 0 with none.
export function takesSpeed(takes: Record<string, Take>): number {
  let words = 0;
  let seconds = 0;
  for (const take of Object.values(takes)) {
    const n = countWords(take.text);
    const length = takeLength(take);
    if (n && length > 0) (words += n), (seconds += length);
  }
  return seconds ? Math.round((words / seconds) * 60) : 0;
}

// The takes in a script's folder, by row id. Kept as state: the Editor makes one, Write and the top bar read it.
export class VoiceOver {
  takes = $state<Record<string, Take>>({});
  recording = $state(''); // the row being recorded
  started = $state(0); // when it started (ms), for the running clock
  cue = $state(false); // the first second of a take, before the cue to read (AU-4)
  saving = $state<{ id: string; seconds: number } | null>(null); // a take just stopped, while it is measured and written
  onLate?: () => void; // a kept take went in at last
  #take: Recording | null = null;
  #cue: ReturnType<typeof setTimeout> | undefined;

  read = $state(false); // the takes have been read once (AP-75): till then a row can't say it has none
  async load(dir: FileSystemDirectoryHandle) {
    try {
      const next = await readTakes(dir);
      if (JSON.stringify(next) !== JSON.stringify(this.takes)) this.takes = next;
    } finally {
      this.read = true;
    }
  }

  // How loud the mic is right now while recording, in dBFS (AU-11); null when not known (or not recording).
  level(): number | null {
    return this.#take?.level?.() ?? null;
  }

  // Takes measured before AU-11 (no ride) are measured again, one at a time, and their notes kept, so they even out
  // too; takes from before AR-5c (no waveform) get their waveform, keeping the rest of their note as it is. Once per
  // take a visit: one that can't be read or has nothing heard isn't tried again until the next.
  #levelled = new Set<string>();
  #levelling = false;
  async levelAll(dir: FileSystemDirectoryHandle) {
    if (this.#levelling) return;
    this.#levelling = true;
    try {
      for (;;) {
        const id = Object.keys(this.takes).find((id) => (!this.takes[id].ride || !this.takes[id].wave) && !this.#levelled.has(id) && id !== this.recording);
        if (!id) return;
        this.#levelled.add(id);
        const take = this.takes[id];
        const found = await study(await takeFile(dir, id).catch(() => new Blob()));
        const now = this.takes[id];
        if (!found || !now || now.at !== take.at) continue;
        if (now.ride && now.wave) continue;
        const next = { ...now, ...(now.ride ? {} : found.measured), wave: found.wave };
        await this.#rewrite(dir, id, next);
      }
    } catch {
      // The folder can't be written (read-only, or access lost): left for the next visit.
    } finally {
      this.#levelling = false;
    }
  }

  // True when the mic picked in Settings wasn't there and the default is recording instead.
  async start(id: string): Promise<boolean> {
    this.#take = await record();
    this.recording = id;
    this.started = Date.now();
    // Recording from the click; a ring fills around the mic for a second, then it turns into ■, the cue to read.
    // The second before is cropped off with the rest of the silence.
    this.cue = true;
    clearTimeout(this.#cue);
    this.#cue = setTimeout(() => (this.cue = false), CUE);
    return !!this.#take.fellBack;
  }

  // Esc while the ring fills: the new take is thrown away and the old one kept.
  async cancel() {
    const take = this.#take;
    if (take && (this.#asked === take || this.#stopping?.recording === take)) return; // Stop came first: kept (KP-27)
    this.#take = null;
    this.#end();
    await take?.stop().catch(() => {});
  }

  #end() {
    clearTimeout(this.#cue);
    this.cue = false;
    this.recording = '';
  }

  #stops = 0; // takes stopped so far, so only the newest clears `saving`
  #saves: Promise<void> = Promise.resolve(); // the stopped takes being measured and written, one after another
  #stopping: { recording: Recording; done: Promise<Made | false> } | null = null; // a stop waiting for its recording's sound
  #gone = new Map<string, number>(); // by row: takes deleted or put back, so a save started before one is dropped
  #asked: Recording | null = null; // the recording Stop was clicked on, before Write calls `stop`

  // Stop was clicked: from now on Esc keeps this recording (KP-27), even before `stop` is called.
  willStop() {
    this.#asked = this.#take;
  }

  // text: the row's dialogue now, kept with the take. A second Stop on the same recording (a double click) waits for
  // the first instead of stopping it again: the recorder hears one `onstop`, and a second one left the first stop
  // waiting for ever (KP-27).
  // Resolves with the take as written, in memory for Undo (KP-43), and the take it replaced, or false when none was:
  // nothing was recording, or it was deleted or put back meanwhile.
  stop(dir: FileSystemDirectoryHandle, by: string, text: string): Promise<Made | false> {
    const recording = this.#take;
    if (recording && this.#stopping?.recording === recording) return this.#stopping.done;
    const done = this.#stop(dir, by, text);
    if (recording) this.#stopping = { recording, done };
    return done;
  }

  async #stop(dir: FileSystemDirectoryHandle, by: string, text: string): Promise<Made | false> {
    const id = this.recording;
    const recording = this.#take;
    if (!id || !recording) return false;
    const gone = this.#gone.get(id) ?? 0;
    const now = Date.now();
    const seconds = Math.max(0.1, (now - this.started) / 1000);
    // The timeline keeps the row at the length it was recorded for (from the cue) until the take is in.
    // (Which save is newest is told by a count: `saving` read back is $state's proxy, never the object put in.)
    const mine = ++this.#stops;
    this.saving = { id, seconds: Math.max(0.1, (now - this.started - CUE) / 1000) };
    // Once the button has turned back another row can be recorded while this take is measured and written: only
    // this recording, and this save, are ended here, never a newer one.
    const end = () => {
      if (this.#take !== recording) return;
      this.#take = null;
      this.#end();
    };
    try {
      const blob = await recording.stop();
      end();
      if (this.#stopping?.recording === recording) this.#stopping = null;
      const take: Take = { by, at: Date.now(), seconds: Math.round(seconds * 10) / 10, text };
      // One save after another, in the order they were stopped: a row recorded again meanwhile is written after the
      // take before it, never under it.
      // A take deleted or put back (Undo) before its save is written is dropped, never written over it (KP-27).
      const dropped = () => (this.#gone.get(id) ?? 0) !== gone;
      const turn = this.#saves.then(async () => {
        if (dropped()) return false;
        const found = await study(blob);
        if (found) Object.assign(take, found.measured, { wave: found.wave });
        if (dropped()) return false;
        // The take this one replaces is read for Undo only now: after the recorder stopped (KP-45, the mic kept
        // recording through the read) and after the row's earlier saves (KP-46, Undo skipped a take still queued).
        const was = await this.hold(dir, id);
        if (dropped()) return false;
        await this.#keep(dir, id, blob, take);
        return { made: { take, sound: blob }, was };
      });
      this.#saves = turn.then(() => {}, () => {});
      return await turn;
    } finally {
      end();
      if (this.#stopping?.recording === recording) this.#stopping = null;
      if (this.#asked === recording) this.#asked = null;
      if (this.#stops === mine) this.saving = null;
    }
  }

  // A sound file used as a row's take (#228, board 85): copied in like a recording, measured for the clean-up and
  // heard for cuts on a word the same way, with its name kept. Throws `NotSound` when it can't be decoded. Resolves with
  // the take as written, in memory for Undo (KP-43): its bytes copied, as the picked file could change after; and the
  // take it replaced. False when the row's take was deleted or put back while the file waited its turn (KP-46).
  async useFile(dir: FileSystemDirectoryHandle, id: string, file: File, by: string, text: string): Promise<Made | false> {
    const gone = this.#gone.get(id) ?? 0;
    const dropped = () => (this.#gone.get(id) ?? 0) !== gone;
    let sound: Blob, samples: Float32Array;
    try {
      const bytes = await file.arrayBuffer();
      sound = new Blob([bytes], { type: file.type }); // copied before decoding, which empties `bytes`
      samples = await decoder(MEASURE_RATE)(bytes);
    } catch {
      throw new NotSound(file.name);
    }
    if (!samples.length) throw new NotSound(file.name);
    const take: Take = { by, at: Date.now(), seconds: Math.round((samples.length / MEASURE_RATE) * 10) / 10, text, file: file.name };
    const found = studied(samples);
    Object.assign(take, found.measured, { wave: found.wave });
    // After any recording still being written (KP-27): the file picked last is the row's take.
    const turn = this.#saves.then(async (): Promise<Made | false> => {
      if (dropped()) return false;
      const was = await this.hold(dir, id); // after the row's earlier saves (KP-46)
      if (dropped()) return false;
      await this.#keep(dir, id, sound, take);
      return { made: { take, sound }, was };
    });
    this.#saves = turn.then(() => {}, () => {});
    return await turn;
  }

  // Writes a new take's sound and note, and tells the others. Each file is tried again for a few seconds (a shared
  // folder can refuse a file someone has open, or one being synced); if it still won't go in, the take is kept here
  // and tried again every 10 s, so a recording is never lost to a busy folder (TakeKept).
  #kept = new Map<string, { dir: FileSystemDirectoryHandle; sound: Blob; take: Take }>();
  #retry: ReturnType<typeof setInterval> | undefined;
  async #keep(dir: FileSystemDirectoryHandle, id: string, sound: Blob, take: Take) {
    this.#forget(id); // a newer take for the row replaces one still waiting
    try {
      await this.#write(dir, id, sound, take);
    } catch (e) {
      this.#kept.set(id, { dir, sound, take });
      this.#retry ??= setInterval(() => void this.#again(), RETRY);
      throw e;
    }
  }

  async #write(dir: FileSystemDirectoryHandle, id: string, sound: Blob, take: Take, waits?: number[]) {
    const voice = await patiently(() => subdir(dir, FOLDER, true), waits).catch((e) => Promise.reject(new TakeKept('', e)));
    for (const [name, data] of [[`row-${id}.webm`, sound], [`row-${id}.json`, JSON.stringify(take)]] as const) {
      await patiently(() => writeFile(voice, name, data), waits).catch((e) => Promise.reject(new TakeKept(name, e)));
    }
    await announce(dir, 'take').catch(() => {}); // the take is in; others' full look finds it without the note
    this.takes = { ...this.takes, [id]: take };
    this.#sounds.set(id, { take, sound });
  }

  #forget(id: string) {
    if (!this.#kept.delete(id)) return;
    if (!this.#kept.size) this.#retry = void clearInterval(this.#retry);
  }

  #trying = false;
  #tried: Promise<void> = Promise.resolve(); // the retry running now, for `#settle`
  #again() {
    if (this.#trying) return this.#tried;
    return (this.#tried = this.#retryKept());
  }
  async #retryKept() {
    this.#trying = true;
    try {
      for (const [id, kept] of [...this.#kept]) {
        if (this.#kept.get(id) !== kept) continue;
        try {
          // Recorded again meanwhile, here or by someone else (LF-2c): the newer take stays.
          const there = await readText(await subdir(kept.dir, FOLDER, true), `row-${id}.json`).then(readTake).catch(() => null);
          if (there && there.at > kept.take.at) {
            this.#forget(id);
            continue;
          }
          await this.#write(kept.dir, id, kept.sound, kept.take, []);
        } catch {
          continue;
        }
        if (this.#kept.get(id) !== kept) continue; // recorded again meanwhile: that one is written instead
        this.#forget(id);
        this.onLate?.();
      }
    } finally {
      this.#trying = false;
    }
  }

  // Dismiss "Outdated" (AU-8): the line was edited to match what the take says, so its text becomes the line as it
  // reads now. Kept in the JSON, so everyone sees it, wpm counts the new words, and the next edit shows Outdated again.
  async current(dir: FileSystemDirectoryHandle, id: string, text: string) {
    const take = this.takes[id];
    if (!take) return;
    const next = { ...take, text };
    await this.#rewrite(dir, id, next);
  }

  // Cuts timed from the take (SB-8): the speech model hears these rows' takes, one at a time, and each take's words
  // are kept in its JSON, so it is heard once for everyone. A take recorded again meanwhile is left for next time.
  // After a failure (no download, no model) nothing more is tried until the script is opened again.
  hearing = $state(''); // the row whose take is being heard
  failed = $state(false);
  #queue: string[] = [];
  #held = false;
  hearAll(dir: FileSystemDirectoryHandle, ids: string[]) {
    this.#queue = ids.filter((id) => id !== this.hearing);
    if (!this.hearing && !this.failed) void this.#next(dir);
  }
  // PB-16: hearing is background work. It waits while the script plays or a take is recorded (a take being heard
  // finishes; the next isn't started) and goes on once that stops.
  wait(on: boolean, dir: FileSystemDirectoryHandle | null) {
    this.#held = on;
    if (!on && dir && !this.hearing && !this.failed) void this.#next(dir);
  }

  async #next(dir: FileSystemDirectoryHandle): Promise<void> {
    if (this.#held) return;
    const id = this.#queue.shift();
    if (!id) return;
    const take = this.takes[id];
    if (!take || take.words) return this.#next(dir);
    this.hearing = id;
    try {
      const words = await hear(await takeFile(dir, id));
      const now = this.takes[id];
      if (now && now.at === take.at) {
        const next = { ...now, words };
        await this.#rewrite(dir, id, next);
      }
    } catch {
      this.failed = true;
      this.#queue = [];
    } finally {
      this.hearing = '';
    }
    await this.#next(dir);
  }

  // Undo (UX-1, UX-2): a row's take as it is now, its sound read into memory so it can be written back after a delete
  // or a new take. Null when the row has none (or it can't be read). A take written here this visit is still in memory
  // (`#sounds`, told by its `at`): the file just written can be busy on a shared drive, and a failed read here made
  // Undo delete the new take with the old one already gone (KP-46's review). Reads are tried again for a few seconds.
  #sounds = new Map<string, Held>();
  async hold(dir: FileSystemDirectoryHandle, id: string): Promise<Held | null> {
    const take = this.takes[id];
    if (!take) return null;
    const known = this.#sounds.get(id);
    if (known && known.take.at === take.at) return { take, sound: known.sound };
    try {
      const file = await patiently(() => takeFile(dir, id));
      return { take, sound: new Blob([await file.arrayBuffer()], { type: file.type }) };
    } catch {
      return null;
    }
  }

  // A take's JSON written again (its new numbers, words or text): in the folder, then here.
  async #rewrite(dir: FileSystemDirectoryHandle, id: string, next: Take) {
    await writeFile(await subdir(dir, FOLDER), `row-${id}.json`, JSON.stringify(next));
    await announce(dir, 'take');
    this.takes = { ...this.takes, [id]: next };
  }

  // Writes a held take back as it was (Undo).
  async putBack(dir: FileSystemDirectoryHandle, id: string, held: Held) {
    await this.#settle(id);
    const voice = await subdir(dir, FOLDER, true);
    await writeFile(voice, `row-${id}.webm`, held.sound);
    await writeFile(voice, `row-${id}.json`, JSON.stringify(held.take));
    await announce(dir, 'take');
    this.takes = { ...this.takes, [id]: held.take };
    this.#sounds.set(id, held);
  }

  async remove(dir: FileSystemDirectoryHandle, id: string) {
    await this.#settle(id);
    const voice = await subdir(dir, FOLDER);
    for (const name of [`row-${id}.webm`, `row-${id}.json`]) await voice.removeEntry(name).catch(() => {});
    await announce(dir, 'take');
    const { [id]: _, ...rest } = this.takes;
    this.takes = rest;
    this.#sounds.delete(id);
  }

  // Before a row's take is deleted or put back: a stopped take not yet written for it is dropped, one being written
  // is waited for (then deleted or written over), and one kept for later is forgotten (KP-27).
  async #settle(id: string) {
    this.#gone.set(id, (this.#gone.get(id) ?? 0) + 1);
    this.#forget(id);
    await this.#saves;
    await this.#tried;
    this.#forget(id); // a save that failed meanwhile kept the take for later: dropped too
  }
}

