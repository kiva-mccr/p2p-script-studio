<script lang="ts">
  // The drawer's one line (TL-2c): what is picked, Play from here, and the way to Full. See DrawerLine.md.
  import Icon from './Icon.svelte';
  import IcPlay from '@lucide/svelte/icons/play';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';

  let { what = '', tops = 0, onPlay = null, onFull }: {
    what?: string; // '' while nothing is picked
    tops?: number; // the picked row's clips on top
    onPlay?: (() => void) | null;
    onFull: () => void;
  } = $props();
</script>

<div class="oneline">
  {#if what}
    <b>{what}</b>
    {#if tops}<span>· {tops} {tops === 1 ? 'clip' : 'clips'} on top</span>{/if}
    <span class="grow"></span>
    {#if onPlay}<button onclick={onPlay}><Icon of={IcPlay} on /> Play from here</button>{/if}
    <button class="go" onclick={onFull}>Change it in Full <Icon of={IcChevronRight} size={14} /></button>
  {:else}
    <span>Click a tile to pick its row. Changing a clip happens in Full.</span>
  {/if}
</div>

<style>
  .oneline { display: flex; align-items: center; gap: 8px; min-height: 40px; margin-top: 8px; padding: 4px 12px; box-sizing: border-box; border-radius: var(--radius-l); background: var(--surface); color: var(--muted); font-size: var(--text-s); }
  b { color: var(--ink); font-weight: 600; }
  .grow { flex: 1; }
  button { flex: none; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); color: var(--ink); font: inherit; font-weight: 600; }
  .go { border-color: var(--accent); color: var(--accent); }
</style>
