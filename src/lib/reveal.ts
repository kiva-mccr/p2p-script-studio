// Brings an element into view and makes sure it got there. Rows far from the screen are drawn at a guessed height
// (CR-10, lib/rowwindow.svelte.ts), so a scroll aimed at a far row is aimed at where it would be with every row 180 px tall; as the
// rows on the way are drawn at their real heights, the target moves. After the scroll settles, the element is looked
// at again for about a second and, whenever it is not in view, scrolled to without the glide (at most three times).
import { floor } from './floor';
import { draw } from './rowwindow.svelte';

const TRIES = 3; // scrolls again at most this often
const CHECKS = 30; // looks, two frames apart
let turn = 0; // a newer reveal, or a scroll of your own, stops the checks of an older one

function frames(n: number): Promise<void> {
  return new Promise((done) => {
    const next = () => (n-- > 0 ? requestAnimationFrame(next) : done());
    next();
  });
}

// The page's own smooth scroll ends with 'scrollend'; without one (no scroll was needed), a timeout stands in.
function settled(): Promise<void> {
  return new Promise((done) => {
    const end = () => {
      clearTimeout(timer);
      removeEventListener('scrollend', end);
      done();
    };
    const timer = setTimeout(end, 1200);
    addEventListener('scrollend', end);
  });
}

// In view: below the top bar and above the timeline's drawer, or, for an element taller than that, covering its middle.
export function inView(el: Element): boolean {
  const { top, bottom } = el.getBoundingClientRect();
  const ceiling = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 0;
  const low = floor();
  if (bottom - top > low - ceiling) return top < (ceiling + low) / 2 && bottom > (ceiling + low) / 2;
  return top >= ceiling && bottom <= low;
}

export async function reveal(el: Element, block: ScrollLogicalPosition = 'center', smooth = true): Promise<void> {
  const mine = ++turn;
  const yours = () => void (turn === mine && ++turn); // the wheel, a touch or a press: you scroll from here
  addEventListener('wheel', yours, { passive: true, once: true });
  addEventListener('touchstart', yours, { passive: true, once: true });
  addEventListener('pointerdown', yours, { once: true });
  try {
    // A far row's box (CR-10, lib/rowwindow.md) is drawn as its row first, and the row is brought.
    const box = el as HTMLElement;
    if (box.classList?.contains('far-row') && box.dataset.row) {
      await draw(box.dataset.row);
      el = document.querySelector(`[data-row="${CSS.escape(box.dataset.row)}"]`) ?? el;
    }
    el.scrollIntoView({ block, behavior: smooth ? 'smooth' : 'auto' });
    if (smooth) await settled();
    // Rows near the place are drawn a frame or more after it is reached (later on a busy computer): watch for about a
    // second, and stop once the element has stayed in view for three looks in a row.
    let fixes = 0;
    for (let look = 0, seen = 0; look < CHECKS && seen < 3; look++) {
      await frames(2);
      if (turn !== mine || !el.isConnected) return;
      if (inView(el)) seen++;
      else if (fixes++ < TRIES) (el.scrollIntoView({ block }), (seen = 0));
      else return;
    }
  } finally {
    removeEventListener('wheel', yours);
    removeEventListener('touchstart', yours);
    removeEventListener('pointerdown', yours);
  }
}
