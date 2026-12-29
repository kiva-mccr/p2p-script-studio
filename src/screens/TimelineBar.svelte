<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('write', 40, { on: 2, target: 'timeline-bar', title: 'Holds and placeholders', text: 'A bar between rows: hold the last picture 2 s, or keep 3 s for a shot still to come. Click it to change the seconds or the words.' });
</script>

<script lang="ts">
  import IcPause from '@lucide/svelte/icons/pause';
  import Icon from './Icon.svelte';
  import IcX from '@lucide/svelte/icons/x';
  import AfterEditor from './AfterEditor.svelte';
  import type { After } from '../lib/timeline';

  // A hold or placeholder after a row, as a full-width bar in the script (SB-1, the user's ask on board 63). A click
  // opens the same editing as the timeline's panel under it (open); ✕ removes it at once (Undo in the Undo bar).
  // lit: it is playing.
  // locked: a published script (YT-1c), so it is only shown.
  let { after, n, open, lit = false, locked = false, onToggle, onSet, onRemove }: {
    after: After; n: number; open: boolean; lit?: boolean; locked?: boolean; onToggle: () => void; onSet: (after: After) => void; onRemove: () => void;
  } = $props();
  const name = $derived(after.kind === 'hold' ? 'Hold' : 'Placeholder');
</script>

<div class="bar" data-tour="timeline-bar" class:ph={after.kind === 'placeholder'} class:open class:lit data-after={n}>
  <div class="line">
    <button class="main" disabled={locked} aria-expanded={open} aria-label="{name} after row {n}, {after.seconds} seconds" onclick={onToggle}>
      <span class="name">{#if after.kind === 'hold'}<Icon of={IcPause} on /> Hold{:else}Placeholder{/if}</span>
      <span class="what">{#if after.kind === 'hold'}The last picture stays on screen, in silence{:else if after.label}<span data-hide>{after.label}</span>{:else}Still to find{/if}</span>
      <span class="len">{after.seconds} s</span>
    </button>
    {#if !locked}<button class="x" aria-label="Remove this {name.toLowerCase()}" title="Remove" onclick={onRemove}><Icon of={IcX} /></button>{/if}
  </div>
  {#if open && !locked}<div class="edit"><AfterEditor {after} {n} {onSet} /></div>{/if}
</div>

<style>
  .bar { margin: 6px 0; border: 1px solid var(--line-strong); border-radius: var(--radius-l); background: var(--surface-sunken); }
  .bar.ph { border-style: dashed; background: var(--surface); }
  .bar.open { border-color: var(--accent); }
  .bar.lit { border-color: var(--flag-mark); background: var(--flag-tint); }
  .line { display: flex; align-items: center; }
  .main { flex: 1; display: flex; align-items: center; gap: 12px; min-height: 44px; padding: 8px 14px; border: 0; background: none; font-size: var(--text-m); text-align: left; color: var(--muted); }
  .name { font-weight: 600; color: var(--ink); }
  .what { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .len { font-size: var(--text-s); font-variant-numeric: tabular-nums; }
  .x { width: 44px; height: 44px; margin-right: 2px; border: 0; border-radius: var(--radius-l); background: none; color: var(--muted); font-size: var(--text-l); }
  .x:hover { color: var(--danger); }
  .edit { padding: 10px 14px 12px; border-top: 1px solid var(--line); }
</style>
