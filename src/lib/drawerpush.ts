// A push past the bottom of the page (SB-5, board 77), for the timeline's drawer: a wheel, a key or a finger moving the
// page down or up. `push` hears each one, with whether it is a push past the bottom: one that started once the page
// had been at the bottom a moment and is still there. Only reaching the bottom is never one, so the page's height
// changing as the drawer opens can't make it flicker (wheel events are passive, so the one that scrolls to the bottom
// can arrive after that scroll; and a flick's momentum keeps sending them, which counts as the same push).
// Returns the function that stops listening.
import { keys } from './keys';
import { pageHeld } from './held';

const PAUSE = 200; // ms: a gap longer than this between wheels, keys or touches starts a new push
const DOWN = new Set(['PageDown', 'End', 'ArrowDown', ' ']);
const UP = new Set(['PageUp', 'Home', 'ArrowUp']);

export function watchPushes(push: (down: boolean, pastBottom: boolean, target: EventTarget | null) => void): () => void {
  const atBottom = () => innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
  let bottomSince = 0; // when the page reached the bottom, 0 while it isn't there
  let lastPush = 0;
  let fromBottom = false; // this push started with the page already at the bottom for a moment
  let touchY = 0;
  const scrolled = (down: boolean, target: EventTarget | null) => {
    if (pageHeld()) return; // a window is open: the page behind it doesn't move (PW-1)
    const now = performance.now();
    if (now - lastPush > PAUSE) fromBottom = bottomSince > 0 && now - bottomSince > PAUSE;
    lastPush = now;
    push(down, fromBottom && atBottom(), target);
  };
  const onScroll = () => (bottomSince = atBottom() ? bottomSince || performance.now() : 0);
  const wheel = (e: WheelEvent) => {
    if (e.deltaY && !(e.target as Element).closest?.('aside')) scrolled(e.deltaY > 0, e.target); // the side panel scrolls itself
  };
  const key = (e: KeyboardEvent) => {
    if ((e.target as Element).closest?.('input, textarea, select, button, [contenteditable]')) return;
    if (DOWN.has(e.key) || UP.has(e.key)) scrolled(DOWN.has(e.key), e.target);
  };
  const touchStart = (e: TouchEvent) => (touchY = e.touches[0]?.clientY ?? 0);
  const touchMove = (e: TouchEvent) => {
    const y = e.touches[0]?.clientY ?? touchY;
    if (Math.abs(y - touchY) > 24) scrolled(y < touchY, e.target), (touchY = y); // finger up: the page goes down
  };
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('wheel', wheel, { passive: true });
  const unwatch = keys.watch(key);
  addEventListener('touchstart', touchStart, { passive: true });
  addEventListener('touchmove', touchMove, { passive: true });
  return () => {
    removeEventListener('scroll', onScroll);
    removeEventListener('wheel', wheel);
    unwatch();
    removeEventListener('touchstart', touchStart);
    removeEventListener('touchmove', touchMove);
  };
}
