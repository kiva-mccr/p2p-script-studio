<script lang="ts">
  import { SORTS, SORT_KEY, type Sort } from '../lib/commentsort';
  import { keep } from '../lib/remember';

  // "Sort Line · Time · Type" above the comment lists (RV-16, board 55); the choice is remembered on this computer,
  // under `key` (Review while playing keeps its own, #210).
  let { sort = $bindable(), key = SORT_KEY }: { sort: Sort; key?: string } = $props();
</script>

<div class="sort" role="group" aria-label="Sort comments">
  <span>Sort</span>
  <span class="tabs">
    {#each SORTS as [value, label] (value)}
      <button type="button" aria-pressed={sort === value} onclick={() => keep(key, (sort = value))}>{label}</button>
    {/each}
  </span>
</div>

<style>
  .sort { display: flex; align-items: center; gap: 6px; font-size: var(--text-s); color: var(--muted); }
  .tabs { display: flex; gap: 2px; padding: 2px; border-radius: var(--radius-l); background: var(--grey-08); }
  button { min-height: 28px; padding: 0 9px; border: 0; border-radius: var(--radius-m); background: none; color: var(--muted); font-size: var(--text-s); font-weight: 500; }
  button[aria-pressed='true'] { background: var(--white); color: var(--ink); box-shadow: var(--shadow-1); }
</style>
