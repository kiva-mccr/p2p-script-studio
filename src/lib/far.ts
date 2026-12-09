// Rows far from the screen are skipped when the page is drawn (CR-4). A row more than `NEAR` px above or below the
// window is marked `far`, and only a far row has `content-visibility: auto` (its CSS is the row's own): a row on or
// near the screen has no containment at all, so hovering, focusing or opening a window from it changes nothing, and a
// far row keeps the height it was last drawn at. The marks change only off screen, where the scroll keeps its place.

const NEAR = 1500;
let watch: IntersectionObserver | null = null;

function observer(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  return (watch ??= new IntersectionObserver((seen) => {
    for (const e of seen) e.target.classList.toggle('far', !e.isIntersecting);
  }, { rootMargin: `${NEAR}px 0px` }));
}

/** `{@attach far}` on a row: marked far while it is far from the window. */
export function far(row: Element): () => void {
  const io = observer();
  if (!io) return () => {};
  io.observe(row);
  return () => {
    io.unobserve(row);
    row.classList.remove('far');
  };
}
