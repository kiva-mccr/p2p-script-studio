<script lang="ts">
  import { onMount } from 'svelte';
  import Spin from './Spin.svelte';

  // "Reading comments…" with a spinner (AP-75), in the place the content will fill. Shown only once the read has
  // taken half a second, so a fast folder looks as it always did. `big` centres it on an empty screen; `inline` puts
  // it in a line of text.
  let { text, big = false, inline = false, after = 500 }: { text: string; big?: boolean; inline?: boolean; after?: number } = $props();
  let shown = $state(false);
  onMount(() => {
    const timer = setTimeout(() => (shown = true), after);
    return () => clearTimeout(timer);
  });
</script>

{#if shown}
  {#if inline}<span class="loading inline" aria-live="polite"><Spin />{text}</span>{:else}<p class="loading" class:big aria-live="polite"><Spin />{text}</p>{/if}
{/if}

<style>
  .loading { --spin: var(--accent); display: flex; align-items: center; gap: 8px; margin: 8px 0; color: var(--muted); font-size: var(--text-m); }
  .inline { display: inline-flex; margin: 0 0 0 10px; font-size: inherit; gap: 6px; }
  .big { justify-content: center; padding: 15vh 0; font-size: var(--text-xl); gap: 10px; }
</style>
