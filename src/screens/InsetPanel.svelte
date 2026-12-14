<script lang="ts">
  import IcX from '@lucide/svelte/icons/x';
  import Icon from './Icon.svelte';
  import { CORNERS, secs, type Corner, type InsetClip, type InsetSize } from '../lib/timeline';

  // AS-22: the picked inset clip's panel, under the tracks where a block's panel shows (Kiva's picks, 2026-12-14: one
  // of four corners and small, medium or large now; dragging it anywhere later). Its cut, speed and crop are its Files
  // line's, in its row's Edit window: "Show its row" goes there.
  let { clip, number, onSet, onFree, onShow, onDrop }: {
    clip: InsetClip; number: number; onSet: (corner: Corner, size: InsetSize) => void; onFree: () => void; onShow: () => void; onDrop: () => void;
  } = $props();
  const SIZES: [InsetSize, string][] = [['small', 'S'], ['medium', 'M'], ['large', 'L']];
</script>

<div class="panel">
  <div class="line">
    <strong>Inset <span data-hide>{clip.path.split('/').at(-1)}</span> · {secs(clip.seconds)}</strong>
    <span class="muted">from row {number}{clip.from ? `, ${secs(clip.from)} in` : ''}</span>
    {#if clip.for}<button class="link small-text" onclick={onFree}>Back to its own length</button>{/if}
    <span class="grow"></span>
    <button class="plain" onclick={onShow}>Show its row</button>
    <button class="plain" onclick={onDrop}><Icon of={IcX} size={14} /> Remove</button>
  </div>
  <div class="line">
    <span class="segs" role="group" aria-label="Corner">
      {#each CORNERS as c (c)}
        <button aria-pressed={clip.corner === c} class:on={clip.corner === c} onclick={() => onSet(c, clip.size)}>{c[0].toUpperCase() + c.slice(1)}</button>
      {/each}
    </span>
    <span class="segs" role="group" aria-label="Size">
      {#each SIZES as [s, label] (s)}
        <button aria-pressed={clip.size === s} class:on={clip.size === s} title={s[0].toUpperCase() + s.slice(1)} onclick={() => onSet(clip.corner, s)}>{label}</button>
      {/each}
    </span>
    <span class="help">Plays in a small box over the picture, without its sound. Drag it along the inset track to move it (it goes to the row under it), or its end to trim it.</span>
  </div>
</div>

<style>
  .panel { margin-top: 14px; padding: 12px 14px; border-radius: var(--radius-xl); background: var(--surface-sunken); display: flex; flex-direction: column; gap: 10px; }
  .line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; font-size: var(--text-m); }
  .muted { color: var(--muted); }
  .grow { flex: 1; }
  .small-text { font-size: var(--text-s); }
  .segs { display: inline-flex; gap: 2px; padding: 3px; border-radius: var(--radius-xl); background: var(--line); }
  .segs button { min-height: 34px; padding: 0 12px; border: 0; border-radius: var(--radius-l); background: none; font-size: var(--text-m); font-weight: 500; }
  .segs button.on { background: var(--white); box-shadow: var(--shadow-1); }
  .plain { display: inline-flex; align-items: center; gap: 4px; min-height: 40px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); background: var(--white); font-size: var(--text-m); font-weight: 500; }
  .help { flex-basis: 100%; font-size: var(--text-s); color: var(--muted); }
</style>
