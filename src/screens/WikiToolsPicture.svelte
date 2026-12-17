<script lang="ts">
  // The working pictures of the wiki page's pair of helpers in Settings › Help and helpers (WK-2, Kiva 2026-12-17: "A
  // and B, pair of helpers"): a made-up page's title and the line under it. `which` 'add': the Add dropdown (on) or the
  // row of outlined buttons (off); 'dots': the ⋯ holding Versions and Save as a major version (on) or those two as links
  // under the title (off). Nothing here touches a page. See HelperSettings.md.
  import AddMenu from './AddMenu.svelte';
  import IcPlus from '@lucide/svelte/icons/plus';
  import IcUpload from '@lucide/svelte/icons/upload';
  import IcFolder from '@lucide/svelte/icons/folder-open';
  import IcCalculator from '@lucide/svelte/icons/calculator';
  import IcDots from '@lucide/svelte/icons/ellipsis';
  import IcHistory from '@lucide/svelte/icons/history';
  import IcSave from '@lucide/svelte/icons/save';

  let { which, on }: { which: 'add' | 'dots'; on: boolean } = $props();
  let said = $state('');
  const say = (name: string) => () => (said = `“${name}” picked. Nothing changes here.`);
  const adds = [
    { name: 'Choose a file…', icon: IcUpload, run: say('Choose a file…') },
    { name: 'Reuse a file…', icon: IcFolder, run: say('Reuse a file…') },
    { name: 'Build a calculator…', icon: IcCalculator, run: say('Build a calculator…') },
  ];
  const addMenu = $derived(which === 'dots' || on);
  const dots = $derived(which === 'dots' && on);
</script>

<div class="page">
  {#if !addMenu}<div class="tools">{#each adds as way (way.name)}<button class="outline small" onclick={way.run}>{way.name}</button>{/each}</div>{/if}
  <div class="head">
    <strong>Leaves</strong>
    {#if addMenu}<AddMenu label="Add" icon={IcPlus} head="Add to this page" what="to the made-up page" ways={adds} />{/if}
    {#if dots}<AddMenu label="More" icon={IcDots} plain head="This page" what="for the made-up page" ways={[
      { name: 'Versions · 3', icon: IcHistory, run: say('Versions') },
      { name: 'Save as a major version', icon: IcSave, run: say('Save as a major version') },
    ]} />{/if}
  </div>
  <span class="meta">Saved{#if !dots} · <button class="link" onclick={say('Versions')}>Versions · 3</button> · <button class="link" onclick={say('Save as a major version')}>Save as a major version</button>{/if}</span>
</div>
<span class="say help" aria-live="polite">{said || 'Try the buttons: each only says it was picked.'}</span>

<style>
  .page { display: flex; flex-direction: column; gap: 6px; align-self: stretch; padding: 8px; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--ground); }
  .tools { display: flex; flex-wrap: wrap; gap: 4px; justify-content: flex-end; }
  .head { display: flex; align-items: center; gap: 6px; }
  .head strong { flex: 1; font-size: var(--text-xl); }
  .meta { font-size: var(--text-s); color: var(--muted); }
  .meta .link { padding: 0; min-height: 0; font-size: inherit; }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
</style>
