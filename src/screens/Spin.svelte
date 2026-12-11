<script lang="ts">
  import { onMount, untrack } from 'svelte';

  // A small turning ring (AP-75): something is still being read or saved. `after` (ms) holds it back, so a quick read
  // shows nothing. Hidden from screen readers: the words beside it (or a title on its wrapper) say what it means.
  let { after = 0 }: { after?: number } = $props();
  let shown = $state(untrack(() => after) <= 0);
  onMount(() => {
    if (shown) return;
    const timer = setTimeout(() => (shown = true), after);
    return () => clearTimeout(timer);
  });
</script>

{#if shown}
  <span class="spin" aria-hidden="true"></span>
{/if}

<style>
  .spin { display: inline-block; flex: none; width: 8px; height: 8px; vertical-align: -1px; border-radius: var(--round);
    border: 2px solid color-mix(in srgb, currentColor 22%, transparent); border-top-color: var(--spin, currentColor);
    animation: spin 1s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .spin { animation-duration: 2.4s; } }
</style>
