<script lang="ts">
  // The small copy icon, or a tick once copied (AP-41's look): drawn by CopyDetails and in Contact's boxes.
  let { done = false }: { done?: boolean } = $props();
</script>

{#if done}
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
{:else}
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></svg>
{/if}
