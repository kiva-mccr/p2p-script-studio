<script lang="ts">
  // "Link copied" just above a row's number, for a moment after Copy link to this row (IM-3, lib/rowlink.svelte.ts).
  import { rowCopied } from '../lib/rowlink.svelte';
  let { id }: { id: string } = $props();
</script>

{#if rowCopied.id === id}
  <span class="copied" class:failed={rowCopied.failed} role="status">{rowCopied.failed ? 'Couldn’t copy' : '✓ Link copied'}</span>
{/if}

<style>
  .copied { position: absolute; left: -4px; bottom: 100%; z-index: 1; margin-bottom: 2px; padding: 2px 8px; border-radius: var(--pill); background: var(--added-bg); color: var(--added);
    font-size: var(--text-s); font-weight: 500; white-space: nowrap; pointer-events: none; }
  .copied.failed { background: var(--danger-tint); color: var(--danger); }
</style>
