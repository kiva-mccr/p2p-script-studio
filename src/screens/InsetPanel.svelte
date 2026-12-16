<script lang="ts">
  import IcX from '@lucide/svelte/icons/x';
  import IcPencil from '@lucide/svelte/icons/pencil';
  import Icon from './Icon.svelte';
  import { CORNERS, secs, type Corner, type InsetClip, type InsetSize } from '../lib/timeline';

  // AS-22: the picked inset clip's controls (Kiva's picks, 2026-12-14: one of four corners and small, medium or large).
  // Its cut, speed and crop are its Files line's, set in its own Edit window (Edit…).
  // Kiva (2026-12-14): Edit… opens the clip's own Edit window; its delay (`from`) is typed here, and by default it
  // waits for a clip running on under its row (the toggle sets `over`).
  // AS-25 (Kiva, 2026-12-16): the corners and sizes are the common places; the frame puts it anywhere.
  // AS-26 (direction C): it sits in its row's "On top of the picture" section (OnTopPanel.svelte), under the frame
  // and the time strip, so it has neither; `number` is its place's number there.
  let { clip, number, onSet, onFree, onEdit, onDelay, onOver, onDrop }: {
    clip: InsetClip; number: number; onSet: (corner: Corner, size: InsetSize) => void; onFree: () => void; onEdit: () => void;
    onDelay: (from: number) => void; onOver: (over: boolean) => void; onDrop: () => void;
  } = $props();
  const SIZES: [InsetSize, string][] = [['small', 'S'], ['medium', 'M'], ['large', 'L']];
</script>

<div class="panel">
  <div class="line">
    <strong><span class="chip">{number}</span> <span data-hide>{clip.path.split('/').at(-1)}</span> · {secs(clip.seconds)}</strong>
    <span class="muted">starts</span>
    <input class="delay" type="number" min="0" step="0.1" aria-label="Delay in seconds" value={clip.from}
      onchange={(e) => { const v = Number(e.currentTarget.value); if (Number.isFinite(v) && v >= 0) onDelay(Math.round(v * 10) / 10); }} />
    <span class="muted">s after the row</span>
    <label class="muted wait"><input type="checkbox" checked={!clip.over} onchange={(e) => onOver(!e.currentTarget.checked)} /> a clip running on ends</label>
    {#if clip.for}<button class="link small-text" onclick={onFree}>Back to its own length</button>{/if}
    <span class="grow"></span>
    <button class="plain" onclick={onEdit}><Icon of={IcPencil} size={14} /> Edit…</button>
    <button class="plain" title="Remove from the picture" aria-label="Remove" onclick={onDrop}><Icon of={IcX} size={14} /></button>
  </div>
  <div class="line">
    <span class="segs" role="group" aria-label="Corner">
      {#each CORNERS as c (c)}
        <button aria-pressed={!clip.box && clip.corner === c} class:on={!clip.box && clip.corner === c} onclick={() => onSet(c, clip.size)}>{c[0].toUpperCase() + c.slice(1)}</button>
      {/each}
    </span>
    <span class="segs" role="group" aria-label="Size">
      {#each SIZES as [s, label] (s)}
        <button aria-pressed={!clip.box && clip.size === s} class:on={!clip.box && clip.size === s} title={s[0].toUpperCase() + s.slice(1)} onclick={() => onSet(clip.corner, s)}>{label}</button>
      {/each}
    </span>
    {#if clip.box}<span class="muted" data-place-free>Placed by hand</span>{/if}
    <span class="help">Plays in a small box over the picture, without its sound. Pick a corner and size, or drag its box in the frame anywhere. Clips in different places show together; clips in one place take turns.</span>
  </div>
</div>

<style>
  .panel { padding-top: 10px; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 10px; }
  .line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; font-size: var(--text-m); }
  .chip { display: inline-grid; place-items: center; width: 18px; height: 18px; border-radius: var(--round); background: var(--ink); color: var(--on-dark); font-size: var(--text-xs); }
  .muted { color: var(--muted); }
  .grow { flex: 1; }
  .small-text { font-size: var(--text-s); }
  .segs { display: inline-flex; gap: 2px; padding: 3px; border-radius: var(--radius-xl); background: var(--line); }
  .segs button { min-height: 34px; padding: 0 12px; border: 0; border-radius: var(--radius-l); background: none; font-size: var(--text-m); font-weight: 500; }
  .segs button.on { background: var(--white); box-shadow: var(--shadow-1); }
  .plain { display: inline-flex; align-items: center; gap: 4px; min-height: 40px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); background: var(--white); font-size: var(--text-m); font-weight: 500; }
  .delay { width: 64px; min-height: 32px; padding: 0 6px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; }
  .wait { display: inline-flex; align-items: center; gap: 4px; }
  .help { flex-basis: 100%; font-size: var(--text-s); color: var(--muted); }
</style>
