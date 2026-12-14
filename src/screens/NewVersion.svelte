<script lang="ts">
  // "New version, reload" (KP-11): a newer version went live while this tab was open (lib/newversion.ts). Reload
  // closes the open script first, so its typing is saved, then loads the new version.
  import { onMount } from 'svelte';
  import { onNewVersion } from '../lib/newversion';

  let { onReload }: { onReload: () => void } = $props();
  let shown = $state(false);
  onMount(() => onNewVersion(() => (shown = true)));
</script>

{#if shown}
  <div class="newversion" role="status" aria-label="New version">
    <p>A new version of the studio is live.</p>
    <button class="primary" onclick={onReload}>Reload</button>
  </div>
{/if}

<style>
  .newversion { position: fixed; z-index: var(--z-banner); left: 50%; top: 12px; transform: translateX(-50%); max-width: calc(100% - 32px);
    box-sizing: border-box; display: flex; align-items: center; gap: 12px; padding: 10px 12px 10px 16px;
    border-radius: var(--radius-xl); background: var(--ground); border: 1px solid var(--line); box-shadow: var(--pop-shadow); }
  .newversion p { margin: 0; font-size: var(--text-l); color: var(--ink); }
</style>
