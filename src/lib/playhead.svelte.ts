// The timeline's playhead (RL-3, out of Timeline.svelte): where it is and the block under it, read every frame while
// playing; dragging its dot or the ruler open, and the strip folded (SB-28); ← → on it. See playhead.svelte.md.
import { untrack } from 'svelte';
import type { Player } from './play.svelte';
import type { TimeBlock } from './timeline';
import { EDGE, type TracksScroll } from './timelinescroll.svelte';

// What it reads of the Timeline, as getters (each followed on its own).
type Line = {
  player: Player; canPlay: boolean; blocks: TimeBlock[]; total: number; span: number; hidden: boolean;
  onShow?: (id: string) => void;
};

const SLOP = 4;
export const rowOf = (b: TimeBlock) => (b.kind === 'row' ? b.id : b.after);

export class Playhead {
  #at: Line;
  #scroll: Pick<TracksScroll, 'box' | 'scrollTo'>;
  drag = $state<number | null>(null); // seconds from the top, while dragging
  // Playing, the player's clock read every frame (PB-1; AU-14 for the lit word): its 100 ms tick cut up to 100 ms late,
  // a different amount each time, and skipped short words. `row` keeps a reading from the step before from counting for the new one.
  #frame = $state({ row: '', t: 0 });
  #pointerX = 0;
  #edgeLoop = 0;
  #heldStarted = false; // grabbed while playing or paused: stopping (Esc) while held drops the drag
  #wasOn = false; // playing when grabbed: it plays on from where it's let go (AU-13)
  // SB-28: folded, the strip's press, whether it became a drag, the click after it to swallow, the time under the pointer.
  #pressX: number | null = null;
  scrub = $state(false);
  #swallow = false;
  #ending = false; // a strip drag let go, waiting on the player to get there
  peek = $state<number | null>(null);

