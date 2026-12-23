// How the timeline is shown (TL-1, Kiva's picks 2026-12-17): the drawer, or the whole window with the preview beside the
// tracks (`full`), grown above them by its ⤢ (TL-3, Kiva's Go 2026-12-22: Full and Big preview made one); BD-2 (Kiva's
// pick 2026-12-18): or the storyboard filling the window (`board`). See shownas.svelte.md.
import { redrawBars } from './glide';
import { keys } from './keys';
import { keep, recall } from './remember';
import type { TimeBlock } from './timeline';

// The three layouts, in the switch's order (screens/TimelineLayout.svelte) and the ` key's (Kiva's pick "Three steps
// only": the ` key never steps through grown). `Look` adds `big`: Full with its preview grown, where the parts are placed.
export type Layout = 'drawer' | 'full' | 'board';
export type Look = Layout | 'big';
export const LAYOUTS: [Layout, string][] = [['drawer', 'Drawer'], ['full', 'Full'], ['board', 'Storyboard']];
const GROWN = 'timeline-full-grown';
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
  grown = $state(recall(GROWN) === '1'); // Full's preview grown (⤢), remembered in this browser (Kiva's pick "Remember it")
  look = $derived<Look>(this.is === 'full' && this.grown ? 'big' : this.is);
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
  /** Full's ⤢: the preview grown above the tracks, or small beside them again. */
  grow = (on: boolean) => keep(GROWN, (this.grown = on) ? '1' : '');
  /** The keys, from the Timeline's `$effect`s: ` steps through the three when not typing; Esc, only while filling (a
   *  menu's or window's newer layer hears it first), lets a picked clip go, then makes a grown preview small, then goes
   *  back to the drawer. */
  stepKey = () => keys.on({
    Backquote: (e) => !typing(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey && !!this.#at.total && (this.set(nextLayout(this.is)), e.preventDefault(), true),
  }, { within: () => this.#at.section });
  backKey = () => (this.filling ? keys.on({ Escape: () => (this.#at.letGo?.() || (this.look === 'big' ? this.grow(false) : this.set('drawer')), true) }, { within: () => this.#at.section }) : undefined);
}
