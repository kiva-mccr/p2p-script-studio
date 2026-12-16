<script lang="ts">
  import IcMinus from '@lucide/svelte/icons/minus';
  import IcPlus from '@lucide/svelte/icons/plus';
  import Icon from './Icon.svelte';
  import { keys } from '../lib/keys';
  import { outside } from '../lib/outside';
  import { LEAST, MOST, pace, secs, snapTo } from '../lib/timeline';
  import { NEAR_PX } from '../lib/snaps';

  // SB-30 (the user's design, 2026-12-14): a row's length set by hand, opened by a click on its box in the timeline's
  // voice lane. − and + step half seconds, the number double-clicked takes a typed length, the blue edge at the row's
  // end drags it (shown as it moves through `onPreview`, written on letting go). Fixed in size and pinned at the
  // row's start, so + stays under the pointer as the row grows; over a row too narrow for it, it sits just above.
  // `start`, `seconds`: the row on the tracks; `pxPer`: the tracks' pixels a second. `warn`: the length overrides a
  // take or a read time (amber). `box`: the voice lane's box that opened it, which counts as inside.
  // `snaps` (step 5, lib/snaps.ts): the timeline's snapping points; the dragged end lands on one within 8 px (Alt: exact),
  // shown by a dashed blue edge.
  let { start, seconds, pxPer, warn, box, snaps = [], onSet, onPreview, onClose }: {
    start: number; seconds: number; pxPer: number; warn: boolean; box: () => Element | null; snaps?: number[];
    onSet: (seconds: number) => void; onPreview: (seconds: number | null) => void; onClose: () => void;
  } = $props();

  const WIDTH = 104; // the control's own width, px
  let typing = $state<string | null>(null);
  let drag: { x: number; from: number; per: number } | null = null;
  let dragged = $state<number | null>(null);
  let snapped = $state(false);
  let edge = $state<HTMLElement>();
  const now = $derived(dragged ?? seconds);
  const above = $derived(now * pxPer < WIDTH + 16);

  $effect(() => keys.on({ Escape: () => (onClose(), true) }));

  const down = () => onSet(Math.max(LEAST, Math.ceil(now * 2) / 2 - 0.5));
  const up = () => onSet(Math.min(MOST, Math.floor(now * 2) / 2 + 0.5));

  function grab(e: PointerEvent) {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drag = { x: e.clientX, from: seconds, per: pxPer }; // the scale at the grab: the Timeline holds it while dragging
  }
  function move(e: PointerEvent) {
    if (!drag || !drag.per) return;
    const want = drag.from + (e.clientX - drag.x) / drag.per, from = drag.from;
    const at = e.altKey ? null : snapTo(start + want, snaps.filter((p) => p > start + LEAST - 1e-6 && Math.abs(p - start - from) > 1e-6), NEAR_PX / drag.per);
    snapped = at !== null;
    dragged = at !== null ? pace(at - start, 0.01) : pace(want, e.altKey ? 0.1 : 0.5);
    onPreview(dragged);
  }
  function drop(e: PointerEvent) {
    if (!drag) return;
    const cancelled = e.type === 'pointercancel';
    drag = null;
    const to = dragged;
    dragged = null;
    snapped = false;
    onPreview(null);
    if (!cancelled && to !== null && to !== seconds) onSet(to);
  }
  function nudge(e: KeyboardEvent) {
    if (e.key === 'ArrowLeft') (e.preventDefault(), down());
    if (e.key === 'ArrowRight') (e.preventDefault(), up());
  }

  function type(e: KeyboardEvent) {
    if (e.key === 'Enter') (e.preventDefault(), (e.currentTarget as HTMLInputElement).blur());
    if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), (typing = null));
  }
  function typed() {
    if (typing === null) return;
    const n = parseFloat(typing.replace(',', '.'));
    typing = null;
    if (n > 0) onSet(pace(n));
  }
  const focus = (node: HTMLInputElement) => (node.focus(), node.select());
</script>

<div class="pace" class:warn class:above style:left="{start * pxPer}px" {@attach outside(onClose, box, () => edge ?? null)} role="group" aria-label="Row length">
  <button class="step" aria-label="Shorter by half a second" onclick={down}><Icon of={IcMinus} size={12} /></button>
  {#if typing !== null}
    <input aria-label="Row length in seconds" inputmode="decimal" bind:value={typing} onkeydown={type} onblur={typed} {@attach focus} />
  {:else}
    <button class="num" title="Double-click to type a length" aria-label="{secs(now)}: press Enter to type a length"
      ondblclick={() => (typing = String(Math.round(now * 10) / 10))} onkeydown={(e) => e.key === 'Enter' && (e.preventDefault(), (typing = String(Math.round(now * 10) / 10)))}>{secs(now)}</button>
  {/if}
  <button class="step" aria-label="Longer by half a second" onclick={up}><Icon of={IcPlus} size={12} /></button>
</div>
<button class="edge" class:snapped bind:this={edge} style:left="{(start + now) * pxPer}px" aria-label="Drag to change the row's length; the arrow keys step it" title="Drag to change the row's length"
  onpointerdown={grab} onpointermove={move} onpointerup={drop} onpointercancel={drop} onkeydown={nudge}><span></span></button>

<style>
  .pace { position: absolute; top: 2px; z-index: 5; width: 104px; height: 28px; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: 2px; padding: 0 2px; border: 2px solid var(--accent); border-radius: var(--radius-m); background: var(--ground); box-shadow: var(--pop-shadow); font-size: var(--text-s); }
  .pace.above { top: -30px; }
  .pace.warn { border-color: var(--flag-mark); background: var(--flag-tint); color: var(--flag); }
  .step { width: 22px; height: 22px; min-height: 0; padding: 0; display: inline-flex; align-items: center; justify-content: center; border: 0; border-radius: var(--radius-s); background: var(--tray); color: var(--ink); }
  .step:hover { background: var(--accent-tint-strong); }
  .num { flex: 1; min-width: 0; min-height: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; font-variant-numeric: tabular-nums; cursor: text; white-space: nowrap; }
  input { width: 44px; min-width: 0; height: 20px; padding: 0; box-sizing: border-box; border: 1px solid var(--accent); border-radius: var(--radius-s); font: inherit; font-weight: 600; text-align: center; font-variant-numeric: tabular-nums; }
  .edge { position: absolute; top: 2px; z-index: 4; width: 12px; height: 28px; min-height: 0; margin-left: -12px; padding: 0; display: flex; align-items: center; justify-content: center; border: 0; background: none; cursor: ew-resize; touch-action: none; }
  .edge span { width: 4px; height: 18px; border-radius: var(--radius-s); background: var(--accent); }
  /* On a snapping point: the timeline's one guide, a dashed blue line (step 5). */
  .edge.snapped span { width: 0; height: 28px; border-left: 2px dashed var(--accent); border-radius: 0; background: none; }
</style>
