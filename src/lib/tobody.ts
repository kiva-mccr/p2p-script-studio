import type { Attachment } from 'svelte/attachments';

// Draws a box at the page's top level (Kiva's pick 2026-12-14, screens/Window.md): `{@attach toBody}` on a window's
// <dialog> or the big view, so one opened inside the timeline's drawer isn't caught in the drawer's layer, under its
// big preview and the top bar. Svelte hears events on the document too, so the box's own handlers still work there
// ("manual portals", svelte/internal render.js), and it stays in its component, so its bound elements and effects
// work as before (bits-ui's Portal mounts it apart, and an $effect over a bound element no longer ran again).
// The box must sit inside an element of its own in the page (a `display: contents` wrapper): Svelte removes a block
// by walking from its first node to its last, so the moved box must be neither. Gone, it is taken off the page here.
// Moving a box blurs what has the focus in it and sets every list in it back to its top, and what it holds has
// already run its effects (a box focused, a helper scrolled into view): both are put back as they were.
export const toBody: Attachment<Element> = (node) => {
  const focused = node.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
  const scrolled = [node, ...node.querySelectorAll('*')].filter((el) => el.scrollTop || el.scrollLeft).map((el) => [el, el.scrollTop, el.scrollLeft] as const);
  document.body.append(node);
  for (const [el, top, left] of scrolled) ((el.scrollTop = top), (el.scrollLeft = left));
  focused?.focus({ preventScroll: true });
  return () => node.remove();
};
