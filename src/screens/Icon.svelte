<script lang="ts">
  import type { Component } from 'svelte';

  // Every icon in the app (UI-7): a Lucide icon at the one line weight App.svelte sets, filled when it shows something on.
  let {
    of,
    size = '1em',
    on = false,
    label,
    class: extra = '',
  }: {
    of: Component<Record<string, unknown>>;
    size?: number | string;
    on?: boolean;
    label?: string;
    class?: string;
  } = $props();

  const Of = $derived(of);
</script>

{#if label}
  <Of {size} fill={on ? 'currentColor' : 'none'} class="icon {extra}" role="img" aria-label={label} />
{:else}
  <Of {size} fill={on ? 'currentColor' : 'none'} class="icon {extra}" aria-hidden="true" />
{/if}

<style>
  :global(svg.icon) { flex: none; vertical-align: -0.125em; }
  /* On a dark disc (a video's Play): the light ink. */
  :global(svg.icon.on-dark) { color: var(--on-dark); }
</style>
