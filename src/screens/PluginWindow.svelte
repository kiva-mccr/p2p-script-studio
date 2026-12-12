<script lang="ts">
  import PluginBox from './PluginBox.svelte';
  import Window from './Window.svelte';
  import type { Plugged } from '../lib/plugged.svelte';
  import { opens } from '../lib/opening.svelte';

  // A plugin that says it wants a window (PL-1a): its locked box, in a wide window over the page.
  let { plugged }: { plugged: Plugged } = $props();
  const id = $derived(plugged.win);
  opens('window: Plugin');
</script>

<Window labelledby="plugin-title" width={1100} gap={32} onClose={() => ((plugged.win = ''), plugged.hand?.id === id && (plugged.hand = null))}>
  {#snippet top()}
    <h2 id="plugin-title" data-hide>{plugged.of(id)?.name ?? id}</h2>
  {/snippet}
  <div class="body">{#key id}<PluginBox {plugged} {id} />{/key}</div>
</Window>

<style>
  .body { display: flex; height: calc(100vh - 140px); min-height: 320px; overflow: hidden; border-radius: 0 0 var(--radius-2xl) var(--radius-2xl); }
</style>
