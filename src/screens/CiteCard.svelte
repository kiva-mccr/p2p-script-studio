<script lang="ts">
  import Icon from './Icon.svelte';
  import IcArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import { type Source, type WikiPage } from '../lib/cite';
  import { pictureUrl } from '../lib/sources.svelte';
  import { openInWiki, wikiNav } from '../lib/wikinav.svelte';

  // A citation's card (AP-8, board 2): the source's details and excerpt, or a wiki page's first words. In Write it
  // also offers Change source and Remove citation, and Open in the wiki (AP-69); Review shows it without them.
  let { key, label, found, root, onChange, onRemove }: {
    key: string; label: string; found: Source | WikiPage | undefined; root: FileSystemDirectoryHandle | null;
    onChange?: () => void; onRemove?: () => void;
  } = $props();

  const source = $derived(found && 'author' in found ? found : null);
  const page = $derived(found && !('author' in found) ? found : null);
  const link = $derived(source && /^https?:\/\//i.test(source.link) ? source.link : '');
  let picture = $state<string | null>(null);
  $effect(() => {
    const name = source?.picture ?? '';
    let url: string | null = null;
    let gone = false;
    if (root && name) pictureUrl(root, name).then((u) => (gone ? u && URL.revokeObjectURL(u) : (picture = url = u)));
    return () => ((gone = true), url && URL.revokeObjectURL(url), (picture = null));
  });
</script>

<div class="card" role="group" aria-label="Citation {label}">
  {#if !found}
    <p class="who">{label} · <span data-hide>{key}</span> isn't in the wiki any more.</p>
  {:else if source}
    <div class="title" data-hide>{source.title || source.key}</div>
    <div class="who" data-hide>{[source.author, source.publisher, source.date].filter(Boolean).join(' · ')}</div>
    {#if source.excerpt}<blockquote data-hide>“{source.excerpt}”</blockquote>{/if}
    {#if picture}<img src={picture} alt="Excerpt of {source.title}" data-hide />{/if}
    {#if source.note}<div class="who" data-hide>{source.note}</div>{/if}
  {:else if page}
    <div class="title" data-hide>{page.title}</div>
    <div class="who">Wiki page</div>
    {#if page.start}<p class="start" data-hide>{page.start}</p>{/if}
  {/if}
  <div class="acts">
    {#if link}<a href={link} target="_blank" rel="noopener">Open link <Icon of={IcArrowUpRight} /></a>{/if}
    {#if found && wikiNav.here}<button onmousedown={(e) => e.preventDefault()} onclick={() => openInWiki(key)}>Open in the wiki</button>{/if}
    {#if onChange}<button onmousedown={(e) => e.preventDefault()} onclick={onChange}>Change source</button>{/if}
    {#if onRemove}<button class="remove" onmousedown={(e) => e.preventDefault()} onclick={onRemove}>Remove citation</button>{/if}
  </div>
</div>

<style>
  .card { width: 360px; max-width: calc(100vw - 32px); box-sizing: border-box; display: flex; flex-direction: column; gap: 6px; padding: 12px 14px;
    border: 1px solid var(--line-strong); border-radius: var(--radius-xl); background: var(--white); box-shadow: var(--pop-shadow);
    font-size: var(--text-l); line-height: 1.45; color: var(--ink); white-space: normal; }
  .title { font-weight: 600; }
  .who { font-size: var(--text-m); color: var(--muted); margin: 0; }
  blockquote { margin: 0; padding: 8px 10px; background: var(--surface-sunken); border-radius: var(--radius-m); font-size: var(--text-m); white-space: pre-wrap; }
  img { max-width: 100%; max-height: 180px; object-fit: contain; border-radius: var(--radius-m); border: 1px solid var(--line); }
  .start { margin: 0; font-size: var(--text-m); }
  .acts { display: flex; flex-wrap: wrap; gap: 4px; margin: 2px -8px -6px; }
  .acts a, .acts button { display: inline-flex; align-items: center; min-height: 36px; padding: 0 8px; border: 0; background: none;
    color: var(--accent); font: inherit; font-size: var(--text-m); text-decoration: none; cursor: pointer; }
  .acts .remove { color: var(--danger); }
</style>
