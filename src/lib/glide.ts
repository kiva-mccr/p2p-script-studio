// Scroll bars that glide when dragged (UX-17, mock-up agreed by the user, 2026-12-07). Chrome eases a wheel turn but
// moves the list straight to the mouse while its own bar is dragged, which jumps on a long list, and it can't be told
// otherwise. So the browser's bar is made see-through (its room is kept, nothing moves) and a bar of the app's own is
// drawn over that room: dragging it glides there as the wheel does. The wheel, keys and touch are left to the browser.
import { keys } from './keys';

const MIN_THUMB = 24; // px: a thumb never gets shorter than this
const OVERLAY = 10; // px: the bar's width where the browser keeps no room for one (overlay scroll bars)

/** A thumb's length along a track of `track` px, for a box showing `view` of `content`. */
export function thumbSize(view: number, content: number, track: number): number {
  if (content <= view) return track;
  return Math.min(track, Math.max(MIN_THUMB, (track * view) / content));
}

/** Where the thumb starts along the track for a box scrolled to `scroll`. */
export function thumbAt(scroll: number, view: number, content: number, track: number, thumb: number): number {
  const room = content - view;
  return room > 0 ? (Math.min(Math.max(scroll, 0), room) / room) * (track - thumb) : 0;
}

/** The scroll that puts the thumb's start at `at` px along the track. */
export function scrollFor(at: number, view: number, content: number, track: number, thumb: number): number {
  const room = content - view;
  const free = track - thumb;
  if (room <= 0 || free <= 0) return 0;
  return Math.min(room, Math.max(0, (at / free) * room));
}

/** One frame of the glide: a third of the way that's left, more when it's far behind (a fast drag, Kiva: "speed up to
 *  match your cursor"), up to 85% once it's a box's height (`view`) away; the rest once it's under 3 px (a whole-pixel
 *  scroll would never get there by thirds). */
export function ease(now: number, target: number, view: number): number {
  const left = target - now;
  if (Math.abs(left) < 3) return target;
  return now + left * Math.min(0.85, 1 / 3 + Math.abs(left) / (2 * Math.max(view, 1)));
}

type Axis = 'y' | 'x';
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const scrolls = (v: string) => v === 'auto' || v === 'scroll';

// One bar (one axis) of one scroll box, or of the page.
class Bar {
  readonly track = document.createElement('div');
  private readonly thumb = document.createElement('div');
  private target: number | null = null;
  private frame = 0;
  private grab = 0;

  /** The page's bar: the room the browser's own took, kept for it (0 where scroll bars float over the page). */
  room = 0;

  constructor(private readonly el: HTMLElement, private readonly axis: Axis, private readonly page: boolean) {
    this.track.className = `glide-track glide-${axis}${el.dataset.glide === 'dark' ? ' glide-dark' : ''}`;
    this.track.setAttribute('aria-hidden', 'true');
    this.track.setAttribute('aria-label', 'Scroll bar'); // Feedback names what was picked by this (lib/feedback.ts)
    this.thumb.className = 'glide-thumb';
    this.track.append(this.thumb);
    this.track.addEventListener('pointerdown', this.down);
    this.track.addEventListener('pointermove', this.move);
    this.track.addEventListener('pointerup', this.up);
    this.track.addEventListener('pointercancel', this.up);
  }

  private get scroll() { return this.axis === 'y' ? this.el.scrollTop : this.el.scrollLeft; }
  private set scroll(v: number) { if (this.axis === 'y') this.el.scrollTop = v; else this.el.scrollLeft = v; }
  private get view() { return this.axis === 'y' ? this.el.clientHeight : this.el.clientWidth; }
  private get content() { return this.axis === 'y' ? this.el.scrollHeight : this.el.scrollWidth; }
  private get length() { return this.axis === 'y' ? this.track.clientHeight : this.track.clientWidth; }

