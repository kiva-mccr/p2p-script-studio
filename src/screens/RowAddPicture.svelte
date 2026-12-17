<script lang="ts">
  // The working picture of the `row-add` helper in Settings › Help and helpers (AS-19, Kiva 2026-12-17: "Maybe as a
  // helper??"): a made-up row's Images and files with its Add, the Add dropdown (`on`) or the plain grey + Add that
  // unfolds a form. Nothing here touches a script. See HelperSettings.md.
  import AddMenu from './AddMenu.svelte';
  import IcPlus from '@lucide/svelte/icons/plus';
  import IcUpload from '@lucide/svelte/icons/upload';
  import IcFolder from '@lucide/svelte/icons/folder-open';
  import IcLink from '@lucide/svelte/icons/link';
  import IcSearch from '@lucide/svelte/icons/search';

  let { on }: { on: boolean } = $props();
  let said = $state('');
  let open = $state(false);
  const START = $derived(on ? 'Click Add: a menu of the ways to add a file.' : 'Click + Add: the ways unfold in the cell.');
  const say = (name: string) => () => ((said = `“${name}” picked. Nothing changes here.`), (open = false));
</script>

<div class="cell">
  <span class="chip">leaf.jpg</span>
  {#if on}
    <AddMenu label="Add" icon={IcPlus} head="Add to row 2's images and files" what="to the made-up row" align="start" ways={[
      { name: 'Choose a file…', icon: IcUpload, run: say('Choose a file…') },
      { name: 'Reuse a file…', icon: IcFolder, run: say('Reuse a file…') },
      { name: 'Paste a link', icon: IcLink, run: say('Paste a link') },
      { name: 'Describe what to find', icon: IcSearch, run: say('Describe what to find') },
    ]} />
  {:else if open}
    <span class="ways">
      <button type="button" class="choose" onclick={say('Choose a file…')}>Choose a file…</button>
      <button type="button" class="choose" onclick={say('Reuse a file…')}>Reuse a file…</button>
    </span>
    <input placeholder="or paste a link, or describe it" aria-label="Link or description (made up)" />
  {:else}
    <button class="add" onclick={() => (open = true)}>+ Add</button>
  {/if}
</div>
<span class="say help" aria-live="polite">{said || START}</span>

<style>
  .cell { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; align-self: stretch; padding: 8px;
    border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--ground); }
  .chip { padding: 4px 10px; border: 1px solid var(--line); border-radius: var(--radius-m); background: color-mix(in srgb, var(--line) 35%, var(--ground)); }
  .cell :global(.add-button) { min-height: 24px; padding: 0 8px; }
  .add { border: 0; background: none; padding: 4px 0; color: var(--muted); font-size: var(--text-m); }
  .add:hover { color: var(--accent); }
  .ways { display: flex; flex-wrap: wrap; gap: 6px; }
  .choose { border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); padding: 5px 10px; font-size: var(--text-m); }
  input { align-self: stretch; font: inherit; font-size: var(--text-m); padding: 6px 8px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
</style>
