// Only the rows near the screen are in the page (CR-10, the user's pick after the slowed-laptop run). In a script of
// more than `window-from` rows (80), a row more than 1,500 px from the window is drawn as an empty box of the height
// it last had (180 px until it has been drawn once), with its `data-row` and `data-block`, so places, jumps and
// `reveal` still find it. One IntersectionObserver watches rows and boxes alike: a box coming near is drawn as its row,
// a row going far becomes a box, unless it holds the cursor or an open window. Code that needs a far row's fields
// (Find, a jump that puts the cursor in it, Ctrl+Z far away) calls `draw` first.
import { tick } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';
import { knob } from './knobs';

const NEAR = 1500;
const GUESS = 180;
const FIRST = 40; // rows drawn when a long script opens, before anything has been seen

const far = new SvelteSet<string>();
const heights = new Map<string, number>();
const asked = new Set<string>(); // drawn by `draw`: kept until it has come near once, or the jump would undo itself
const state = $state({ on: false });
let order: string[] = []; // a block's index → its row's id ('' for a section)
let watch: IntersectionObserver | null = null;

// The script's blocks, from Write, on opening and whenever they change. A new script starts with only its first rows.
export function rowsAre(ids: string[], fresh: boolean): void {
  order = ids;
  const count = ids.filter(Boolean).length;
  state.on = count > knob('window-from', 80);
  if (!fresh) return;
  far.clear();
  heights.clear();
  asked.clear();
  if (state.on) for (const id of ids.filter(Boolean).slice(FIRST)) far.add(id);
}

export const isFar = (id: string): boolean => state.on && far.has(id);
export const heightOf = (id: string): number => heights.get(id) ?? GUESS;

// Draws a row (by id) or a block (by index) now, if it is a box.
export async function draw(at: string | number): Promise<void> {
  const id = typeof at === 'number' ? order[at] : at;
  if (!id || !far.delete(id)) return;
  asked.add(id);
  setTimeout(() => asked.delete(id), 3000); // a jump that never got there lets go
  await tick();
}

// A row's cursor or open window keeps it drawn.
const held = (el: Element) => el.matches(':focus-within') || !!el.querySelector('[role="dialog"]');

function observer(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  return (watch ??= new IntersectionObserver(
    (seen) => {
      if (!state.on) return;
      for (const e of seen) {
        const id = (e.target as HTMLElement).dataset.row;
        if (!id) continue;
        if (e.isIntersecting) {
          far.delete(id);
          asked.delete(id);
        } else if (!far.has(id) && !asked.has(id) && !held(e.target)) {
          heights.set(id, (e.target as HTMLElement).offsetHeight);
          far.add(id);
        }
      }
    },
    { rootMargin: `${NEAR}px 0px` },
  ));
}

// `{@attach near}` on a row and on its box.
export function near(el: Element): () => void {
  const io = observer();
  io?.observe(el);
  return () => io?.unobserve(el);
}
