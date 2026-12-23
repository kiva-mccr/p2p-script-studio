// KP-115: an attachment for a row of buttons that keeps the room of the widest it has been, so what sits before it
// stays put while its buttons come and go (Header's right side: Send back, Approve and Play show on some tabs only).
// The room is the row's least width: its children's widths and the gaps between them, the most they have come to.
export function keepRoom(el: HTMLElement) {
  let most = 0;
  const measure = () => {
    const kids = [...el.children] as HTMLElement[];
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
    const now = Math.ceil(kids.reduce((sum, kid) => sum + kid.getBoundingClientRect().width, 0) + gap * Math.max(0, kids.length - 1));
    if (now <= most) return;
    most = now;
    el.style.minWidth = `min(${most}px, 100%)`;
  };
  const sizes = new ResizeObserver(measure);
  const watch = () => {
    sizes.disconnect();
    for (const kid of el.children) sizes.observe(kid);
    measure();
  };
  const added = new MutationObserver(watch);
  added.observe(el, { childList: true });
  watch();
  return () => (sizes.disconnect(), added.disconnect());
}
