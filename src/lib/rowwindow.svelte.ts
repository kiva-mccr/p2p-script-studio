// Only the rows near the screen are in the page (CR-10, the user's pick after the slowed-laptop run). In a script of
// more than `window-from` rows (80), a row more than 1,500 px from the window is drawn as an empty box of the height
// it last had (180 px until it has been drawn once), with its `data-row` and `data-block`, so places, jumps and
// `reveal` still find it. One IntersectionObserver watches rows and boxes alike: a box coming near is drawn as its row,
// a row going far becomes a box, unless it holds the cursor or an open window. Code that needs a far row's fields
// (Find, a jump that puts the cursor in it, Ctrl+Z far away) calls `draw` first.
import { flushSync, tick } from 'svelte';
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

// The script's blocks, from the screen showing them (Write or Review), on opening and whenever they change. A new script starts with only its first rows.
export function rowsAre(ids: string[], fresh: boolean): void {
  order = ids;
  const count = ids.filter(Boolean).length;
  state.on = count > knob('window-from', 80);
  if (!fresh) return;
  far.clear();
  heights.clear();
  asked.clear();
  coming.clear();
  going.clear();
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

// Speed-aware drawing (the user, 2026-12-09: "make the load be speed dependent… predicts where it is going and where
// it needs to prune and how quickly"). The observer only queues: rows coming near wait in `coming`, rows going far in
// `going`. A frame pump then draws while the page is slow (fast flings leave boxes), the rows ahead of the scroll
// first, within a few milliseconds a frame, and makes rows a box only once they have been far for a moment, so a
// scroll back finds them still drawn.
const FAST = 2.5; // px a millisecond: faster than this, nothing new is drawn
const BUDGET = 6; // ms of drawing a frame
const LINGER = 800; // ms a row stays drawn after going far
const coming = new Map<string, Element>();
const going = new Map<string, { el: Element; since: number }>();
let pumping = false;
let lastY = 0, lastAt = 0, speed = 0, ahead = 1;

function moved() {
  const now = performance.now(), y = scrollY;
  if (y !== lastY) ahead = Math.sign(y - lastY);
  const dy = Math.abs(y - lastY);
  // A jump (a place kept, a row brought, Home or End) moves more than a window at once: it lands, so draw there.
  speed = dy > innerHeight || now - lastAt >= 200 ? 0 : dy / Math.max(1, now - lastAt);
  lastY = y;
  lastAt = now;
  pump();
}

// How soon a row coming near should be drawn: those on screen, then ahead of the scroll, then behind it.
function urgency(el: Element): number {
  const r = el.getBoundingClientRect();
  if (r.bottom > 0 && r.top < innerHeight) return 0;
  const off = r.top >= innerHeight ? r.top - innerHeight : -r.bottom; // px past the window's edge
  return (r.top >= innerHeight ? ahead > 0 : ahead < 0) ? off : off * 3;
}

function frame() {
  pumping = false;
  if (!state.on) return void (coming.clear(), going.clear());
  const now = performance.now();
  const still = now - lastAt > 120;
  if (still) speed = 0;
  // Far long enough, and not in use: a box.
  for (const [id, { el, since }] of going) {
    if (now - since < LINGER) continue;
    going.delete(id);
    if (!el.isConnected || far.has(id) || asked.has(id) || held(el)) continue;
    heights.set(id, (el as HTMLElement).offsetHeight);
    far.add(id);
  }
  if (coming.size && speed <= FAST) {
    const queue = [...coming].filter(([id, el]) => el.isConnected && far.has(id)).map(([id, el]) => ({ id, at: urgency(el) }));
    queue.sort((a, b) => a.at - b.at);
    const start = performance.now();
    for (const { id } of queue) {
      if (performance.now() - start > BUDGET) break;
      coming.delete(id);
      far.delete(id);
      flushSync();
    }
    for (const id of coming.keys()) if (!far.has(id)) coming.delete(id);
  }
  if (coming.size || going.size) pump();
}

function pump() {
  if (pumping || typeof requestAnimationFrame === 'undefined') return;
  pumping = true;
  requestAnimationFrame(frame);
}

function observer(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  if (!watch) addEventListener('scroll', moved, { passive: true });
  return (watch ??= new IntersectionObserver(
    (seen) => {
      if (!state.on) return;
      for (const e of seen) {
        const id = (e.target as HTMLElement).dataset.row;
        if (!id) continue;
        if (e.isIntersecting) {
          going.delete(id);
          asked.delete(id);
          if (far.has(id)) coming.set(id, e.target);
        } else {
          coming.delete(id);
          if (!far.has(id) && !going.has(id)) going.set(id, { el: e.target, since: performance.now() });
        }
      }
      pump();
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
