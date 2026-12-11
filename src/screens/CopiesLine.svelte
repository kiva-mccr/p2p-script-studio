<script lang="ts">
  // The top bar's line while big files of the open script are copied to the folder on this computer (LF-1d).
  import { copies } from '../lib/localcopies.svelte';
</script>

{#if copies.waiting}<span class="copies" role="status" title="From the team's folder to the folder on this computer. They are read from this computer after.">Getting {copies.waiting} new {copies.waiting === 1 ? 'file' : 'files'}…</span>{/if}

<style>
  /* It gives way before the title does: the rest of the bar's left side never shrinks. */
  .copies { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-size: var(--text-m); color: var(--muted); white-space: nowrap;
    font-variant-numeric: tabular-nums; }
  .copies::before { content: '· '; } /* drawn, like the length's */
</style>
