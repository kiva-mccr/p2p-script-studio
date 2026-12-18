<script lang="ts">
  import IcMinus from '@lucide/svelte/icons/minus';
  import IcPlus from '@lucide/svelte/icons/plus';
  import Icon from './Icon.svelte';
  import Window from './Window.svelte';
  import { onDestroy, onMount, untrack } from 'svelte';
  import { opens } from '../lib/opening.svelte';
  import { NO_EDIT, type ClipEdit } from '../lib/clipedit';
  import { dragged, sameView, zoomed, type SplatView } from '../lib/splatview';
  import type { SplatStage } from '../lib/splat';

  // The Edit window of a Gaussian splat (GS-1, Kiva's Go 2026-12-18, mock-up
  // https://claude.ai/artifact/J1CLN6igcuvS3jYEQEF6tb): the splat drawn live on a stage, dragged to look around, − / +
  // (or the wheel) to come nearer, and Use this view to keep the view the row shows. Done, ×, Esc or a click outside
  // hand the edit back to the row, which writes it on the file's line (one Ctrl+Z takes it back).
  // `url` is the file's blob URL; `seconds` the row's length when known.
  let { name, url, row, start, seconds = null, onDone }: {
    name: string; url: string; row: number; start: ClipEdit | null; seconds?: number | null; onDone: (edit: ClipEdit) => void;
  } = $props();
  opens('window: Edit splat');

  let edit = $state<ClipEdit>({ ...NO_EDIT });
  onMount(() => (edit = structuredClone($state.snapshot(start) ?? NO_EDIT)));
  const finish = () => onDone($state.snapshot(edit));

  let canvas = $state<HTMLCanvasElement>();
  let stage: SplatStage | null = null;
  let look = $state<SplatView | null>(null); // where the stage looks from now
  let phase = $state<'loading' | 'ready' | 'failed'>('loading');
  const kept = $derived(edit.view);
  const keptNow = $derived(!!look && sameView(look, kept));

  onMount(() => {
    let gone = false;
    void import('../lib/splat').then(async ({ SplatStage }) => {
      if (gone || !canvas) return;
      stage = new SplatStage(canvas);
      fit();
      await stage.load(url, name);
      if (gone) return;
      look = untrack(() => edit.view) ?? stage.first;
      stage.look($state.snapshot(look));
      await stage.settled();
      if (!gone) phase = 'ready';
    }).catch(() => !gone && (phase = 'failed'));
    const sizer = new ResizeObserver(([e]) => ((shown = { w: e.contentRect.width, h: e.contentRect.height }), fit()));
    if (canvas) sizer.observe(canvas);
    return () => ((gone = true), sizer.disconnect());
  });
  onDestroy(() => stage?.destroy());
  // The canvas's size as shown, from its ResizeObserver (never read while the window is being made).
  let shown = { w: 0, h: 0 };
  function fit() {
    if (!stage || !shown.w) return;
    const k = Math.min(2, devicePixelRatio || 1);
    stage.size(Math.round(shown.w * k), Math.round(shown.h * k));
  }
  $effect(() => {
    const v = $state.snapshot(look); // read first: with no stage yet, it must still be followed
    stage?.look(v);
  });

  // Dragging looks around: across the stage's height is half a turn.
  let from: { x: number; y: number; id: number } | null = null;
  function down(e: PointerEvent) {
    if (!look || e.button !== 0) return;
    from = { x: e.clientX, y: e.clientY, id: e.pointerId };
    canvas?.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (!from || e.pointerId !== from.id || !look || !canvas) return;
    look = dragged(look, e.clientX - from.x, e.clientY - from.y, shown.h);
    from = { ...from, x: e.clientX, y: e.clientY };
  }
  const up = () => (from = null);
  const zoom = (steps: number) => look && (look = zoomed(look, steps));
  function wheel(e: WheelEvent) {
    e.preventDefault();
    zoom(-Math.sign(e.deltaY));
  }
  // Keys on the focused stage: the arrows look around, + and − come nearer or go back.
  function key(e: KeyboardEvent) {
    if (!look || !canvas) return;
    const step = e.shiftKey ? 45 : 10, h = shown.h / 180;
    const moves: Record<string, () => SplatView | false> = {
      ArrowLeft: () => dragged(look!, step * h, 0, shown.h),
      ArrowRight: () => dragged(look!, -step * h, 0, shown.h),
      ArrowUp: () => dragged(look!, 0, -step * h, shown.h),
      ArrowDown: () => dragged(look!, 0, step * h, shown.h),
      '+': () => zoomed(look!, 1), '=': () => zoomed(look!, 1), '-': () => zoomed(look!, -1),
    };
    const next = moves[e.key]?.();
    if (!next) return;
    e.preventDefault();
    look = next;
  }

  const useView = () => look && (edit.view = $state.snapshot(look));
  function reset() {
    edit.view = undefined;
    look = stage?.first ?? null;
  }
  const secs = (s: number) => `${Math.round(s * 10) / 10} s`;
