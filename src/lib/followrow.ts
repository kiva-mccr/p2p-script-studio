// While the script plays (AU-2) the page follows the row being played, until you scroll it yourself (UX-12, board 74).
// "Yourself" is read from what you do (the wheel, a touch, scroll keys, the scroll bar), not from scroll events,
// which the app's own smooth scrolling fires too.
import { floor } from './floor';
import { reveal } from './reveal';
import type { Player } from './play.svelte';
import { keys } from './keys';
import { pageHeld } from './held';

// Brings a row into view, only when it isn't all in view between the top bar and the timeline's drawer (SB-4).
export function bring(el: Element) {
  const { top, bottom } = el.getBoundingClientRect();
  const ceiling = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 0;
  if (top >= ceiling + 40 && bottom <= floor()) return;
  void reveal(el);
}

const KEYS = new Set(['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown', ' ']);

// Stops the following when you scroll the page; returns the clean-up.
export function watchScroll(player: Player): () => void {
  const stop = () => {
    if (player.started && !pageHeld()) player.following = false;
  };
  const key = (e: KeyboardEvent) => {
    const typing = (e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable], button');
    if (!typing && KEYS.has(e.key) && e.key !== ' ') stop(); // Space pauses the script (Editor)
  };
  // A press on the page's scroll bar: the app's own (lib/glide.ts), right of the page's content.
  const bar = (e: PointerEvent) => {
    const t = e.target as HTMLElement;
    if ((t === document.documentElement || t.closest?.('.glide-track')) && e.clientX >= document.documentElement.clientWidth) stop();
  };
  // Up or down over the page (the side panel scrolls on its own; sideways is the timeline's).
  const panel = (e: Event) => {
    if (e instanceof WheelEvent && !e.deltaY) return;
    if (!(e.target as HTMLElement).closest?.('aside')) stop();
  };
  addEventListener('wheel', panel, { passive: true });
  addEventListener('touchmove', panel, { passive: true });
  const unwatch = keys.watch(key);
  addEventListener('pointerdown', bar);
  return () => {
    removeEventListener('wheel', panel);
    removeEventListener('touchmove', panel);
    unwatch();
    removeEventListener('pointerdown', bar);
  };
}
