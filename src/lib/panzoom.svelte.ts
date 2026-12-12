// History's timeline moves like a map (Kiva, 2026-12-11, mock-up https://claude.ai/artifact/SNefW8gii6byhDt9nuG8FW,
// take 2 with option C): a drag on its empty space moves it any way, the wheel or a trackpad's pinch zooms smoothly
// round the pointer, and − + Fit glide. The gestures are d3-zoom's; what it gives is a transform (`t`) that the
// timeline draws with: places spread by `t.k`, dots and text grow only by `grows(t.k)`. See panzoom.svelte.md.

import { untrack } from 'svelte';
import { zoom, zoomIdentity, type D3ZoomEvent, type ZoomBehavior } from 'd3-zoom';
import { select } from 'd3-selection';
import 'd3-transition'; // gives a selection its `transition()`, for − + Fit
import { PASS, pageWheels } from './wheelzoom';

export const ZOOM_MOST = 8;
const SHOW = 'show'; // the glide to a dot reached with the keyboard
const GROWN = 2; // dots and text at the most zoom: twice their size (Kiva's pick, 2026-12-11)

// How much dots and text grow at zoom k: 1 at 1, GROWN at ZOOM_MOST, gently in between (k to the power ⅓).
export const grows = (k: number) => Math.pow(k, Math.log(GROWN) / Math.log(ZOOM_MOST));

// Whether an event starts a move or a zoom. A drag never starts on `still` (dots, names, buttons: they keep their
// own clicks and drags), though the wheel zooms over them; never a right or middle button, and a Ctrl-press only for
// the wheel (a pinch), as d3-zoom's own filter.
export function moves(e: Pick<MouseEvent, 'type' | 'button' | 'ctrlKey'> & { target: unknown }, still: string): boolean {
  if (e.type !== 'wheel' && (e.target as Partial<Element> | null)?.closest?.(still)) return false;
  return (!e.ctrlKey || e.type === 'wheel') && !e.button;
}

export class PanZoom {
  t = $state({ k: 1, x: 0, y: 0 });
  #zoom: ZoomBehavior<HTMLElement, unknown>;
  #view?: HTMLElement;
  #passing = () => false;
  #rest = $state(0); // y at Fit: a drawing lower than the box sits in its middle

  // `still`: what a drag or a wheel never starts on (a CSS selector).
  constructor(still: string) {
    this.#zoom = zoom<HTMLElement, unknown>()
      .scaleExtent([1, ZOOM_MOST])
      .filter((e: MouseEvent) => moves(e, still) && !(e.type === 'wheel' && this.#passing()))
      .on('start', (e: D3ZoomEvent<HTMLElement, unknown>) => e.sourceEvent && this.#view && select(this.#view).interrupt(SHOW))
      .on('zoom', (e: D3ZoomEvent<HTMLElement, unknown>) => {
        const { k, x, y } = e.transform;
        if (k !== this.t.k || x !== this.t.x || y !== this.t.y) this.t = { k, x, y };
      });
  }

  // `{@attach pan.attach}` on the box that is looked through.
  attach = (view: HTMLElement) => {
    this.#view = view;
    const page = pageWheels(view);
    // A wheel that was scrolling the page carries on through the timeline until it pauses (as lib/wheelzoom.ts).
    this.#passing = () => {
      const now = performance.now();
      return now - page.at < PASS && ((page.at = now), true);
    };
    // A pinch at the end of the zoom never zooms the whole page instead (d3-zoom lets an unchanged wheel go).
    const pinch = (e: WheelEvent) => e.ctrlKey && e.preventDefault();
    view.addEventListener('wheel', pinch, { passive: false });
    select(view).call(this.#zoom).on('dblclick.zoom', null); // a double-click renames a branch
    return () => {
      page.destroy();
      view.removeEventListener('wheel', pinch);
      select(view).on('.zoom', null);
      this.#view = undefined;
    };
  };

  // The box looked through is `w` × `h`, the drawing `dw` × `dh`: never moved out of sight, and while it is
  // smaller than the box it sits in the middle (d3-zoom's own rule; the room above and below is for zooming into).
  size(w: number, h: number, dw: number, dh: number) {
    if (!this.#view || !w || !h) return;
    this.#zoom.extent([[0, 0], [w, h]]).translateExtent([[0, 0], [dw, dh]]);
    this.#rest = Math.max(h - dh, 0) / 2;
    // Untracked: the zoom it sets reads `t`, and an effect that called this would then run again on every move,
    // stopping − + Fit's glide on its first frame.
    untrack(() => select(this.#view!).call(this.#zoom.translateBy, 0, 0));
  }

  // − and + (a factor round the middle) and Fit glide there; at once when the computer asks for less motion.
  by(f: number) {
    if (this.#view) select(this.#view).transition().duration(glide()).call(this.#zoom.scaleBy, f);
  }
  // Fit goes to where d3-zoom's limits put k 1 (its `transform` isn't held to them, so the middle is given).
  fit() {
    if (this.#view) select(this.#view).transition().duration(glide()).call(this.#zoom.transform, zoomIdentity.translate(0, this.#rest));
  }
  // Something reached with the keyboard (a dot, a name) out of the box is glided to its middle, the zoom kept (KP-15):
  // the box clips, so the browser can't scroll to it. At once when the computer asks for less motion. Not
  // `translateTo` in a transition: d3-zoom's glide (`interpolateZoom`) zooms out and back in on the way.
  show(el: Element, room = 8) {
    const view = this.#view;
    if (!view) return;
    const v = view.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (r.left >= v.left + room && r.right <= v.right - room && r.top >= v.top + room && r.bottom <= v.bottom - room) return;
    // Its middle in the drawing: back from the box's inside edge by the move, then by the zoom (as the base drag).
    const { k, x, y } = this.t;
    const [px, py] = [(r.left + r.width / 2 - v.left - view.clientLeft - x) / k, (r.top + r.height / 2 - v.top - view.clientTop - y) / k];
    const [w, h] = [view.clientWidth, view.clientHeight];
    const to = this.#zoom.constrain()(zoomIdentity.translate(w / 2 - k * px, h / 2 - k * py).scale(k), [[0, 0], [w, h]], this.#zoom.translateExtent());
    const place = (s: number) => zoomIdentity.translate(x + (to.x - x) * s, y + (to.y - y) * s).scale(k);
    const at = select(view);
    // Its own name: each step's `transform` interrupts the unnamed transition. A wheel or drag stops it (`start`).
    if (!glide()) at.interrupt(SHOW).call(this.#zoom.transform, to);
    else at.transition(SHOW).duration(glide()).tween(SHOW, () => (s: number) => this.#zoom.transform(at, place(s)));
  }
  get fitted() {
    return this.t.k === 1 && this.t.x === 0 && Math.abs(this.t.y - this.#rest) < 0.5;
  }
}

const glide = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 250);
