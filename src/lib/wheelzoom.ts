// A plain wheel zooms the timeline, braked (AR-7d, the user's pick 6C, mock-up
// https://claude.ai/artifact/FhrfW7uojamXXDRND9j3pq): over the tracks the wheel zooms round the pointer; Shift+wheel
// (and a sideways trackpad swipe) scrolls them, as before. Two brakes: a wheel that was already scrolling the page
// carries on through the timeline until it pauses (`PASS`), and the zoom changes one step at a time, at most about
// three a second (`STEP`), however fast the wheel turns. No library: none does this, and it is a few lines.
// See wheelzoom.md.

export const PASS = 400; // ms: a wheel this soon after one elsewhere on the page carries on scrolling the page
export const STEP = 330; // ms between two zoom steps

type Zoom = {
  zoomIn: () => boolean; // one step in or out; false when it can't go further
  zoomOut: () => boolean;
};

// What a wheel over the tracks does, from when the last wheel elsewhere and the last zoom step were (pure, for tests).
export function wheelDoes(e: Pick<WheelEvent, 'deltaX' | 'deltaY' | 'shiftKey'>, now: number, pageAt: number, zoomAt: number): 'page' | 'scroll' | 'wait' | 'in' | 'out' {
  if (now - pageAt < PASS) return 'page';
  if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return 'scroll';
  if (now - zoomAt < STEP) return 'wait';
  return e.deltaY < 0 ? 'in' : 'out';
}

// `use:wheelZoom` on the tracks' scroll box. The zoom is the Timeline's; once it has drawn the new width, the time
// that was under the pointer is put back under it.
export function wheelZoom(box: HTMLElement, zoom: Zoom) {
  const page = pageWheels(box);
  let zoomAt = -Infinity;
  const wheel = (e: WheelEvent) => {
    const now = performance.now();
    if (e.ctrlKey) e.preventDefault(); // a pinch or Ctrl+wheel never zooms the whole page over the tracks
    const does = wheelDoes(e, now, page.at, zoomAt);
    if (does === 'page') return void (page.at = now); // it keeps carrying on while the wheel turns
    if (does === 'scroll') return; // the browser's own sideways scroll
    e.preventDefault(); // over the tracks a plain wheel never scrolls the page
    if (does === 'wait') return;
    const x = e.clientX - box.getBoundingClientRect().left;
    const at = (box.scrollLeft + x) / (box.scrollWidth || 1); // the share of the whole under the pointer
    if (!(does === 'in' ? zoom.zoomIn() : zoom.zoomOut())) return;
    zoomAt = now;
    requestAnimationFrame(() => (box.scrollLeft = at * box.scrollWidth - x));
  };
  box.addEventListener('wheel', wheel, { passive: false });
  return {
    update: (z: Zoom) => (zoom = z),
    destroy: () => (page.destroy(), box.removeEventListener('wheel', wheel)),
  };
}

// When the last wheel elsewhere on the page was (`at`), heard on the window in the capture phase: a wheel over `box`
// within PASS of it carries on scrolling the page. Also used by History's timeline (lib/panzoom.svelte.ts).
export function pageWheels(box: HTMLElement) {
  const page = {
    at: -Infinity,
    destroy: () => removeEventListener('wheel', elsewhere, { capture: true }),
  };
  const elsewhere = (e: WheelEvent) => {
    if (!(e.target instanceof Node && box.contains(e.target))) page.at = performance.now();
  };
  addEventListener('wheel', elsewhere, { capture: true, passive: true });
  return page;
}
