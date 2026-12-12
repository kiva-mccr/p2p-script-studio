<script lang="ts">
  import PluginBox from './PluginBox.svelte';
  import type { Plugged } from '../lib/plugged.svelte';

  // The side panel's Plugins tab (PL-1a): the agreed plugins that show as a tab, one at a time, each in its locked
  // box; with more than one, their names above to switch.
  let { plugged }: { plugged: Plugged } = $props();
  const id = $derived(plugged.shown);
</script>

<div class="plugins">
  {#if plugged.tabs.length > 1}
    <div class="names" role="group" aria-label="Plugins">
      {#each plugged.tabs as tab (tab.id)}
        <button class="outline small" aria-pressed={tab.id === id} onclick={() => (plugged.tab = tab.id)} data-hide>{tab.name}</button>
      {/each}
    </div>
  {/if}
  {#if id}{#key id}<PluginBox {plugged} {id} />{/key}{/if}
  <p class="foot"><button class="link small" onclick={() => (plugged.managing = true)}>All plugins…</button></p>
</div>

<style>
  .plugins { flex: 1; min-height: 0; display: flex; flex-direction: column; }
  .names { display: flex; flex-wrap: wrap; gap: 6px; padding: 8px 12px; border-bottom: 1px solid var(--grey-10); }
  .names button[aria-pressed='true'] { border-color: var(--accent); color: var(--accent); }
  .foot { margin: 0; padding: 2px 8px; border-top: 1px solid var(--grey-09); }
</style>
