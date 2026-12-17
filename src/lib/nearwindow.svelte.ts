// Only the things near the screen are in the page: the script's rows (lib/rowwindow.svelte.ts, CR-10) and the comment
// cards (lib/cardwindow.svelte.ts, AR-1b) share this one window. A thing far from the view is drawn as an empty box of
// the height it last had (a guess until it has been drawn once). One IntersectionObserver watches things and boxes
// alike: a box coming near is drawn, a thing going far becomes a box, unless it is in use (`held`). Code that needs a
// far thing's own elements calls `draw` first.
import { flushSync, tick } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';

// Speed-aware drawing (the user, 2026-12-09: "make the load be speed dependent… predicts where it is going and where
// it needs to prune and how quickly"). The observer only queues: things coming near wait in `coming`, things going
// far in `going`. A frame pump then draws while the view is slow (fast flings leave boxes), the ones ahead of the
// scroll first, within a few milliseconds a frame, and makes things a box only once they have been far for a moment,
// so a scroll back finds them still drawn.
const FAST = 2.5; // px a millisecond: faster than this, nothing new is drawn
const BUDGET = 6; // ms of drawing a frame
const LINGER = 800; // ms a thing stays drawn after going far

type Options = {
  attr: string; // the `data-` name carrying a thing's id, on the thing and on its box
  near: number; // px from the view within which things are drawn
  guess: number; // px: a box's height until its thing has been drawn once
  first: number; // drawn at the start, before anything has been seen
  inBox?: boolean; // they scroll in a box of their own (the nearest one that scrolls) rather than with the page
  held?: (el: Element) => boolean; // in use: never made a box
};

// The cursor inside, or an open window, keeps a thing drawn.
const inUse = (el: Element) => el.matches(':focus-within') || !!el.querySelector('[role="dialog"]');

function scrollBox(el: Element): Element | null {
  for (let at = el.parentElement; at; at = at.parentElement) if (/auto|scroll/.test(getComputedStyle(at).overflowY)) return at;
  return null;
}

export class NearWindow {
  #far = new SvelteSet<string>();
  #heights = new Map<string, number>();
  #asked = new Set<string>(); // drawn by `draw`: kept until it has come near once, or the jump would undo itself
  #known = new Set<string>();
  #on = $state(false);
  #order: string[] = []; // an index → the id there ('' for what is always drawn)
  #watch: IntersectionObserver | null = null;
  #root: Element | null = null;
  #watched = 0;
  #coming = new Map<string, Element>();
  #going = new Map<string, { el: Element; since: number }>();
  #pumping = false;
  #last = 0;
  #lastAt = 0;
  #speed = 0;
  #ahead = 1;
  #paused = false;

  constructor(private readonly o: Options) {}

