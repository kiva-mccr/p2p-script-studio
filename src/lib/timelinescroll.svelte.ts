// The timeline's tracks sideways (RL-3, out of Timeline.svelte): the box round the part in view, the strip that is
// their scroll bar with ◀ ▶, and the follow that keeps the playhead in view while playing. See timelinescroll.svelte.md.
import { untrack } from 'svelte';
import type { TimeBlock } from './timeline';

export const EDGE = 40; // px from the box's sides where the tracks scroll (the follow, a dragged playhead)
const OWN = 5000;
const SETTLE = 300;

// What it reads of the Timeline, as getters (each followed on its own): the seconds the tracks stand for, the blocks,
// the playhead and its block, a dragged time, whether the drawer is folded or sound is playing.
type Tracks = {
  span: number; blocks: TimeBlock[]; headTime: number; now: TimeBlock | undefined; drag: number | null; hidden: boolean;
  playing: boolean; onShow?: (id: string) => void;
};

export class TracksScroll {
  #at: Tracks;
  box: HTMLElement | undefined; // .scroll, while open
  // Issue #245 (board 80): open, the strip shows a box around the part in view, in % of the whole; kept up to date as
  // the tracks scroll, zoom (they change width) or the window resizes.
  view = $state({ left: 0, width: 100 });
  viewKnown = $state(false); // the tracks have been measured: till then `view` says everything is in view
  // While playing, the tracks scroll on their own to keep the playhead in view, a page at a time (#207), unless you
  // scrolled them yourself in the last few seconds: a wheel, a touch, or the strip under them (#336) (not a scroll
  // event, which focusing the dot or the tracks' own scrolling also send).
  // A wheel can scroll the box before its event reaches the page (the browser scrolls first, off the page's thread):
  // a scroll the follow didn't make waits `SETTLE` ms, so the follow never pulls back a hand scroll whose wheel is late.
  #ownAt = -Infinity;
  #lastLeft = 0; // where the tracks were scrolled when the follow last looked
  #movedAt = -Infinity; // when the follow last found them somewhere else
  #settling = 0;
  #held: number | null = null; // where in the box the strip was held, in % of the whole, while dragging

  // Made while the Timeline is being set up: its effect ends with it.
  constructor(at: Tracks) {
    this.#at = at;
    $effect(() => {
      void [at.headTime, at.now, at.drag, at.hidden];
      untrack(() => this.#follow());
      return () => clearTimeout(this.#settling);
    });
  }

  inView = (node: HTMLElement) => {
    // The tracks' own width, never the box's scrollWidth: a block's hover text near the end can hang past the tracks
    // for a moment, and the strip kept that width (◀ ▶ on) until a scroll or a resize (KP-40).
    const see = () => {
      const w = (node.firstElementChild as HTMLElement | null)?.offsetWidth || node.scrollWidth || 1;
      this.view = { left: Math.min((node.scrollLeft / w) * 100, 100), width: Math.min(100, (node.clientWidth / w) * 100) };
      this.viewKnown = true;
    };
    const seen = new ResizeObserver(see);
    seen.observe(node);
    if (node.firstElementChild) seen.observe(node.firstElementChild);
    node.addEventListener('scroll', see, { passive: true }); // the observer's first call measures (RL-3a, screens.md)
    return { destroy: () => (seen.disconnect(), node.removeEventListener('scroll', see)) };
  };

  scrollTo = (left: number) => this.box && (this.box.scrollLeft = left);
  tracksBox = (node: HTMLElement) => {
    this.box = node;
    const own = () => (this.#ownAt = performance.now());
    const kinds = ['wheel', 'touchmove'];
    kinds.forEach((k) => node.addEventListener(k, own, { passive: true }));
    // Folded mid-press, the strip goes before its let-go (RL-3a): the press goes with it.
    return { destroy: () => (kinds.forEach((k) => node.removeEventListener(k, own)), (this.box = undefined), (this.#held = null)) };
  };

  #follow() {
    clearTimeout(this.#settling);
    const { now, drag, hidden, headTime, span } = this.#at, box = this.box;
    if (!now || drag !== null || hidden || !box) return;
    const t = performance.now();
    if (t - this.#ownAt < OWN) return;
    if (box.scrollLeft !== this.#lastLeft) (this.#lastLeft = box.scrollLeft), (this.#movedAt = t);
    if (t - this.#movedAt < SETTLE) return void (this.#settling = window.setTimeout(() => this.#follow(), SETTLE - (t - this.#movedAt)));
    const at = ((span ? (headTime / span) * 100 : 0) / 100) * box.firstElementChild!.clientWidth;
    if (at < box.scrollLeft || at > box.scrollLeft + box.clientWidth - EDGE) this.scrollTo(at - EDGE), (this.#lastLeft = box.scrollLeft);
  }

  // Issue #336 (board 92): open, the strip is the tracks' scroll bar, under them, with ◀ ▶ at its ends (the browser's
  // own bar is hidden). A press on it puts the box there (a press inside the box drags it from where it was held);
  // letting go, or ◀ ▶, brings the row in the middle of the view into the script's view too (not while playing:
  // Play moves the page itself).
  #slideTo(left: number) {
    if (this.box) (this.#ownAt = performance.now()), (this.box.scrollLeft = (left / 100) * this.box.scrollWidth);
  }
  #pointAt(e: PointerEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * 100;
  }
  press = (e: PointerEvent) => {
    if (!this.box || e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const at = this.#pointAt(e), view = this.view;
    this.#held = at >= view.left && at <= view.left + view.width ? at - view.left : view.width / 2;
    this.#slideTo(at - this.#held);
  };
  slideMove = (e: PointerEvent) => this.#held !== null && this.#slideTo(this.#pointAt(e) - this.#held);
  letGo = () => {
    if (this.#held === null) return;
    this.#held = null;
    this.#showMiddle();
  };
  #showMiddle() {
    const box = this.box, { playing, span, blocks, onShow } = this.#at;
    if (!box || playing) return;
    const t = ((box.scrollLeft + box.clientWidth / 2) / (box.scrollWidth || 1)) * span;
    const b = blocks.findLast((x) => x.start <= t) ?? blocks[0];
    if (b) onShow?.(b.kind === 'row' ? b.id : b.after);
  }
  // ◀ ▶ (and ← → on the strip) move half the view; Home and End go to the ends.
  step = (by: number) => {
    if (!this.box) return;
    this.#ownAt = performance.now();
    this.box.scrollLeft += by * this.box.clientWidth;
    this.#showMiddle();
  };
  stripKey = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -0.5, ArrowRight: 0.5, Home: -Infinity, End: Infinity }[e.key];
    if (by === undefined || !this.box) return;
    e.preventDefault();
    if (Math.abs(by) === Infinity) this.#slideTo(by < 0 ? 0 : 100), this.#showMiddle();
    else this.step(by);
  };
}
