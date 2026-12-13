<script lang="ts">
  // The kind chips over the asset browser and the Assets tab (AS-16a, Kiva's pick 2026-12-13): All, then each kind
  // with how many there are. A chip with none is left out, unless it is the one picked.
  import { CHIPS, fits, type Chip, type Kinded } from '../lib/browse';

  // `unused`: offer "Not in any row" (only the browser knows of files no row uses).
  let { items, value = $bindable('all'), unused = false }: { items: Kinded[]; value?: Chip; unused?: boolean } = $props();
  const chips = $derived(CHIPS.filter(([c]) => unused || c !== 'unused').map(([c, label]) => ({ c, label, n: items.filter((i) => fits(c, i)).length }))
    .filter(({ c, n }) => c === 'all' || n || c === value));
</script>

<div class="chips" role="group" aria-label="Kind">
  {#each chips as { c, label, n } (c)}
    <button class="chip" aria-pressed={value === c} onclick={() => (value = c)}>{label}<span class="n">{n}</span></button>
  {/each}
</div>

<style>
  .chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .chip { display: inline-flex; align-items: center; gap: 5px; min-height: 30px; padding: 0 11px; border: 1px solid var(--line-strong);
    border-radius: var(--pill); background: var(--white); font: inherit; font-size: var(--text-m); color: var(--ink); cursor: pointer; }
  .chip:hover { border-color: var(--ink-2); }
  .chip[aria-pressed='true'] { border-color: var(--ink); background: var(--ink); color: var(--ground); }
  .n { opacity: 0.6; font-variant-numeric: tabular-nums; }
</style>