  /** The whole list, in order, when it is shown afresh (`fresh`) or changes: on when it is longer than `from`. A
   *  fresh list starts with only its first ones drawn. */
  are(ids: string[], from: number, fresh: boolean): void {
    this.#order = ids;
    const real = ids.filter(Boolean);
    this.#on = real.length > from;
    if (!fresh) return;
    this.#far.clear();
    this.#heights.clear();
    this.#asked.clear();
    this.#coming.clear();
    this.#going.clear();
    this.#known = new Set(real);
    if (this.#on) for (const id of real.slice(this.o.first)) this.#far.add(id);
  }

  /** A list that fills and changes while shown (the comment cards): one not seen before starts as a box unless it is
   *  among the first, and one that left is forgotten. */
  know(ids: string[], from: number): void {
    this.#order = ids;
    this.#on = ids.length > from;
    const now = new Set(ids);
    for (const id of this.#known) if (!now.has(id)) this.#known.delete(id), this.#far.delete(id), this.#heights.delete(id);
    ids.forEach((id, i) => {
      if (this.#known.has(id)) return;
      this.#known.add(id);
      if (i >= this.o.first) this.#far.add(id);
    });
  }

  /** Put aside (TS-1: Write, while another tab is shown, its elements out of the page): what the observer says
   *  then is about the page leaving, not the view moving, so it is ignored, and every thing keeps its state. */
  pause = (on: boolean): void => {
    this.#paused = on;
    if (on) this.#coming.clear(), this.#going.clear();
  };

  isFar = (id: string): boolean => this.#on && this.#far.has(id);
  /** Things near the view still waiting to be drawn: the page above or below may yet grow or shrink. */
  drawing = (): boolean => this.#on && !this.#paused && [...this.#coming.keys()].some((id) => this.#far.has(id));
  heightOf = (id: string): number => this.#heights.get(id) ?? this.o.guess;

  /** Draws one (by id, or by its index in the list) now, if it is a box. */
  draw = async (at: string | number): Promise<void> => {
    const id = typeof at === 'number' ? this.#order[at] : at;
    if (!id || !this.#far.delete(id)) return;
    this.#asked.add(id);
    setTimeout(() => this.#asked.delete(id), 3000); // a jump that never got there lets go
    await tick();
  };

  /** `{@attach w.near}` on a thing and on its box. */
  near = (el: Element): (() => void) => {
    const io = this.#observer(el);
    io?.observe(el);
    this.#watched++;
    return () => {
      io?.unobserve(el);
      if (--this.#watched === 0) this.#stop();
    };
  };

  #place = () => (this.#root ? this.#root.scrollTop : scrollY);
  #view = () => (this.#root ? this.#root.clientHeight : innerHeight);

  #moved = () => {
    const now = performance.now(), y = this.#place();
    if (y !== this.#last) this.#ahead = Math.sign(y - this.#last);
    const dy = Math.abs(y - this.#last);
    // A jump (a place kept, one brought, Home or End) moves more than a view at once: it lands, so draw there.
    this.#speed = dy > this.#view() || now - this.#lastAt >= 200 ? 0 : dy / Math.max(1, now - this.#lastAt);
    this.#last = y;
    this.#lastAt = now;
    this.#pump();
  };

  // How soon one coming near should be drawn: those in view, then ahead of the scroll, then behind it.
  #urgency(el: Element): number {
    const r = el.getBoundingClientRect(), from = this.#root?.getBoundingClientRect().top ?? 0, view = this.#view();
    const top = r.top - from, bottom = r.bottom - from;
    if (bottom > 0 && top < view) return 0;
    const off = top >= view ? top - view : -bottom; // px past the view's edge
    return (top >= view ? this.#ahead > 0 : this.#ahead < 0) ? off : off * 3;
  }

  #frame = () => {
    this.#pumping = false;
    if (!this.#on || this.#paused) return void (this.#coming.clear(), this.#going.clear());
    const now = performance.now();
    if (now - this.#lastAt > 120) this.#speed = 0;
    // Far long enough, and not in use: a box.
    for (const [id, { el, since }] of this.#going) {
      if (now - since < LINGER) continue;
      this.#going.delete(id);
      if (!el.isConnected || this.#far.has(id) || this.#asked.has(id) || (this.o.held ?? inUse)(el)) continue;
      this.#heights.set(id, (el as HTMLElement).offsetHeight);
      this.#far.add(id);
    }
    if (this.#coming.size && this.#speed <= FAST) {
      const queue = [...this.#coming].filter(([id, el]) => el.isConnected && this.#far.has(id)).map(([id, el]) => ({ id, at: this.#urgency(el) }));
      queue.sort((a, b) => a.at - b.at);
      const start = performance.now();
      for (const { id } of queue) {
        if (performance.now() - start > BUDGET) break;
        this.#coming.delete(id);
        this.#far.delete(id);
        flushSync();
      }
      for (const id of this.#coming.keys()) if (!this.#far.has(id)) this.#coming.delete(id);
    }
    if (this.#coming.size || this.#going.size) this.#pump();
  };

  #pump() {
    if (this.#pumping || typeof requestAnimationFrame === 'undefined') return;
    this.#pumping = true;
    requestAnimationFrame(this.#frame);
  }

  #observer(el: Element): IntersectionObserver | null {
    if (typeof IntersectionObserver === 'undefined') return null;
    if (this.#watch) return this.#watch;
    this.#root = this.o.inBox ? scrollBox(el) : null;
    (this.#root ?? window).addEventListener('scroll', this.#moved, { passive: true });
    return (this.#watch = new IntersectionObserver(
      (seen) => {
        if (!this.#on || this.#paused) return;
        for (const e of seen) {
          const id = (e.target as HTMLElement).dataset[this.o.attr];
          if (!id) continue;
          if (e.isIntersecting) {
            this.#going.delete(id);
            this.#asked.delete(id);
            if (this.#far.has(id)) this.#coming.set(id, e.target);
          } else {
            this.#coming.delete(id);
            if (!this.#far.has(id) && !this.#going.has(id)) this.#going.set(id, { el: e.target, since: performance.now() });
          }
        }
        this.#pump();
      },
      { root: this.#root, rootMargin: `${this.o.near}px 0px` },
    ));
  }

  // Nothing left to watch (the list's screen is gone): the next one shown may scroll in another box.
  #stop() {
    this.#watch?.disconnect();
    (this.#root ?? window).removeEventListener('scroll', this.#moved);
    this.#watch = null;
    this.#root = null;
  }
}
