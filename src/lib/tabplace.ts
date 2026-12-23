// Each tab keeps where you were in it (UX-3, board 72): back to Write lands where you left it, not at the top.
// A tab comes back taller for a moment (its rows and pictures settle after it shows), so the place is held until the
// page's height stops changing; anything you do, or a jump by the app (`stop`), lets go of it at once.
const LET_GO = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

// The place as a row and how far down the window its top was, as well as a scroll position. Rows far from the screen
// are drawn only when near it (CR-4), so a tab drawn again guesses their heights until then: the same scroll position
// would land on another row. The row the person was reading is found again wherever it ends up.
type Place = { y: number; row?: string; top?: number };
const ROW = '[data-row]';

// The row itself on the tab shown: the outermost element carrying its id that is drawn. Review's cells carry the id
// too, and Write, kept aside behind Review, has its own row with it.
function first(row: string): HTMLElement | undefined {
  const all = [...document.querySelectorAll<HTMLElement>(`${ROW.slice(0, -1)}="${CSS.escape(row)}"]`)].filter((el) => el.getClientRects().length);
  return all.find((el) => !all.some((other) => other !== el && other.contains(el)));
}

function rowAt(): { row: string; top: number } | undefined {
  for (const f of [0.3, 0.45, 0.6]) {
    const row = document.elementFromPoint(innerWidth / 2, innerHeight * f)?.closest<HTMLElement>(ROW)?.dataset.row;
    const el = row && first(row); // measured the way `target` finds it, never the cell under the point
    if (el) return { row, top: el.getBoundingClientRect().top };
  }
}

// Where the window must be scrolled to for the place: the row's top back where it was, else the scroll position.
function target(place: Place): number {
  const el = place.row ? first(place.row) : undefined;
  return el ? Math.max(0, Math.round(scrollY + el.getBoundingClientRect().top - (place.top ?? 0))) : place.y;
}

export class Places {
  #at: Record<string, Place> = {};
  #frame = 0;
  #letGo = () => this.stop();

  // Every scroll of the window; not while a place is being held, whose scrolls are the app's own.
  note(tab: string, y: number) {
    if (!this.#frame) this.#at[tab] = { y, ...rowAt() };
  }

  // Goes to the tab's place: the top the first time.
  go(tab: string) {
    this.stop();
    const place = this.#at[tab] ?? { y: 0 };
    let height = -1, still = 0, frames = 0, y = place.y;
    const hold = () => {
      const now = document.documentElement.scrollHeight;
      if (now !== height) y = target(place); // the row moves only when something above it changes height
      // Moved while the height stood still: not the tab settling but someone scrolling (the app, a script): let go.
      if (scrollY !== y && now === height) return this.stop();
      if (scrollY !== y) scrollTo(0, y);
      still = now === height ? still + 1 : 0;
      height = now;
      if (still >= 10 || ++frames > 120) return this.stop(); // settled, or two seconds at most
      this.#frame = requestAnimationFrame(hold);
    };
    this.#frame = requestAnimationFrame(hold);
    scrollTo(0, (y = target(place)));
    for (const e of LET_GO) addEventListener(e, this.#letGo, { capture: true, passive: true });
  }

  stop() {
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    for (const e of LET_GO) removeEventListener(e, this.#letGo, { capture: true });
  }
}
