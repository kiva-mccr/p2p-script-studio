// Words lit as they're spoken (AU-14, mock-up agreed by the user, option B): while the script plays, the word being
// said in the playing row's dialogue gets a light blue tint, with the browser's highlights (CSS.highlights, as the
// comments' quotes). Only from the times the speech model heard in the take (`Take.words`, kept with the take, so
// nothing is worked out while playing); a take not heard yet lights nothing (the user: "Do not light by estimate").
import type { Player } from './play.svelte';
import { span } from './cleanup.svelte';
import { dialogueWords, matchHeard, plain } from './timeline';
import type { Take } from './voice.svelte';

export type Note = { text: string; help: boolean; busy?: boolean };

// The grey line under a take (AU-14): timed from it (help text), being timed, or why its words aren't lit. Nothing
// while it waits its turn to be heard, or in Review (only Write hears takes).
export function timingNote(take: Take, id: string, voice: { hearing: string; failed: boolean }): Note | null {
  if (take.words) return take.words.length ? { text: 'Words timed from the take', help: true } : null;
  if (voice.hearing === id) return { text: 'Timing the words…', help: false, busy: true };
  if (voice.failed) return { text: `Words aren't lit: the speech model couldn't be used.${__SEALED__ ? ' Add the speech models in Settings.' : ''}`, help: false };
  return null;
}

// The dialogue's words the model heard: which word (its place in the dialogue), and when it is said, in seconds from
// where the take starts playing (after the crop). A word ends where the model says it ends; a take heard before
// AU-14 has no ends, so a word lasts until the next heard word starts.
type Spoken = { i: number; start: number; end: number }[];

export function spokenTimes(dialogue: string, take: Take): Spoken {
  const heard = take.words;
  if (!heard?.length) return [];
  const { from, seconds } = span(take);
  const out: Spoken = [];
  matchHeard(dialogueWords(dialogue), heard).forEach((j, i) => {
    if (j === null) return;
    const end = heard[j][2] ?? heard[j + 1]?.[1] ?? from + seconds;
    out.push({ i, start: heard[j][1] - from, end: end - from });
  });
  return out;
}

// The word said at `t` seconds into the take (its place in the dialogue), or -1 between words and in pauses.
export function spokenAt(times: Spoken, t: number): number {
  for (const w of times) if (t >= w.start && t < w.end) return w.i;
  return -1;
}

// The `i`-th word of the dialogue in its drawn cell: the same word (by its letters) as often seen before it, so bold,
// links and other marks in between don't matter. Only its letters and digits, not the comma or full stop after it.
function wordRange(cell: HTMLElement, dialogue: string, i: number): Range | null {
  const said = dialogueWords(dialogue).map(plain);
  const want = said[i];
  if (!want) return null;
  let seen = said.slice(0, i).filter((w) => w === want).length;
  // A citation's mark (`<sup class="cite">`, AP-8) is drawn against the word ("factory¹"): left out, as it isn't said.
  const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement?.closest('.cite') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes: Text[] = [];
  let text = '';
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text), (text += (n as Text).data);
  for (const m of text.matchAll(/\S+/g)) {
    if (plain(m[0]) !== want || seen--) continue;
    const inner = m[0].match(/[\p{L}\p{N}].*[\p{L}\p{N}]|[\p{L}\p{N}]/u)!;
    const at = m.index! + inner.index!;
    return rangeOver(nodes, at, at + inner[0].length);
  }
  return null;
}

function rangeOver(nodes: Text[], from: number, to: number): Range {
  const range = document.createRange();
  let before = 0;
  for (const node of nodes) {
    const after = before + node.data.length;
    if (from >= before && from < after) range.setStart(node, from - before);
    if (to > before && to <= after) {
      range.setEnd(node, to - before);
      break;
    }
    before = after;
  }
  return range;
}

// Lights the word while the player plays: looked at every frame, so the light keeps up with the sound rather than
// the player's 100 ms clock. `cell` finds a row's drawn dialogue (Write's and Review's differ).
export class SpokenMark {
  #frame = 0;
  #lit = ''; // "row word" lit now, so an unchanged word isn't marked again every frame
  #range: Range | null = null;
  #times = new Map<string, { key: string; times: Spoken }>(); // by row, worked out once for a take and its dialogue
  #player: () => Player;
  #takes: () => Record<string, Take>;
  #dialogue: (id: string) => string;
  #cell: (id: string) => HTMLElement | null;

  constructor(player: () => Player, takes: () => Record<string, Take>, dialogue: (id: string) => string, cell: (id: string) => HTMLElement | null) {
    [this.#player, this.#takes, this.#dialogue, this.#cell] = [player, takes, dialogue, cell];
  }

  run() {
    if (!this.#frame) this.#frame = requestAnimationFrame(() => this.#look());
  }

  stop() {
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    this.#clear();
  }

  #look() {
    this.#frame = requestAnimationFrame(() => this.#look());
    const player = this.#player();
    const step = player.steps[player.i];
    const take = step?.take ? this.#takes()[step.id] : undefined;
    if (!take?.words) return this.#clear();
    const dialogue = this.#dialogue(step.id);
    const key = `${step.id} ${take.at} ${dialogue}`;
    let times = this.#times.get(step.id)?.key === key ? this.#times.get(step.id)!.times : null;
    if (!times) this.#times.set(step.id, { key, times: (times = spokenTimes(dialogue, take)) });
    const i = spokenAt(times, player.now);
    const cell = i < 0 ? null : this.#cell(step.id);
    const lit = `${step.id} ${i}`;
    if (!cell) return this.#clear();
    // The same word, still in the page (typing elsewhere can draw the row's text again).
    if (lit === this.#lit && this.#range?.startContainer.isConnected) return;
    const range = wordRange(cell, dialogue, i);
    if (!range) return this.#clear();
    const mark = new Highlight(range);
    mark.priority = 1; // over a comment's yellow
    CSS.highlights.set('spoken', mark);
    [this.#lit, this.#range] = [lit, range];
  }

  #clear() {
    if (!this.#lit) return;
    [this.#lit, this.#range] = ['', null];
    CSS.highlights.delete('spoken');
  }
}
