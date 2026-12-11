<script lang="ts">
  import { IMAGE } from './Attached.svelte';
  import { RUNS } from '../lib/wikitext';
  import { wikiFile } from '../lib/wiki';
  import { openFile } from '../lib/openfile';
  import { opens } from '../lib/opening.svelte';
  import { untrack } from 'svelte';

  // A file a wiki page shows (AP-69): a picture, or a calculator or simulation that runs in the locked box
  // (public/sandbox.html, framed with sandbox="allow-scripts": no folder, no storage, no network). Anything else is
  // its name, which opens it as Write does.
  let { root, name, alt = '' }: { root: FileSystemDirectoryHandle; name: string; alt?: string } = $props();

  const runs = $derived(RUNS.test(name));
  const picture = $derived(IMAGE.test(name));
  let file = $state<File | null | undefined>(undefined);
  let url = $state('');
  let html = '';
  let frame = $state<HTMLIFrameElement>();
  let height = $state(160);
  let sized = $state(false);
  // A calculator, from the page showing it until it has run and said its height (AR-10).
  if (untrack(() => runs) && !__SEALED__) opens('wiki: calculator', () => sized);

  $effect(() => {
    let gone = false;
    let made = '';
    wikiFile(root, name).then(async (f) => {
      if (gone) return;
      if (f && runs) html = await f.text();
      if (f && picture) url = made = URL.createObjectURL(f);
      file = f;
    });
    return () => ((gone = true), made && URL.revokeObjectURL(made), (url = ''));
  });

  // The frame says when it's ready and how tall its page is; only messages from this frame count.
  function heard(e: MessageEvent) {
    if (!frame || e.source !== frame.contentWindow || !e.data || typeof e.data !== 'object') return;
    if (e.data.ready && html) frame.contentWindow?.postMessage({ html }, '*');
    else if (typeof e.data.height === 'number') ((height = Math.max(60, Math.min(2000, e.data.height))), (sized = true));
  }
</script>

<svelte:window onmessage={heard} />

{#if file === null}
  <p class="missing">Can't find <span data-hide>{name}</span> in the wiki's assets folder.</p>
{:else if file && runs}
  <figure class="runs">
    <figcaption>
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
      <span data-hide>{name}</span><span class="help"> · runs in a locked box: no folder, no internet</span>
    </figcaption>
    {#if __SEALED__}
      <p class="missing">Calculators run on the website version of the app, not the downloaded one.</p>
    {:else}
      <iframe bind:this={frame} src="./sandbox.html" sandbox="allow-scripts" title={name} style:height="{height}px" data-hide></iframe>
    {/if}
  </figure>
{:else if file && picture && url}
  <img src={url} alt={alt || name} data-hide />
{:else if file}
  <button class="named" onclick={() => file && openFile(file, name)}><span data-hide>{name}</span> ↗</button>
{/if}

<style>
  .runs { margin: 12px 0; border: 1px solid var(--line-strong); border-radius: var(--radius-xl); overflow: hidden; }
  figcaption { display: flex; align-items: center; gap: 6px; padding: 6px 10px; background: var(--grey-05); border-bottom: 1px solid var(--line);
    font-size: var(--text-s); color: var(--muted); }
  iframe { display: block; width: 100%; border: 0; background: var(--white); }
  img { display: block; max-width: 100%; margin: 10px 0; border-radius: var(--radius-m); }
  .missing { margin: 8px 0; padding: 8px 10px; font-size: var(--text-m); color: var(--muted); background: var(--grey-04); border-radius: var(--radius-m); }
  .named { min-height: 36px; padding: 0 10px; margin: 6px 0; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); font: inherit; font-size: var(--text-m); }
</style>
