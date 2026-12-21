// How the timeline is shown (TL-1, Kiva's picks 2026-12-17): the drawer, the whole window with the preview beside the
// tracks (`full`), or the whole window with a big preview above them (`big`); BD-2 (Kiva's pick 2026-12-18): or the
// storyboard filling the window (`board`). See shownas.svelte.md.
import { redrawBars } from './glide';
import { keys } from './keys';
import type { TimeBlock } from './timeline';

// The four ways the timeline is shown, in the switch's order (screens/TimelineLayout.svelte) and the ` key's.
export type Layout = 'drawer' | 'full' | 'big' | 'board';
export const LAYOUTS: [Layout, string][] = [['drawer', 'Drawer'], ['full', 'Full'], ['big', 'Big preview'], ['board', 'Storyboard']];
const nextLayout = (now: Layout): Layout => LAYOUTS[(LAYOUTS.findIndex(([l]) => l === now) + 1) % LAYOUTS.length][0];

// What it reads of the Timeline, as getters: the section (keys are heard only while it is on screen), whether there is
// anything on it, the playhead's block, how to unfold the drawer and show a row in the script, and `letGo`: lets a
// picked clip on top or line go, true if there was one (Esc's first press while filling, TL-2c).
type Drawer = { section: HTMLElement | undefined; total: number; now: TimeBlock | undefined; unfold: () => void; onShow?: (id: string) => void; letGo?: () => boolean };

const typing = (t: EventTarget | null) => t instanceof Element && !!t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');

export class ShownAs {
  #at: Drawer;
  is = $state<Layout>('drawer'); // not remembered: a script opens in the drawer
  filling = $derived(this.is !== 'drawer');
  constructor(at: Drawer) {
    this.#at = at;
  }
  /** Shows the timeline another way. The same parts are only placed again, so the zoom, the scroll, the picked block,
   *  the playhead and playing carry over; back in the drawer, the script shows the playhead's row. */
  set = (to: Layout) => {
    if (to === this.is) return;
    this.is = to;
    redrawBars(); // the page's bar goes while filling (app.css holds the page still), and comes back
    if (to !== 'drawer') return this.#at.unfold();
    const now = this.#at.now, id = now?.kind === 'row' ? now.id : now?.after;
    if (id) requestAnimationFrame(() => this.#at.onShow?.(id));
  };
  /** The keys, from the Timeline's `$effect`s: ` steps through the four when not typing; Esc, only while filling (a
   *  menu's or window's newer layer hears it first), goes back to the drawer. */
  stepKey = () => keys.on({
    Backquote: (e) => !typing(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey && !!this.#at.total && (this.set(nextLayout(this.is)), e.preventDefault(), true),
  }, { within: () => this.#at.section });
  backKey = () => (this.filling ? keys.on({ Escape: () => (this.#at.letGo?.() || this.set('drawer'), true) }, { within: () => this.#at.section }) : undefined);
}
