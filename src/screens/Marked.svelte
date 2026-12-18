<script lang="ts">
  import type { Piece } from '../lib/searchall.svelte';

  // Words in pieces, the found ones marked (IM-2): the script list's search, in a script's name and its rows.
  let { pieces }: { pieces: Piece[] } = $props();
</script>

{#each pieces as p, i (i)}{#if p.mark}<mark>{p.text}</mark>{:else}{p.text}{/if}{/each}

<style>
  mark { background: var(--find); color: var(--ink); border-radius: var(--radius-s); }
</style>
