<script lang="ts">
  import { glide } from '../lib/glide';
  import { search, type Source, type WikiPage } from '../lib/cite';
  import { cites, loadCites } from '../lib/sources.svelte';
  import SourceForm from './SourceForm.svelte';

  // Cite (AP-8, board 1): one picker for the whole wiki, sources first, then wiki pages; Enter cites, ↑↓ choose, Esc
  // closes. "+ New source" opens the form, which saves the source to the wiki and cites it.
  let { root, onPick, onClose }: { root: FileSystemDirectoryHandle; onPick: (key: string) => void; onClose: () => void } = $props();

  let query = $state('');
  let active = $state(0);
  let adding = $state(false);
  let input = $state<HTMLInputElement>();

  $effect(() => {
    loadCites(root); // others may have added sources since the script opened
    input?.focus();
  });

  const sources = $derived(search(cites.sources, query));
  const pages = $derived(search(cites.pages, query));
  const all = $derived<(Source | WikiPage)[]>([...sources, ...pages]);
  $effect(() => {
    if (active >= all.length) active = Math.max(0, all.length - 1);
  });

  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), onClose());
    else if (e.key === 'ArrowDown') (e.preventDefault(), (active = Math.min(all.length - 1, active + 1)));
    else if (e.key === 'ArrowUp') (e.preventDefault(), (active = Math.max(0, active - 1)));
    else if (e.key === 'Enter' && all[active]) (e.preventDefault(), onPick(all[active].key));
  }
  const about = (s: Source) => [s.author, s.publisher, s.date].filter(Boolean).join(' · ');
</script>

<div class="picker" role="dialog" aria-label="Cite">
  {#if adding}
    <SourceForm {root} title={query} onSaved={(s) => onPick(s.key)} onCancel={() => ((adding = false), input?.focus())} />
  {:else}
    <label for="cite-search">Cite from the wiki: sources and pages</label>
    <input id="cite-search" bind:this={input} bind:value={query} onkeydown={key} placeholder="Search" autocomplete="off"
      oninput={() => (active = 0)} />
    <div {@attach glide} class="list">
      {#if sources.length}
        <div class="group">Sources</div>
        {#each sources as s, i (s.key)}
          <button class="item" class:on={active === i} onclick={() => onPick(s.key)} onmouseenter={() => (active = i)}>
            <span class="name" data-hide>{s.title || s.key}</span>
            {#if about(s)}<span class="about" data-hide>{about(s)}</span>{/if}
          </button>
        {/each}
      {/if}
      {#if pages.length}
        <div class="group">Wiki pages</div>
        {#each pages as p, j (p.key)}
          <button class="item" class:on={active === sources.length + j} onclick={() => onPick(p.key)} onmouseenter={() => (active = sources.length + j)}>
            <span class="name" data-hide>{p.title}</span>
            {#if p.start}<span class="about" data-hide>{p.start}</span>{/if}
          </button>
        {/each}
      {/if}
      {#if !all.length}<p class="none">{query ? 'Nothing in the wiki matches.' : 'No sources in the wiki yet.'}</p>{/if}
    </div>
    <div class="foot">
      <button class="add" onclick={() => (adding = true)}>+ New source</button>
      <span class="help">Enter cites · ↑↓ choose · Esc closes</span>
    </div>
  {/if}
</div>

<style>
  .picker { width: 420px; max-width: calc(100vw - 32px); box-sizing: border-box; padding: 12px; border: 1px solid var(--line-strong);
    border-radius: var(--radius-xl); background: var(--white); box-shadow: var(--pop-shadow); font-size: var(--text-l); color: var(--ink);
    white-space: normal; line-height: 1.4; }
  label { display: block; font-size: var(--text-s); color: var(--muted); margin-bottom: 4px; }
  input { box-sizing: border-box; width: 100%; height: 40px; padding: 0 10px; border: 1px solid var(--accent); border-radius: var(--radius-l); font: inherit; }
  .list { max-height: 300px; overflow-y: auto; margin-top: 4px; }
  .group { padding: 8px 10px 2px; font-size: var(--text-xs); font-weight: 600; color: var(--muted); letter-spacing: 0.04em; text-transform: uppercase; }
  .item { display: flex; flex-direction: column; gap: 2px; width: 100%; padding: 8px 10px; border: 0; border-radius: var(--radius-l); background: none;
    text-align: left; font: inherit; color: inherit; }
  .item.on { background: var(--accent-tint); }
  .name { font-weight: 500; }
  .about { font-size: var(--text-s); color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .none { margin: 8px 10px; color: var(--muted); }
  .foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 8px; padding-top: 6px; border-top: 1px solid var(--line); }
  .add { min-height: 36px; padding: 0 4px; border: 0; background: none; color: var(--accent); font: inherit; font-weight: 500; }
  .help { font-size: var(--text-s); color: var(--muted); }
</style>
