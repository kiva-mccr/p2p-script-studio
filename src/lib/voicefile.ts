// The page's side of the voice-over's worker (voicefile.worker.ts): each take's sound is moved to it once, as it is
// decoded, and a change of setting sends only the order of the rows. Before, every change copied all the sound (about
// 250 MB for 300 takes) to a new worker on the page's thread: 0.4 to 0.7 s of freeze each time.
import { sense } from './sense';
import type { Clip } from './voiceexport';
import { watched } from './newversion';

type Order = { row: number; length: number; silent?: boolean }[];
export type Ask = { kind: 'take'; row: number; samples: Float32Array } | { kind: Kind; id: number; order: Order; rate: number; gap: number };
export type Answer = { kind: Kind; id: number; file?: Blob; error?: string };
type Kind = 'wav' | 'mp3';
type Waiting = { id: number; resolve: (file: Blob | null) => void; reject: (error: unknown) => void };

export class VoiceFile {
  #worker = watched(new Worker(new URL('./voicefile.worker.ts', import.meta.url), { type: 'module' }));
  #id = 0;
  #waiting: Record<Kind, Waiting | null> = { wav: null, mp3: null }; // one of each kind at a time

  constructor(onError: (error: unknown) => void) {
    this.#worker.onmessage = (e: MessageEvent<Answer>) => {
      const { kind, id, file, error } = e.data;
      const waiting = this.#waiting[kind];
      if (waiting?.id !== id) return;
      this.#waiting[kind] = null;
      if (error) waiting.reject(new Error(error));
      else waiting.resolve(file ?? null);
    };
    this.#worker.onerror = (e) => onError(e.error ?? new Error(e.message));
  }

  // Moves a take's sound to the worker: the page keeps none of it.
  take(row: number, samples: Float32Array) {
    this.#worker.postMessage({ kind: 'take', row, samples } satisfies Ask, [samples.buffer]);
  }

  // The lined-up rows as a .wav or an .mp3; null for one asked before a newer one of the same kind.
  make(kind: Kind, lined: Clip[], rate: number, gap: number): Promise<Blob | null> {
    this.#waiting[kind]?.resolve(null);
    const id = ++this.#id;
    const order = lined.map(({ row, length, silent }) => ({ row, length, silent }));
    this.#worker.postMessage({ kind, id, order, rate, gap } satisfies Ask);
    const made = new Promise<Blob | null>((resolve, reject) => (this.#waiting[kind] = { id, resolve, reject }));
    return sense(`build: ${kind}`, () => made, () => ({ clips: lined.length })); // the sensors run on the page only
  }

  stop() {
    this.#worker.terminate();
  }
}
