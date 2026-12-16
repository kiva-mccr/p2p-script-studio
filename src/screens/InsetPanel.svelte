<script lang="ts">
  import IcX from '@lucide/svelte/icons/x';
  import IcPencil from '@lucide/svelte/icons/pencil';
  import Icon from './Icon.svelte';
  import PlaceFrame from './PlaceFrame.svelte';
  import RunOn from './RunOn.svelte';
  import ClipTiming from './ClipTiming.svelte';
  import type { ComponentProps } from 'svelte';
  import type { ClipEdit } from '../lib/clipedit';
  import { CORNERS, secs, type Corner, type FreeBox, type InsetClip, type InsetSize } from '../lib/timeline';

  // AS-22: the picked inset clip's panel, under the tracks where a block's panel shows (Kiva's picks, 2026-12-14: one
  // of four corners and small, medium or large now; dragging it anywhere later). Its cut, speed and crop are its Files
  // line's, in its row's Edit window: "Show its row" goes there.
  // Kiva (2026-12-14): Edit… opens the clip's own Edit window; its delay (`from`) is typed here, and by default it
  // waits for a clip running on under its row (the toggle sets `over`).
  // AS-25 (Kiva, 2026-12-16): the corners and sizes are the common places; the small frame (PlaceFrame) puts it anywhere.
  // Unification step 1 (Kiva's go, 2026-12-16): a clip lasting past its row has the row clip's choice, in its words:
  // run on under the next rows (the default) or stop at the row's end (`onStops`).
  // Step 4 (Kiva's go 2026-12-16): its timing, Speed | Length | Fit its turn (ClipTiming), from its Files line's `edit`.
  let { clip, number, upright = false, still, edit = null, raw, onTiming, onSet, onBox, onFree, onEdit, onDelay, onOver, onStops, onShow, onDrop }: {
    clip: InsetClip; number: number; upright?: boolean; still?: string; edit?: ClipEdit | null; raw?: number; onTiming: ComponentProps<typeof ClipTiming>['onTiming']; onBox: (box: FreeBox) => void; onSet: (corner: Corner, size: InsetSize) => void; onFree: () => void; onEdit: () => void;
    onDelay: (from: number) => void; onOver: (over: boolean) => void; onStops: (stops: boolean) => void; onShow: () => void; onDrop: () => void;
  } = $props();
  const SIZES: [InsetSize, string][] = [['small', 'S'], ['medium', 'M'], ['large', 'L']];
</script>

<div class="panel">
  <div class="line">
    <strong>Inset <span data-hide>{clip.path.split('/').at(-1)}</span> · {secs(clip.seconds)}</strong>
    <span class="muted">from row {number}, starts</span>
    <input class="delay" type="number" min="0" step="0.1" aria-label="Delay in seconds" value={clip.from}
      onchange={(e) => { const v = Number(e.currentTarget.value); if (Number.isFinite(v) && v >= 0) onDelay(Math.round(v * 10) / 10); }} />
    <span class="muted">s after</span>
    <label class="muted wait"><input type="checkbox" checked={!clip.over} onchange={(e) => onOver(!e.currentTarget.checked)} /> a clip running on ends</label>
    {#if clip.for && !edit?.fit}<button class="link small-text" onclick={onFree}>Back to its own length</button>{/if}
    <span class="grow"></span>
    <button class="plain" onclick={onEdit}><Icon of={IcPencil} size={14} /> Edit…</button>
    <button class="plain" onclick={onShow}>Show its row</button>
    <button class="plain" title="Remove" aria-label="Remove" onclick={onDrop}><Icon of={IcX} size={14} /></button>
  </div>
  <div class="line"><ClipTiming {clip} {edit} {raw} {number} {onTiming} /></div>
  {#if clip.past > 0.05}
    <div class="line">
      <span class="muted">It lasts {secs(clip.past)} past row {number}’s end:</span>
      <RunOn value={clip.stops ? 'stops' : 'runs'} ways={['runs', 'stops']} onChoose={(w) => onStops(w === 'stops')} />
      <span class="help">{clip.stops ? 'The rest of the clip isn’t shown.' : 'It carries on over the next rows’ pictures.'}</span>
    </div>
  {/if}
  <div class="line">
    <PlaceFrame corner={clip.corner} size={clip.size} box={clip.box} {upright} {still} {onBox} />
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
    <span class="help">Plays in a small box over the picture, without its sound. Pick a corner and size, or drag the box in the small frame anywhere. Clips in different places show together. Drag it along its row to move it (it goes to the row under it), or its end to trim it.</span>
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
  .delay { width: 64px; min-height: 32px; padding: 0 6px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; }
  .wait { display: inline-flex; align-items: center; gap: 4px; }
  .help { flex-basis: 100%; font-size: var(--text-s); color: var(--muted); }
</style>
