// Our own spell check (SP-1, the user's ask 2026-12-14: "I would rather use ours"): Harper in a worker
// (spell.worker.ts) checks the words of a field being typed in; the field underlines what it finds and a click on an
// underlined word offers fixes (screens/SpellMenu.svelte). Until the worker has answered once, and if it ever
// fails, the browser's own spell check stays on (`ready`), so a field is never left with none.
import { blank, blankMarkdown, SPELLING, USUAL, type Answer, type Ask, type Miss } from './spell';
import { readWords, addWord } from './words';
import { recall } from './remember';
import { watched } from './newversion';
import { who } from './who.svelte';

let worker: Worker | null = null;
let asked = 0;
const waiting = new Map<number, (misses: Miss[] | null) => void>();

function start(): Worker {
  const w = watched(new Worker(new URL('./spell.worker.ts', import.meta.url), { type: 'module' }));
  w.onmessage = (e: MessageEvent<Answer>) => {
    if (e.data.broken) spell.ready = false;
    else if (e.data.misses) spell.ready = true;
    waiting.get(e.data.id)?.(e.data.misses);
    waiting.delete(e.data.id);
  };
  w.onerror = () => {
    spell.ready = false;
    worker = null;
    for (const done of waiting.values()) done(null);
    waiting.clear();
  };
  return w;
}

class Spell {
  /** null until the worker first answers; false when it can't run (the browser's spell check then stays). */
  ready = $state<boolean | null>(null);
  /** The open script's own words (lib/words.ts), and the words Ignore was pressed on in this tab. */
  words = $state<string[]>([]);
  ignored = $state<string[]>([]);
  #dir: FileSystemDirectoryHandle | null = null;

  /** The script now open (null when none): its words are read. */
  async open(dir: FileSystemDirectoryHandle | null): Promise<void> {
    this.#dir = dir;
    this.words = [];
    if (!dir) return;
    const found = await readWords(dir).catch(() => []);
    if (this.#dir === dir) this.words = found;
  }

  /** Whether a word can be added to a script's words now. */
  get canAdd(): boolean {
    return !!this.#dir;
  }

  /** Adds `word` to the open script's words; false when the shared folder couldn't be written (it is taken back). */
  async add(word: string): Promise<boolean> {
    const dir = this.#dir;
    if (!dir) return false;
    this.words = [...this.words, word];
    try {
      await addWord(dir, word, who.me);
      return true;
    } catch {
      this.words = this.words.filter((w) => w !== word);
      return false;
    }
  }

  ignore(word: string): void {
    this.ignored = [...this.ignored, word];
  }

  /** The misspelled words in `text` (`markdown`: a Markdown box's, lib/spellbox.ts), or null when the check can't
   * run. Tests can stand in for Harper with `window.studioSpell`. */
  check(text: string, markdown = false): Promise<Miss[] | null> {
    const plain = (markdown ? blankMarkdown : blank)(text);
    const fake = (window as unknown as { studioSpell?: (text: string) => Miss[] }).studioSpell;
    const skip = new Set([...this.words, ...this.ignored].map((w) => w.toLowerCase()));
    const keep = (misses: Miss[] | null) => misses?.filter((m) => !skip.has(m.word.toLowerCase())) ?? null;
    if (fake) {
      this.ready = true;
      return Promise.resolve(keep(fake(plain)));
    }
    if (this.ready === false) return Promise.resolve(null);
    worker ??= start();
    const ask: Ask = { id: ++asked, text: plain, words: [...this.words], dialect: recall(SPELLING) || USUAL };
    return new Promise((done) => {
      waiting.set(ask.id, (misses) => done(keep(misses)));
      worker!.postMessage(ask);
    });
  }
}

export const spell = new Spell();
