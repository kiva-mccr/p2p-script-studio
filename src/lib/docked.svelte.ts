import type { Attachment } from 'svelte/attachments';
import type { Side } from './docks.svelte';

// How far the side docks reach in from each edge of the window, px (Kiva's pick 2026-12-14: the big preview keeps
// clear of open side panels). A side's open panel, or its folded tabs, measured as drawn: wide, a panel reaches the
// middle. 0 while a side shows nothing.
class Docked {
  left = $state(0);
  right = $state(0);
  #owner: Record<Side, Element | null> = { left: null, right: null };

  // `{@attach docked.track(side)}` on the box a side draws (screens/SideDock.svelte). The panel and the folded tabs
  // are two boxes: the one drawn last owns the side, so the other one going never sets it back to 0.
  track(side: Side): Attachment<Element> {
    return (node) => {
      this.#owner[side] = node;
      const measure = () => {
        if (this.#owner[side] !== node) return;
        const r = node.getBoundingClientRect();
        this[side] = Math.max(0, Math.round(side === 'left' ? r.right : innerWidth - r.left));
      };
      const seen = new ResizeObserver(measure);
      seen.observe(node);
      addEventListener('resize', measure);
      measure();
      return () => {
        seen.disconnect();
        removeEventListener('resize', measure);
        if (this.#owner[side] === node) ((this.#owner[side] = null), (this[side] = 0));
      };
    };
  }
}

export const docked = new Docked();
