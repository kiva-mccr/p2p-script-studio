import type { Attachment } from 'svelte/attachments';

// Draws a box at the page's top level (Kiva's pick 2026-12-14, screens/Window.md): `{@attach toBody}` on a window's
// <dialog> or the big view, so one opened inside the timeline's drawer isn't caught in the drawer's layer, under its
// big preview and the top bar. Svelte hears events on the document too, so the box's own handlers still work there
// ("manual portals", svelte/internal render.js), and it stays in its component, so its bound elements and effects
// work as before (bits-ui's Portal mounts it apart, and an $effect over a bound element no longer ran again).
// The box must sit inside an element of its own in the page (a `display: contents` wrapper): Svelte removes a block
// by walking from its first node to its last, so the moved box must be neither. Gone, it is taken off the page here.
export const toBody: Attachment<Element> = (node) => {
  document.body.append(node);
  return () => node.remove();
};
