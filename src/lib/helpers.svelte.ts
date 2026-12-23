// Helpers (AR-7): the small signs that show someone new what they can do, each switched on or off in Settings ›
// Helpers and on until switched off. What is kept is the list of helpers switched off, so a helper added later starts on.
// A helper that only hides something does it by a class on <html> and one rule in app.css, as Hide help text does.
import { dayOf, faded, learnt, opened, used, welcomeBack } from './learning';
import { knob } from './knobs';
import { keep, recall } from './remember';

// pencils (AR-7); grip (AR-7c): the grip on a file and the rows lit while one is carried; the equation helper
// (EQ-1): MathLive's field for an equation (∑ Equation's samples went, 2026-12-14); join (AR-7d): History's signs that the base can
// be carried onto another dot; dots (HP-1): the ⋯ on a thing that has a menu; row-keys (HP-2): the
// keys under the row being typed in; drop-cells (HP-3): every Images & files cell outlined, with "Drop here", while
// files are dragged over the page; speaker-list (HP-5): a ▾ on a row's speaker and "Type a letter to pick" atop its
// list; wheel-zoom (HP-5): "Wheel zooms · Shift+wheel scrolls" beside the timeline's − +; learning (HP-6): Learning
// mode, which fades the sign of a helper whose gesture is known (lib/learning.md); pick-keys (2026-12-11):
// "Shift+click ticks a run" in Reuse a file's footer; row-length (SB-30): a pencil on a voice-lane box under the pointer,
// in the length's place, as that box changes the row's length; row-add (AS-19, Kiva 2026-12-17): a row's Add in Write is
// the Add dropdown, and off the plain grey + Add with its form; replies-ask (CM-5, Kiva 2026-12-17): the one-time card
// on the script list's Replies to you asking where they should show (lib/intros.ts `choose`); wiki-add and wiki-dots
// (WK-2, Kiva 2026-12-17: "A and B, pair of helpers"): the wiki page's Add dropdown, and a ⋯ by its title (both on to begin with:
// Kiva 2026-12-17, "I like the 3 dots"); review-select (RM-2, Kiva 2026-12-23): Review's old line "Select any text to
// comment or suggest a change…" as a one-time card on the first row's words (only an intro, like replies-ask).
const HELPERS = ['learning', 'pencils', 'grip', 'dots', 'row-keys', 'row-hold', 'drop-cells', 'speaker-list', 'wheel-zoom', 'visual-equations', 'join', 'pick-keys', 'row-length', 'row-add', 'replies-ask', 'wiki-add', 'wiki-dots', 'review-select'] as const;
export type Helper = (typeof HELPERS)[number];
// The helpers that start off (HP-5, the user's pick): off until switched on, so for these the ones switched on are kept.
const STARTS_OFF: readonly Helper[] = ['speaker-list'];

const KEY = 'helpers-off';
const KEY_ON = 'helpers-on';
const ALL_OFF = 'helpers-all-off'; // 'yes': every helper off by the one switch (HP-7); each keeps its own tick
const WELCOMED = 'welcome-seen'; // 'yes' once the first-open welcome has been answered: this browser's own, as `learning`
const MET = 'helpers-met'; // the helpers that have introduced themselves (HP-8): this browser's own
const LEARNT = 'learning'; // this browser's own, not a setting: how one person has used this one browser
const list = (key: string) => recall(key).split(' ').filter(Boolean);
const today = () => dayOf(Date.now());

class Helpers {
  private off = $state<string[]>(list(KEY));
  private switchedOn = $state<string[]>(list(KEY_ON));

  private allOff = $state(recall(ALL_OFF) === 'yes');
  // Learning mode (HP-6): what this person has used, noted as the app opens, and the signs that had faded by then.
  private before = learnt(recall(LEARNT));
  private learnt = opened(this.before, today());
  private known: readonly string[] = faded(this.learnt);
  /** The welcome card (HP-7): the very first open, or, with Learning mode on, back after a long break. */
  welcome = $state<'first' | 'back' | null>(
    recall(WELCOMED) !== 'yes' ? 'first' : !this.allOff && this.switched('learning') && welcomeBack(this.before, today()) ? 'back' : null,
  );
  /** Turn helpers off was just clicked: its Undo bar shows (screens/Welcome.svelte). */
  undo = $state(false);
  private undoTimer: ReturnType<typeof setTimeout> | undefined;

  /** The one switch for every helper (HP-7). */
  get all(): boolean {
    return !this.allOff;
  }

  /** `offerUndo`: switched off by the welcome's link, which shows an Undo bar for a while. */
  setAll(on: boolean, offerUndo = false): void {
    this.allOff = !on;
    keep(ALL_OFF, on ? '' : 'yes');
    clearTimeout(this.undoTimer);
    this.undo = !on && offerUndo;
    if (this.undo) this.undoTimer = setTimeout(() => (this.undo = false), knob('undo-for', 10000));
    applyHelpers();
  }

  private metList = $state<string[]>(list(MET));
  /** The last gesture used (a new object each time): an intro on screen for it ends (screens/Intro.svelte). */
  did = $state.raw<{ id: Helper } | null>(null);

  /** Whether a helper has introduced itself (HP-8), by its own intro or in the tour's last part. */
  met(id: Helper): boolean {
    return this.metList.includes(id);
  }

  meet(id: Helper): void {
    if (this.met(id)) return;
    this.metList = [...this.metList, id];
    keep(MET, this.metList.join(' '));
  }

  /** The welcome was answered or closed. */
  welcomed(): void {
    this.welcome = null;
    keep(WELCOMED, 'yes');
  }

  /** As switched in Settings › Help and helpers. */
  switched(id: Helper): boolean {
    return STARTS_OFF.includes(id) ? this.switchedOn.includes(id) : !this.off.includes(id);
  }

  /** Faded by Learning mode: switched on, but its gesture was known when the app opened. */
  faded(id: Helper): boolean {
    return this.switched(id) && this.switched('learning') && this.known.includes(id);
  }

  /** Whether the helper's sign shows. */
  on(id: Helper): boolean {
    return !this.allOff && this.switched(id) && !this.faded(id);
  }

  constructor() {
    keep(LEARNT, JSON.stringify(this.learnt)); // the open is noted
  }

  /** The gesture a helper points at was used (with or without its sign). */
  used(id: Helper): void {
    this.did = { id };
    const next = used(this.learnt, id, today());
    if (next) keep(LEARNT, JSON.stringify((this.learnt = next)));
  }

  set(id: Helper, on: boolean): void {
    if (STARTS_OFF.includes(id)) {
      this.switchedOn = this.switchedOn.filter((h) => h !== id).concat(on ? [id] : []);
      keep(KEY_ON, this.switchedOn.join(' '));
    } else {
      this.off = this.off.filter((h) => h !== id).concat(on ? [] : [id]);
      keep(KEY, this.off.join(' '));
    }
    applyHelpers();
  }
}

export const helpers = new Helpers();

// Called once when the app starts, and on every change.
export function applyHelpers(): void {
  for (const id of HELPERS) document.documentElement.classList.toggle(`no-${id}`, !helpers.on(id));
}
