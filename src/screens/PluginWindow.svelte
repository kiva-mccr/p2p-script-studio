<script lang="ts">
  import Icon from './Icon.svelte';
  import IcMaximize from '@lucide/svelte/icons/maximize-2';
  import IcMinimize from '@lucide/svelte/icons/minimize-2';
  import PluginBox from './PluginBox.svelte';
  import Window from './Window.svelte';
  import type { Plugged } from '../lib/plugged.svelte';
  import { opens } from '../lib/opening.svelte';

  // A plugin that says it wants a window (PL-1a): its locked box, in a wide window over the page.
  let { plugged }: { plugged: Plugged } = $props();
  const id = $derived(plugged.win);
  opens('window: Plugin');

  // Full screen (DR-1, Kiva 2026-12-18): the whole window, title bar and all, so ✕ and the "It made…" bar stay.
  // The site does it, not the plugin: the locked box itself is never allowed to take the screen. Esc leaves full
  // screen first (the browser's own), a second Esc closes the window as before.
  let body = $state<HTMLDivElement>();
  let full = $state(false);
  const win = () => body?.closest<HTMLElement>('[data-plugin-window]');
  let leftAt = -Infinity; // when full screen was left: the Esc that left it may still reach the page just after
  $effect(() => {
    const changed = () => {
      if (full) leftAt = performance.now();
      full = !!win() && document.fullscreenElement === win();
    };
    document.addEventListener('fullscreenchange', changed);
    return () => document.removeEventListener('fullscreenchange', changed);
  });
  function toggle() {
    if (full) document.exitFullscreen().catch(() => {});
    else win()?.requestFullscreen().catch(() => {});
  }
  function close() {
    if (full) document.exitFullscreen().catch(() => {});
    plugged.win = '';
    if (plugged.hand?.id === id) plugged.hand = null;
  }
</script>

<!-- Esc in full screen only leaves it, never closes the window (a drawing not saved yet would go with it). -->
<Window labelledby="plugin-title" width={1100} gap={32} onClose={close} escape={(e) => !e.defaultPrevented && !document.fullscreenElement && performance.now() - leftAt > 300} data-plugin-window>
  {#snippet top()}
    <h2 id="plugin-title" data-hide>{plugged.of(id)?.name ?? id}</h2>
    <button class="full" aria-label={full ? 'Leave full screen' : 'Full screen'} title={full ? 'Leave full screen (Esc)' : 'Full screen'} onclick={toggle}><Icon of={full ? IcMinimize : IcMaximize} /></button>
  {/snippet}
  <div class="body" bind:this={body}>{#key id}<PluginBox {plugged} {id} />{/key}</div>
</Window>

<style>
  .body { display: flex; height: calc(100vh - 140px); min-height: 320px; overflow: hidden; border-radius: 0 0 var(--radius-2xl) var(--radius-2xl); }
  h2 { flex: 1; }
  .full { min-width: 44px; min-height: 44px; border: 0; border-radius: var(--radius-l); background: none; color: var(--muted); }
  .full:hover { background: var(--tray); }
  /* Full screen: the window fills the screen and the plugin takes all but the title bar. */
  :global([data-plugin-window]:fullscreen) { display: flex; flex-direction: column; max-width: none !important; border-radius: 0; }
  :global([data-plugin-window]:fullscreen) .body { flex: 1; height: auto; border-radius: 0; }
</style>
