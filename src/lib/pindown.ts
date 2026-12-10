/**
 * Keeps the timeline's drawer on the bottom of the window when the page is shorter than the window (2026-12-08):
 * `position: sticky; bottom: 0` only holds it there while there is more page below, so with a row or two it sat
 * right under them. Sets `--pin`, the room left between the drawer and the window's bottom, which the drawer adds
 * to its top margin. A long page gets 0, and the drawer sticks as before.
 */
export function pinDown(node: HTMLElement) {
  let pin = 0;
  const html = document.documentElement;
  const fit = () => {
    // The page's height without the added room. Not the drawer's own place: stuck, sticky moves it up, and not
    // html.scrollHeight, which is never less than the window. Nothing comes after the drawer (Editor drops its padding).
    const page = document.body.offsetHeight - pin;
    const next = Math.max(0, Math.floor(html.clientHeight - page));
    if (next === pin) return;
    pin = next;
    node.style.setProperty('--pin', `${pin}px`);
  };
  // The page's height changes with the rows, the drawer opening or folding, and the window; none of them move the
  // drawer's natural place by changing --pin, so this settles at once.
  const seen = new ResizeObserver(fit);
  seen.observe(document.body);
  seen.observe(node);
  addEventListener('resize', fit);
  // No fit() here (AR-10d): the observer's first call, after the browser's own layout, measures without forcing one.
  return {
    destroy: () => {
      seen.disconnect();
      removeEventListener('resize', fit);
    },
  };
}
