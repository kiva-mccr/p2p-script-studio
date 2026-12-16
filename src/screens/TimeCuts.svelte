<script lang="ts">
  import { secs, snapTo, type Shot } from '../lib/timeline';
  import { NEAR_PX } from '../lib/snaps';

  // AS-28 (unification step 2, Kiva's go 2026-12-16; Kiva 2026-12-14: "sequence via a duration marker as well as
  // words"): a row's sequence as a bar the length of the row, a part for each picture, and a line where each picture
  // after the first starts. Drag a line (or focus it and press ← →, Shift for a whole second) to cut there at a time;
  // a cut at a time is drawn solid with a dot, one on a word or an equal share dashed. Delete on a cut at a time takes
  // it off. `shots`: the pictures' turns (the layout's, so the bar shows what plays); `at`: the row's cuts at a time.
  // `snaps` (step 5, lib/snaps.ts): the timeline's snapping points, seconds from the row's start; a dragged line lands on
  // one within 8 px (Alt: exact), shown by the dashed blue guide.
  let { shots, seconds, at, first, snaps = [], readOnly = false, onMove, onDrop }: {
    shots: Shot[]; seconds: number; at: number[]; first: number; snaps?: number[]; readOnly?: boolean;
    onMove: (k: number, to: number) => void; onDrop: (t: number) => void;
  } = $props();

  const STEP = 0.1, GAP = 0.1;
  const round = (t: number) => Math.round(t / STEP) * STEP;
  const timed = (t: number) => at.some((x) => Math.abs(x - t) < 0.001);
  let bar = $state<HTMLElement>();
  let held = $state<{ k: number; to: number; snapped?: boolean } | null>(null);
  // Where line `k` (the start of picture k, from 1) may go: between the lines around it.
  const room = (k: number) => [shots[k - 1].start + GAP, (k + 1 < shots.length ? shots[k + 1].start : seconds) - GAP];
  const fit = (k: number, t: number) => { const [lo, hi] = room(k); return Math.min(hi, Math.max(lo, round(t))); };
  const pct = (t: number) => (t / seconds) * 100;

  function press(e: PointerEvent, k: number) {
    if (readOnly || e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    held = { k, to: shots[k].start };
  }
  function drag(e: PointerEvent) {
    if (!held || !bar) return;
    const r = bar.getBoundingClientRect(), t = ((e.clientX - r.left) / r.width) * seconds, [lo, hi] = room(held.k), was = shots[held.k].start;
    const near = e.altKey ? null : snapTo(t, snaps.filter((p) => p >= lo && p <= hi && Math.abs(p - was) > 1e-6), (NEAR_PX / r.width) * seconds);
    held = near !== null ? { k: held.k, to: near, snapped: true } : { k: held.k, to: fit(held.k, t) };
  }
  function letGo() {
    const h = held;
    held = null;
    if (h && Math.abs(h.to - shots[h.k].start) >= STEP / 2) onMove(h.k, h.to);
  }
  function key(e: KeyboardEvent, k: number) {
    if (readOnly) return;
    const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (by) {
      e.preventDefault();
      const to = fit(k, shots[k].start + by * (e.shiftKey ? 1 : STEP));
      if (Math.abs(to - shots[k].start) >= STEP / 2) onMove(k, to);
    } else if ((e.key === 'Delete' || e.key === 'Backspace') && timed(shots[k].start)) {
      e.preventDefault();
      onDrop(shots[k].start);
    }
  }
  const startOf = (k: number) => (held?.k === k ? held.to : shots[k].start);
</script>

<div class="bar" bind:this={bar}>
  {#each shots as _, k (k)}
    {@const from = startOf(k)}
    {@const to = k + 1 < shots.length ? startOf(k + 1) : seconds}
    <span class="part" style:left="{pct(from)}%" style:width="{pct(to - from)}%"><span class="num">{first + k + 1}</span></span>
  {/each}
  {#each shots as s, k (k)}
    {#if k > 0}
      {@const t = startOf(k)}
      <button class="cut" class:timed={timed(s.start)} class:held={held?.k === k} style:left="{pct(t)}%" disabled={readOnly}
        aria-label="Picture {first + k + 1} starts at {secs(t)}{timed(s.start) ? ', cut at a time' : ''}: drag, or ← → to move{timed(s.start) ? ', Delete to take it off' : ''}"
        onpointerdown={(e) => press(e, k)} onpointermove={drag} onpointerup={letGo} onpointercancel={() => (held = null)} onkeydown={(e) => key(e, k)}>
        {#if held?.k === k}<span class="when">{secs(t)}</span>{/if}
      </button>
    {/if}
  {/each}
  {#if held?.snapped}<span class="guide" data-snapped style:left="{pct(held.to)}%"></span>{/if}
</div>

<style>
  .bar { position: relative; flex: 1 1 320px; min-width: 240px; height: 30px; border-radius: var(--radius-m); background: var(--line); touch-action: none; }
  .part { position: absolute; top: 3px; bottom: 3px; box-sizing: border-box; padding: 0 6px; border-left: 3px solid transparent; display: flex; align-items: center; font-size: var(--text-xs); color: var(--muted); overflow: hidden; }
  .num { font-weight: 600; }
  .cut { position: absolute; top: -3px; bottom: -3px; width: 16px; margin-left: -8px; padding: 0; border: 0; background: none; cursor: ew-resize; }
  .cut::before { content: ''; position: absolute; left: 7px; top: 0; bottom: 0; border-left: 2px dashed var(--accent); }
  .cut.timed::before { border-left-style: solid; }
  .cut.timed::after { content: ''; position: absolute; left: 4px; top: -4px; width: 8px; height: 8px; border-radius: var(--round); background: var(--accent); }
  .cut:disabled { cursor: default; }
  /* On a snapping point: the timeline's one guide (step 5), past the bar's edges. */
  .guide { position: absolute; top: -8px; bottom: -8px; border-left: 2px dashed var(--accent); pointer-events: none; }
  .when { position: absolute; bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%); padding: 1px 6px; border-radius: var(--radius-s); background: var(--ink); color: var(--white); font-size: var(--text-xs); white-space: nowrap; }
</style>
