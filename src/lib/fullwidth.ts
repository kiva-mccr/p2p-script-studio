/**
 * The timeline's drawer spans the whole width (SB-25): from the window's left edge to the side panel (its tabs, or
 * the open panel), though it sits in the script's narrower column. Its side margins reach out past the column, kept
 * up to date as the column, the side panel or the window change size. `right` false (Review) keeps its right edge
 * at the column's: Review's comments sit beside the script, and the drawer stops at them.
 */
export function fullWidth(node: HTMLElement, right = true) {
  const html = document.documentElement;
  const fit = () => {
    const parent = node.parentElement;
    if (!parent) return;
    const box = parent.getBoundingClientRect(), cs = getComputedStyle(parent);
    const left = box.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
    const end = box.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
    // A side docked on the left (DK-1) is where the drawer starts; the one on the right is where it ends.
    const start = document.querySelector('.page > aside.left')?.getBoundingClientRect().right ?? 0;
    const side = document.querySelector('.page > aside:not(.left)')?.getBoundingClientRect().left ?? html.clientWidth;
    node.style.marginLeft = `${-Math.max(0, left - Math.max(0, start))}px`;
    node.style.marginRight = right ? `${Math.min(0, end - Math.min(side, html.clientWidth))}px` : '';
  };
  const seen = new ResizeObserver(fit);
  const watch = () => {
    seen.disconnect();
    if (node.parentElement) seen.observe(node.parentElement);
    for (const side of document.querySelectorAll('.page > aside')) seen.observe(side);
  };
  // The side panel opening swaps one aside for another: watch the page for that.
  const page = node.closest('.page');
  const swapped = new MutationObserver(() => (watch(), fit()));
  if (page) swapped.observe(page, { childList: true });
  addEventListener('resize', fit);
  watch(); // the observer's first call is the first fit (AR-10d): measuring now would force a layout of the script
  return {
    destroy: () => {
      seen.disconnect();
      swapped.disconnect();
      removeEventListener('resize', fit);
    },
  };
}
