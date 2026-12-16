// The stack of clips on top (screens/InsetStack.svelte) grows its room above the timeline's tiles: where the drawer
// is at its full height (it scrolls) or rests at the page's end, the tiles would move under the pointer. `holdStill`
// moves the nearest scrolling box (else the page) by as much as `el` moved, a frame at a time while the room
// animates: at least `ms`, then until two frames in a row needed no move (a slow or busy computer runs the animation
// late), never past four times `ms`. It returns the call that stops it.
export function holdStill(el: HTMLElement, ms = 400): () => void {
  const base = el.getBoundingClientRect().top, start = performance.now();
  let calm = 0;
  let frame = requestAnimationFrame(function hold() {
    const off = el.getBoundingClientRect().top - base;
    if (Math.abs(off) >= 0.5) (scrollBy(el, off), (calm = 0));
    else calm++;
    const spent = performance.now() - start;
    if (spent < ms || (calm < 2 && spent < ms * 4)) frame = requestAnimationFrame(hold);
  });
  return () => cancelAnimationFrame(frame);
}

function scrollBy(el: HTMLElement, by: number) {
  for (let box = el.parentElement; box; box = box.parentElement) {
    if (box.scrollHeight <= box.clientHeight || !/auto|scroll/.test(getComputedStyle(box).overflowY)) continue;
    const before = box.scrollTop;
    box.scrollTop += by;
    by -= box.scrollTop - before;
    if (Math.abs(by) < 0.5) return;
  }
  window.scrollBy(0, by);
}