</script>

<Window labelledby="splat-title" width={940} gap={48} onClose={finish} data-edit-splat>
  {#snippet top()}
    <h2 id="splat-title">Edit <span data-hide>{name}</span> <span class="row">· row {row}</span></h2>
    <button class="link" disabled={phase !== 'ready'} onclick={reset}>Reset the view</button>
  {/snippet}
  <div class="body">
    <div class="left">
      <div class="stage">
        <canvas bind:this={canvas} tabindex="0" aria-label="The splat: drag or use the arrow keys to look around, + and − to come nearer"
          onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onwheel={wheel} onkeydown={key}></canvas>
        {#if phase !== 'ready'}
          <span class="tag" role="status">{phase === 'failed' ? 'This splat can’t be drawn here.' : 'Reading the splat…'}</span>
        {:else}
          <span class="tag hint">Drag to look around</span>
        {/if}
        <span class="zoom">
          <button aria-label="Nearer" disabled={phase !== 'ready'} onclick={() => zoom(1)}><Icon of={IcPlus} size={16} /></button>
          <button aria-label="Further" disabled={phase !== 'ready'} onclick={() => zoom(-1)}><Icon of={IcMinus} size={16} /></button>
        </span>
      </div>
    </div>
    <div class="side">
      <div class="group" role="group" aria-labelledby="splat-view">
        <span class="cap" id="splat-view">View</span>
        <button class="use" disabled={phase !== 'ready'} aria-pressed={keptNow} onclick={useView}>{keptNow ? 'This view is kept' : 'Use this view'}</button>
        <span class="help">Look around, then press it. The row shows this one view, like a photo, for the row’s whole time.</span>
      </div>
      <p class="sum" role="status">
        {kept ? 'The row shows the view you kept.' : 'The row shows the splat from the front until you keep a view.'}
        {#if seconds}<span class="whole">On the timeline: {secs(seconds)} (the row’s own length).</span>{/if}
      </p>
    </div>
  </div>
  <div class="foot">
    <span class="help">Used by the row’s tile, the timeline and the exports. The file itself is never changed. · ← → ↑ ↓ look around · + − nearer</span>
    <button class="done" onclick={finish}>Done</button>
  </div>
</Window>

<style>
  button { font: inherit; cursor: pointer; }
  h2 { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .row { font-weight: 400; font-size: var(--text-m); color: var(--muted); }
  .link { border: 0; background: none; color: var(--accent); font-size: var(--text-m); padding: 8px; }
  .link:disabled { color: var(--muted); cursor: default; }
  .body { display: flex; flex-wrap: wrap; gap: 20px; padding: 20px; }
  .left { flex: 3 1 420px; min-width: 0; }
  .stage { position: relative; border-radius: var(--radius-l); overflow: hidden; background: var(--black); line-height: 0; }
  canvas { display: block; width: 100%; aspect-ratio: 16 / 9; cursor: grab; touch-action: none; }
  canvas:active { cursor: grabbing; }
  .tag { position: absolute; left: 10px; top: 10px; padding: 3px 8px; border-radius: var(--radius-s); background: var(--ink-a72); color: var(--white);
    font-size: var(--text-s); line-height: 1.4; pointer-events: none; }
  .zoom { position: absolute; right: 10px; bottom: 10px; display: flex; flex-direction: column; gap: 4px; }
  .zoom button { display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; padding: 0; border: 1px solid var(--line-strong);
    border-radius: var(--radius-m); background: var(--ground); }
  .zoom button:hover:not(:disabled) { background: var(--tray); }
  .side { flex: 1 1 220px; display: flex; flex-direction: column; gap: 16px; }
  .group { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .cap { font-size: var(--text-xs); font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; color: var(--muted); }
  .use { min-height: 34px; padding: 7px 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--ground); font-size: var(--text-m); }
  .use:hover:not(:disabled) { background: var(--tray); }
  .use[aria-pressed='true'] { border-color: var(--accent); background: var(--accent-tint); color: var(--accent-dark); }
  .help { font-size: var(--text-s); color: var(--muted); line-height: 1.4; }
  .sum { margin: auto 0 0; padding: 10px 12px; border-radius: var(--radius-l); background: var(--accent-tint); color: var(--accent-dark); line-height: 1.4; }
  .sum .whole { display: block; color: var(--muted); font-size: var(--text-s); }
  .foot { display: flex; align-items: center; gap: 12px; padding: 12px 20px; border-top: 1px solid var(--tray); }
  .foot .help { flex: 1; }
  .done { min-height: 34px; padding: 7px 16px; border: 0; border-radius: var(--radius-m); background: var(--accent); color: var(--white); font-size: var(--text-m); }
</style>
