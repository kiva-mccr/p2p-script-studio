// The stack of clips on top (screens/InsetStack.svelte) grows or shrinks its room above the timeline's tiles. The
// drawer grows upward by as much (Kiva's pick "Steady drawer", 2026-12-16), so mostly the tiles hold still; where the
// drawer rests at the page's end, or the page's own room under a short script changes a moment later (lib/pindown.ts,
// in a ResizeObserver), they would move. `keepAt` scrolls the nearest scrolling box (else the page) so `el`'s top is
// back at `top`, from the second frame on, before each is drawn, until two frames in a row need nothing (at most
// `ms`). It returns the call that stops it.
export function keepAt(el: HTMLElement, top: number, ms = 600): () => void {
  const start = performance.now();
  let calm = 0;
  // The first frame is left alone: lib/pindown.ts puts a short page's drawer right in its ResizeObserver, after this
  // frame's callbacks, and a scroll here would then be one too many.
  let frame = requestAnimationFrame(() => (frame = requestAnimationFrame(hold)));
  function hold() {
    if (put(el, top)) calm = 0;
    else calm++;
    if (calm < 2 && performance.now() - start < ms) frame = requestAnimationFrame(hold);
  }
  return () => cancelAnimationFrame(frame);
}

function put(el: HTMLElement, top: number): boolean {
  let by = el.getBoundingClientRect().top - top;
  if (Math.abs(by) < 0.5) return false;
  for (let box = el.parentElement; box; box = box.parentElement) {
    if (box.scrollHeight <= box.clientHeight || !/auto|scroll/.test(getComputedStyle(box).overflowY)) continue;
    const before = box.scrollTop;
    box.scrollTop += by;
    by -= box.scrollTop - before;
    if (Math.abs(by) < 0.5) return true;
  }
  window.scrollBy(0, by);
  return true;
}
