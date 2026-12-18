<script lang="ts">
  import IcArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
  import Icon from './Icon.svelte';
  import IcLock from '@lucide/svelte/icons/lock';
  import Notice from './Notice.svelte';
  import Spin from './Spin.svelte';
  import WikiMade from './WikiMade.svelte';
  import { madeFile } from '../lib/madefile';
  import { isPicture } from '../lib/filekinds';
  import { RUNS } from '../lib/wikitext';
  import { wikiFile } from '../lib/wiki';
  import { openFile } from '../lib/openfile';
  import { opens } from '../lib/opening.svelte';
  import { untrack } from 'svelte';

  // A file a wiki page shows (AP-69): a picture, or a calculator or simulation that runs in the locked box
  // (public/sandbox.html, framed with sandbox="allow-scripts": no folder, no storage, no network). Anything else is
  // its name, which opens it as Write does.
  let { root, name, alt = '', page = '', onSwap }: { root: FileSystemDirectoryHandle; name: string; alt?: string; page?: string; onSwap?: (old: string, next: string) => boolean } = $props();

  const runs = $derived(RUNS.test(name));
  const picture = $derived(isPicture(name));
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
    else if ('download' in e.data) offer(madeFile(e.data.download?.name, e.data.download?.blob));
    else if ('snapped' in e.data && taking) ((cantTake = !offer(madeFile(name.replace(RUNS, '') + '.png', e.data.snapped))), stopTaking());
  }

  // What the calculator made (WK-1): its own Download, caught in the box, or the picture the box took of itself
  // when Take a picture asked (the site can't see into the box). Not trusted and only an offer (lib/madefile.md):
  // the newest alone, saved when the person says where (WikiMade).
  let made = $state.raw<File | null>(null);
  // Not while one is being saved: a new offer would take the place of the one whose result is about to show.
  let saving = $state(false);
  const offer = (file: File | null) => (file && !saving && (made = file), !!file);
  let taking = $state(false);
  let cantTake = $state(false);
  let wait: ReturnType<typeof setTimeout> | undefined;
  const stopTaking = () => (clearTimeout(wait), (taking = false));
  function take() {
    if (taking) return;
    taking = true;
    cantTake = false;
    frame?.contentWindow?.postMessage({ snap: true }, '*');
    wait = setTimeout(() => ((cantTake = true), stopTaking()), 10000); // a calculator stuck in its own work never answers
  }
  $effect(() => () => clearTimeout(wait));
</script>

<svelte:window onmessage={heard} />

{#if file === null}
  <Notice kind="note" --notice-margin="8px 0">Can't find <span data-hide>{name}</span> in the wiki's assets folder.</Notice>
{:else if file && runs}
  <figure class="runs">
    <figcaption>
      <Icon of={IcLock} size={13} />
      <span data-hide>{name}</span><span class="help"> · runs in a locked box: no folder, no internet</span>
      {#if !__SEALED__}<button class="link small" disabled={!sized || taking || saving} onclick={take}>{#if taking}<Spin /> Taking…{:else}Take a picture{/if}</button>{/if}
    </figcaption>
    {#if __SEALED__}
      <Notice kind="note" --notice-margin="8px 0">Calculators run on the website version of the app, not the downloaded one.</Notice>
    {:else}
      <iframe bind:this={frame} src="./sandbox.html" sandbox="allow-scripts" title={name} style:height="{height}px" data-hide></iframe>
      {#if cantTake}<Notice --notice-margin="8px 10px">The picture couldn't be taken. A calculator can also have a Download button of its own.</Notice>{/if}
      {#if made}{#key made}<WikiMade {root} file={made} {page} {onSwap} bind:busy={saving} onDiscard={() => (made = null)} />{/key}{/if}
    {/if}
  </figure>
{:else if file && picture && url}
  <img src={url} alt={alt || name} data-hide />
{:else if file}
  <button class="named" onclick={() => file && openFile(file, name)}><span data-hide>{name}</span> <Icon of={IcArrowUpRight} /></button>
{/if}

<style>
  .runs { margin: 12px 0; border: 1px solid var(--line-strong); border-radius: var(--radius-xl); overflow: hidden; }
  figcaption button { margin-left: auto; white-space: nowrap; }
  figcaption { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 6px 10px; background: var(--surface-sunken); border-bottom: 1px solid var(--line);
    font-size: var(--text-s); color: var(--muted); }
  iframe { display: block; width: 100%; border: 0; background: var(--white); }
  img { display: block; max-width: 100%; margin: 10px 0; border-radius: var(--radius-m); }
  .named { min-height: 36px; padding: 0 10px; margin: 6px 0; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); font: inherit; font-size: var(--text-m); }
</style>