  /** Places the track over the browser's (see-through) bar and the thumb on it; hidden when there's nothing to scroll. */
  draw() {
    const el = this.el, y = this.axis === 'y', t = this.track.style;
    const css = getComputedStyle(this.page ? document.documentElement : el);
    // The page's bar goes while the page is held still (app.css: a window open, the timeline filling the window).
    const can = this.content > this.view + 1 && (this.page ? (y ? css.overflowY : css.overflowX) !== 'hidden' : scrolls(y ? css.overflowY : css.overflowX));
    if (!can || !el.isConnected) { t.display = 'none'; return; }
    t.display = '';
    if (this.page) { // the page's bar: at the window's edge, in the room `attach` keeps for it
      const w = Math.max(this.room, OVERLAY);
      if (y) Object.assign(t, { left: `${innerWidth - w}px`, top: '0px', width: `${w}px`, height: `${innerHeight}px` });
      else Object.assign(t, { left: '0px', top: `${innerHeight - OVERLAY}px`, width: `${innerWidth - this.room}px`, height: `${OVERLAY}px` });
      // Under a window with a bar of its own (Settings, People), that bar is drawn where this one is: this one hides.
      const hit = document.elementFromPoint(parseFloat(t.left) + 1, parseFloat(t.top) + 1);
      t.visibility = hit && !this.track.contains(hit) && hit.closest('.glide-track') ? 'hidden' : '';
    } else {
      // The browser's bar sits inside the box's border, right of (or under) what it shows.
      const bl = el.clientLeft, bt = el.clientTop;
      const side = el.offsetWidth - el.clientWidth - bl - parseFloat(css.borderRightWidth);
      const below = el.offsetHeight - el.clientHeight - bt - parseFloat(css.borderBottomWidth);
      const r = el.getBoundingClientRect();
      // Under a CSS `zoom` (Export's shrunk print page, #826) the screen's pixels are the zoom's share of the track's:
      // what's measured on screen is divided by it, what's measured in the box's own pixels is not.
      const zoom = this.track.currentCSSZoom || 1;
      let x = r.left / zoom + bl, top = r.top / zoom + bt;
      const fixed = css.position === 'fixed';
      t.position = fixed ? 'fixed' : 'absolute';
      if (!fixed) { // absolute: from the box the track is placed in (it sits beside `el`, so they move together)
        const at = this.track.offsetParent as HTMLElement | null;
        if (at && at !== document.body && getComputedStyle(at).position !== 'static') {
          const o = at.getBoundingClientRect();
          x += at.scrollLeft - o.left / zoom - at.clientLeft;
          top += at.scrollTop - o.top / zoom - at.clientTop;
        } else { x += scrollX / zoom; top += scrollY / zoom; }
      }
      const z = parseInt(css.zIndex);
      t.zIndex = String(Number.isNaN(z) ? 1 : z);
      if (y) {
        const w = side < 4 ? OVERLAY : side;
        // From the box's right edge (its width can be a fraction of a pixel; clientWidth is rounded).
        const right = x + r.width / zoom - bl - parseFloat(css.borderRightWidth);
        Object.assign(t, { left: `${right - w}px`, top: `${top}px`, width: `${w}px`, height: `${el.clientHeight}px` });
      } else {
        const h = below < 4 ? OVERLAY : below;
        const bottom = top + r.height / zoom - bt - parseFloat(css.borderBottomWidth);
        Object.assign(t, { left: `${x}px`, top: `${bottom - h}px`, width: `${el.clientWidth}px`, height: `${h}px` });
      }
    }
    const length = this.length, size = thumbSize(this.view, this.content, length);
    this.thumb.style[y ? 'height' : 'width'] = `${size}px`;
    this.place(length, size);
  }
  /** The thumb is where the list is going: under the cursor while dragged, never lagging behind it. */
  private place(length = this.length, size = thumbSize(this.view, this.content, length)) {
    this.thumb.style[this.axis === 'y' ? 'top' : 'left'] = `${thumbAt(this.target ?? this.scroll, this.view, this.content, length, size)}px`;
  }

  /** The thumb under the mouse is held where it was grabbed; a press on the empty track brings its middle there. */
  private down = (e: PointerEvent) => {
    if (e.button !== 0) return;
    e.preventDefault(); // no text selected, focus stays where it was
    const at = this.pointer(e), start = this.axis === 'y' ? this.thumb.offsetTop : this.thumb.offsetLeft;
    const size = this.axis === 'y' ? this.thumb.offsetHeight : this.thumb.offsetWidth;
    this.grab = at >= start && at <= start + size ? at - start : size / 2;
    this.track.setPointerCapture(e.pointerId);
    this.track.classList.add('held');
    this.go(at);
  };
  private move = (e: PointerEvent) => this.track.classList.contains('held') && this.go(this.pointer(e));
  private up = () => this.track.classList.remove('held');
  private pointer(e: PointerEvent) {
    const r = this.track.getBoundingClientRect(), z = this.track.currentCSSZoom || 1; // the track's own pixels (#826)
    return (this.axis === 'y' ? e.clientY - r.top : e.clientX - r.left) / z;
  }

