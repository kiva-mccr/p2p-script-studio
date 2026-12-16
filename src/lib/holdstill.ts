// The stack of clips on top (screens/InsetStack.svelte) grows its room above the timeline's tiles: where the drawer
// is at its full height (it scrolls) or rests at the page's end, the tiles would move under the pointer. `holdStill`
// moves the nearest scrolling box (else the page) by as much as `el` moved, a frame at a time for `ms` while the room
// animates; it returns the call that stops it.
export function holdStill(el: HTMLElement, ms = 400): () => void {
  const base = el.getBoundingClientRect().top, until = performance.now() + ms;
  let frame = requestAnimationFrame(function hold() {
    const off = el.getBoundingClientRect().top - base;
    if (Math.abs(off) >= 0.5) scrollBy(el, off);
    if (performance.now() < until) frame = requestAnimationFrame(hold);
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