  // The block at `t` seconds.
  at = (t: number) => this.#at.blocks.findLast((b) => b.start <= t) ?? this.#at.blocks[0];
  // While the playhead is dragged (#207), the block and the picture under it.
  // Stopped, the playhead rests at the start and the preview shows the first block (SB-25: playing or not, the
  // drawer looks the same); a click on a block moves the playhead there (`pick`).
  readonly now = $derived.by(() => {
    const { player, blocks } = this.#at;
    return this.drag !== null ? this.at(this.drag) : !player.started ? blocks[0] : blocks.find((b) => b.id === player.row) ?? this.at(player.time);
  });
  // Seconds into `now`: dragged, where the playhead is; playing, read every frame (`frame`, PB-1) so a cut shows on
  // the frame it is due; paused, the player's own.
  readonly into = $derived.by(() => {
    const { player } = this.#at, now = this.now, frame = this.#frame;
    return Math.min(this.drag !== null ? this.drag - (now?.start ?? 0) : frame.row === player.row && player.on ? frame.t : player.elapsed, now?.seconds ?? 0);
  });
  // The playhead: playing, from the same reading every frame (Kiva, 2026-12-10: "the play bar isn't moving smoothly";
  // the player's own time moves on its 100 ms tick, ten steps a second).
  readonly headTime = $derived.by(() => {
    const { player } = this.#at, now = this.now;
    return this.drag ?? (player.on && now && this.#frame.row === player.row ? now.start + this.into : player.time);
  });

  // Made while the Timeline is being set up: its effects end with it.
  constructor(at: Line, scroll: Pick<TracksScroll, 'box' | 'scrollTo'>) {
    this.#at = at;
    this.#scroll = scroll;
    $effect(() => {
      const { player } = at;
      if (!player.started || !player.on) return;
      const look = () => {
        this.#frame = { row: player.row, t: player.smooth };
        ask = requestAnimationFrame(look);
      };
      let ask = requestAnimationFrame(look);
      return () => cancelAnimationFrame(ask);
    });
    $effect(() => {
      if (!at.player.started && this.#heldStarted && this.drag !== null) untrack(() => (cancelAnimationFrame(this.#edgeLoop), (this.drag = null)));
    });
    // RL-3a: the drawer folding or opening mid-drag (the tour, SB-5's push and scroll-up) takes away what was held,
    // and its let-go with it: the drag ends there, as if let go. The strip's label goes with the strip.
    let hidden = at.hidden;
    $effect(() => {
      if (at.hidden === hidden) return;
      hidden = at.hidden;
      untrack(() => {
        this.peek = this.#pressX = null;
        if (this.drag !== null && !this.#ending) this.scrub ? this.#letGo(true) : this.drop();
      });
    });
  }

  // The playhead can be dragged (#207, board 80), playing or paused. Grabbing its dot, or pressing anywhere on the
  // ruler, pauses it there (a moving dot is hard to catch); it follows the pointer, and at the tracks' left or right
  // edge the tracks scroll that way; let go, it plays from there. The dot sits above the ruler's times, never on them.
  #timeAt(x: number) {
    const box = this.#scroll.box!, { total, span } = this.#at;
    const b = box.getBoundingClientRect(), r = box.firstElementChild!.getBoundingClientRect();
    return Math.min(total, Math.max(0, ((Math.min(b.right, Math.max(b.left, x)) - r.left) / r.width) * span));
  }
  grab = (e: PointerEvent) => {
    const { canPlay, player } = this.#at;
    if (!canPlay || !this.#scroll.box || this.#at.hidden || e.button !== 0) return; // folding: the ruler is sliding away
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    this.#wasOn = player.on;
    this.#heldStarted = player.started;
    if (player.on) player.toggle();
    this.drag = this.#timeAt((this.#pointerX = e.clientX));
    this.#edgeLoop = requestAnimationFrame(this.#edge);
  };
  move = (e: PointerEvent) => this.drag !== null && (this.drag = this.#timeAt((this.#pointerX = e.clientX)));
  #edge = () => {
    const box = this.#scroll.box, x = this.#pointerX;
    if (this.drag === null || !box) return;
    const b = box.getBoundingClientRect();
    const by = x < b.left + EDGE ? x - b.left - EDGE : x > b.right - EDGE ? x - b.right + EDGE : 0;
    if (by) (this.#scroll.scrollTo(box.scrollLeft + Math.sign(by) * Math.min(24, 2 + Math.abs(by) / 3)), (this.drag = this.#timeAt(x)));
    this.#edgeLoop = requestAnimationFrame(this.#edge);
  };
  drop = () => {
    if (this.drag === null) return;
    cancelAnimationFrame(this.#edgeLoop);
    const time = this.drag, { player } = this.#at;
    this.drag = null;
    void Promise.resolve(player.cue(time)).then(() => this.#wasOn && !player.on && player.toggle());
  };
  // From the keyboard, the dot's ← and → jump 5 s, Home and End go to the start and the end (SB-25: no Stop).
  nudge = (e: KeyboardEvent) => {
    const by = ({ ArrowLeft: -5, ArrowRight: 5, Home: -Infinity, End: Infinity } as Record<string, number>)[e.key];
    const { canPlay, player, total } = this.#at;
    if (!by || !canPlay) return;
    e.preventDefault();
    player.cue(Math.min(Math.max(0, this.headTime + by), Math.max(0, total - 0.01)));
  };

  // SB-28 (Kiva, 2026-12-10, option A of https://claude.ai/artifact/4dcAq2Wvm61Prt5NWViCYT): folded, a drag along
  // the strip moves the playhead, and the script with it (a row comes into view as the playhead enters it); a plain
  // click still opens the drawer. The press becomes a drag once it has moved SLOP px: only then is the pointer
  // captured and the playing paused, and the click that follows the let-go is swallowed. `peek` is the time under
  // the pointer, for the label over the strip; `scrub` keeps the preview on show until the player is there.
  reachDown = (e: PointerEvent) => e.button === 0 && (this.#pressX = e.clientX);
  reachMove = (e: PointerEvent) => {
    const { total, span, player, onShow } = this.#at;
    const el = e.currentTarget as HTMLElement, r = el.getBoundingClientRect();
    const t = Math.min(Math.max(0, total - 0.01), Math.max(0, ((e.clientX - r.left) / (r.width || 1)) * span));
    this.peek = t;
    if (this.#pressX === null || !(e.buttons & 1)) return void (this.#pressX = null);
    if (!this.scrub) {
      if (Math.abs(e.clientX - this.#pressX) <= SLOP) return;
      el.setPointerCapture(e.pointerId);
      this.scrub = true;
      this.#wasOn = player.on;
      this.#heldStarted = player.started;
      if (player.on) player.toggle();
    }
    const before = this.drag === null ? null : this.at(this.drag);
    this.drag = t;
    const b = this.at(t);
    if (b && b !== before) onShow?.(rowOf(b));
  };
  reachUp = () => this.#letGo(false);
  // `early`: ended by the drawer opening (RL-3a), the button is still down, over the bar: its click is the drag's too.
  #letGo(early: boolean) {
    this.#pressX = null;
    if (!this.scrub || this.#ending) return;
    this.#ending = this.#swallow = true;
    const clear = () => setTimeout(() => (this.#swallow = false)); // the click comes before this; from the keyboard none is ever swallowed
    if (early) addEventListener('pointerup', clear, { once: true, capture: true });
    else clear();
    const time = this.drag, { canPlay, player } = this.#at;
    void Promise.resolve(time !== null && canPlay ? player.cue(time) : null)
      .finally(() => ((this.drag = null), (this.scrub = this.#ending = false)))
      .then(() => this.#wasOn && !player.on && player.toggle());
  }
  reachLeave = () => this.scrub || ((this.peek = null), (this.#pressX = null));
  // The bar's click after a drag along the strip is the drag's, not a fold: true when it was swallowed.
  swallowed = () => (this.#swallow ? ((this.#swallow = false), true) : false);
  // Folded, ← and → on the bar step the playhead a block at a time.
  barKey = (e: KeyboardEvent) => {
    const by = ({ ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[e.key];
    const { hidden, blocks, canPlay, player, onShow } = this.#at, now = this.now;
    const b = by && hidden && now ? blocks[blocks.indexOf(now) + by] : null;
    if (!b) return;
    e.preventDefault();
    if (canPlay) player.pick(b.id);
    onShow?.(rowOf(b));
  };
}
