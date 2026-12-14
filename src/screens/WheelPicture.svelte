<script lang="ts">
  import IcMinus from '@lucide/svelte/icons/minus';
  import Icon from './Icon.svelte';
  import IcPlus from '@lucide/svelte/icons/plus';
  // The working picture of the `wheel-zoom` helper in Settings › Help and helpers (HP-5, mock-up
  // https://claude.ai/artifact/51Q4JFPknsPeQhqwLem8Ph): a made-up timeline the wheel really zooms, with the
  // timeline's own brake (lib/wheelzoom.md), and Shift+wheel scrolls. `on`: the grey words beside − +. Nothing here
  // touches a script. See HelperSettings.md.
  import { wheelZoom } from '../lib/wheelzoom';

  let { on }: { on: boolean } = $props();

  const SECONDS = [8, 6, 5, 9, 4, 7];
  const MAX = 8;
  let zoom = $state(1);
  let said = $state('');

  function zoomBy(f: number): boolean {
    const to = Math.min(MAX, Math.max(1, zoom * f));
    if (to === zoom) return ((said = f > 1 ? 'As close as it goes.' : 'The whole of it is in view.'), false);
    zoom = to;
    said = `Zoom ${to * 100}%.`;
    return true;
  }
</script>

<div class="tl">
  <div class="top"><strong>Timeline</strong><span class="sum">0:39</span>
    <span class="words">{#if on}Wheel zooms · Shift+wheel scrolls{/if}</span>
    <span class="zoom" role="group" aria-label="Zoom">
      <button aria-label="Zoom out" disabled={zoom <= 1} onclick={() => zoomBy(1 / 2)}><Icon of={IcMinus} /></button>
      <button aria-label="Zoom in" disabled={zoom >= MAX} onclick={() => zoomBy(2)}><Icon of={IcPlus} /></button>
    </span>
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="tracks thing" tabindex="0" role="group" aria-label="Tracks" use:wheelZoom={{ zoomIn: () => zoomBy(2), zoomOut: () => zoomBy(1 / 2) }}>
    <div class="in" style:width="{zoom * 100}%">
      {#each SECONDS as s, i (i)}<span class="blk" class:now={i === 1} style:flex-grow={s}>Row {i + 1}</span>{/each}
    </div>
  </div>
</div>
<span class="say help" aria-live="polite">{said || (on
  ? 'The grey words say what the wheel does here. Try it on the tracks.'
  : 'Turn the wheel on the tracks: it zooms. Shift+wheel scrolls. Nothing says so.')}</span>

<style>
  .tl { align-self: stretch; min-width: 0; padding: 8px 10px 10px; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--ground); }
  .top { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; font-size: var(--text-m); }
  .sum { color: var(--muted); font-variant-numeric: tabular-nums; }
  .words { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: right; font-size: var(--text-s); color: var(--muted); }
  .zoom { flex: none; display: inline-flex; gap: 2px; }
  .zoom button { width: 28px; height: 28px; min-height: 0; padding: 0; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--ground); font-size: var(--text-l); }
  .zoom button:disabled { opacity: 0.4; }
  .tracks { overflow-x: auto; overscroll-behavior: contain; padding: 6px; border: 1px solid var(--line); border-radius: var(--radius-m); background: color-mix(in srgb, var(--line) 35%, var(--ground)); }
  .in { display: flex; gap: 3px; }
  .blk { flex: 1 0 0; min-width: 0; min-height: 30px; box-sizing: border-box; padding: 6px 8px; overflow: hidden; border-radius: var(--radius-s); background: color-mix(in srgb, var(--accent) 22%, var(--ground)); font-size: var(--text-s); white-space: nowrap; }
  .blk.now { background: color-mix(in srgb, var(--accent) 40%, var(--ground)); }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
</style>