  private go(at: number) {
    const length = this.length, size = thumbSize(this.view, this.content, length);
    this.target = scrollFor(at - this.grab, this.view, this.content, length, size);
    if (still()) { this.scroll = this.target; this.target = null; return; }
    this.place(length, size);
    this.frame ||= requestAnimationFrame(this.step);
  }
  private step = () => {
    this.frame = 0;
    if (this.target === null) return;
    const next = ease(this.scroll, this.target, this.view);
    this.scroll = next;
    if (next === this.target || Math.abs(this.scroll - next) > 2) this.target = null; // there, or the box can't go further
    else this.frame = requestAnimationFrame(this.step);
  };
  /** The wheel, keys or a touch take over from a glide. */
  stop() {
    this.target = null;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
}

const drawn = new Set<() => void>(); // every bar on screen, redrawn when one comes or goes
/** Redraws every bar, after a change no size or list shows (the timeline filling the window holds the page still). */
export const redrawBars = () => drawn.forEach((d) => d());

// How wide the browser's own scroll bars are here (0 where they float over the page), from a box made to have one.
function barWidth(): number {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;top:-200px;width:100px;height:100px;overflow:scroll;visibility:hidden';
  document.body.append(probe);
  const w = probe.offsetWidth - probe.clientWidth;
  probe.remove();
  return w;
}

// Watches one scroll box (or the page) and keeps its bars drawn.
function attach(el: HTMLElement, page: boolean): () => void {
  const bars = (['y', 'x'] as Axis[]).map((a) => new Bar(el, a, page));
  if (!page) el.after(...bars.map((b) => b.track)); // right after the box, the up-and-down bar first
  for (const b of bars) {
    if (page) { b.track.classList.add('glide-page'); b.track.style.position = 'fixed'; b.track.style.zIndex = '15'; document.body.append(b.track); }
    if (el.closest('[data-feedback-ui]')) b.track.dataset.feedbackUi = ''; // Feedback's own panel: not picked
  }
  // The browser's bar keeps its room but isn't seen. The page's own can't be drawn over (Chrome keeps it on top of
  // everything), so it goes, and the page keeps its room as padding: nothing moves sideways (main.md).
  const was = { color: el.style.scrollbarColor, width: el.style.scrollbarWidth, pad: el.style.paddingRight };
  if (page) {
    const room = barWidth();
    el.style.scrollbarWidth = 'none';
    el.style.paddingRight = `${room}px`;
    bars.forEach((b) => (b.room = room));
  } else el.style.scrollbarColor = 'transparent transparent';
  let frame = 0;
  const draw: () => void = () => { frame ||= requestAnimationFrame(() => { frame = 0; bars.forEach((b) => b.draw()); }); };
  const stop = () => bars.forEach((b) => b.stop());
  // Sizes: the box, and what's in it (its children, or the page's body), and anything added or taken away.
  const sizes = new ResizeObserver(draw);
  const watchKids = () => { sizes.disconnect(); sizes.observe(el); for (const k of (page ? [document.body] : el.children)) sizes.observe(k); };
  watchKids();
  const kids = new MutationObserver(() => { watchKids(); draw(); });
  kids.observe(page ? document.body : el, { childList: true, subtree: !page });
  // Any scroll (the box's own, or the page moving a box that's sticky) and anything loading inside (a picture).
  addEventListener('scroll', draw, { capture: true, passive: true });
  addEventListener('resize', draw);
  el.addEventListener('load', draw, true);
  el.addEventListener('input', draw, true);
  const wheelOn = page ? window : el;
  wheelOn.addEventListener('wheel', stop, { passive: true });
  wheelOn.addEventListener('touchstart', stop, { passive: true });
  const unwatch = keys.watch((e) => (page || el.contains(e.target as Node)) && stop()); // a scroll key
  draw(); // first, so it's placed before the page's bar looks whether it's covered
  drawn.add(draw);
  drawn.forEach((d) => d()); // a box opened over the page may cover the page's bar
  return () => {
    drawn.delete(draw);
    drawn.forEach((d) => d());
    cancelAnimationFrame(frame);
    sizes.disconnect();
    kids.disconnect();
    removeEventListener('scroll', draw, { capture: true });
    removeEventListener('resize', draw);
    el.removeEventListener('load', draw, true);
    el.removeEventListener('input', draw, true);
    wheelOn.removeEventListener('wheel', stop);
    wheelOn.removeEventListener('touchstart', stop);
    unwatch();
    Object.assign(el.style, { scrollbarColor: was.color, scrollbarWidth: was.width, paddingRight: was.pad });
    for (const b of bars) { b.stop(); b.track.remove(); }
  };
}

/** `{@attach glide}` on anything that scrolls. `data-glide="dark"` on it draws a light thumb for a dark ground. */
export function glide(el: HTMLElement): () => void {
  return attach(el, false);
}

/** The page's own scroll bar; once, from main.ts. */
export function glidePage(): () => void {
  return attach(document.documentElement, true);
}

/** `{@attach glideInside('pre')}`: the same for boxes drawn from Markdown (a wiki page's code blocks), as they come
 *  and go. */
export function glideInside(selector: string) {
  return (root: HTMLElement): (() => void) => {
    const done = new Map<HTMLElement, () => void>();
    const sweep = () => {
      for (const [el, off] of done) if (!root.contains(el)) { off(); done.delete(el); }
      for (const el of root.querySelectorAll<HTMLElement>(selector)) if (!done.has(el)) done.set(el, glide(el));
    };
    const watch = new MutationObserver(sweep);
    watch.observe(root, { childList: true, subtree: true });
    sweep();
    return () => { watch.disconnect(); done.forEach((off) => off()); };
  };
}
