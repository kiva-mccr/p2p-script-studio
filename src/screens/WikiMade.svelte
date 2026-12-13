<script lang="ts">
  import Notice from './Notice.svelte';
  import Spin from './Spin.svelte';
  import { plugging } from '../lib/plugged.svelte';
  import { newestCopy } from '../lib/folder';
  import { addWikiFile, listAssets, swapWikiFile } from '../lib/wiki';
  import { problem } from '../lib/problems';

  // A file a wiki calculator made (WK-1; the mock-up Kiva agreed, 2026-12-13): its own Download, or the picture Take
  // a picture took. Only an offer: the person picks the open script's files or the wiki's, and when the name is
  // there already, Replace it (a new file, and what showed the old one shows it instead: the old file stays) or
  // Keep both. Nothing is ever written over.
  let { root, file, onDiscard, onSwapped }: { root: FileSystemDirectoryHandle; file: File; onDiscard: () => void; onSwapped?: () => void } = $props();

  type Place = 'script' | 'wiki';
  const PLACES: Record<Place, string> = { script: "the script's files", wiki: "the wiki's files" };
  // The open script's, when the wiki sits beside one; from the script list there is only the wiki.
  const places = $derived<Place[]>(plugging.at ? ['script', 'wiki'] : ['wiki']);
  let taken = $state<{ place: Place; old: string } | null>(null);
  let busy = $state(false);
  let failed = $state('');
  let saved = $state<{ place: Place; name: string; old: string; rows: number[]; pages: number } | null>(null);
  // No button can be pressed for a moment after the offer shows: it pushes the page down, and a click meant for the
  // calculator (or one it timed its offer for) must not land on Save (as a plugin's offer, screens/PluginBox.md).
  let settled = $state(false);
  $effect(() => {
    const settle = setTimeout(() => (settled = true), 500);
    return () => clearTimeout(settle);
  });

  // Where it goes: a name already there asks first.
  async function choose(place: Place) {
    if (busy || !settled) return;
    busy = true;
    failed = '';
    try {
      const old = place === 'script' ? await (plugging.at?.newest(file.name) ?? '') : newestCopy(file.name, await listAssets(root));
      if (old) taken = { place, old };
      else await keep(place, '');
    } catch (e) {
      failed = problem("The folder couldn't be read. If the shared folder is still syncing, try again in a moment.", 'looking for a made file', e);
    }
    busy = false;
  }

  // Kept as a new file; with `old`, what showed that file shows the new one instead.
  async function keep(place: Place, old: string) {
    busy = true;
    failed = '';
    try {
      if (place === 'script') {
        const swapped = old ? await plugging.at?.swapper(old, file) : null;
        const line = old ? swapped?.line : await plugging.at?.keeper('', file, 'the wiki');
        if (!line) failed = "It wasn't saved to the script's files.";
        else saved = { place, name: line.replace(/^assets\//, ''), old, rows: swapped?.rows ?? [], pages: 0 };
      } else {
        const name = await addWikiFile(root, file);
        const pages = old ? await swapWikiFile(root, old, name) : 0;
        saved = { place, name, old, rows: [], pages };
        if (pages) onSwapped?.();
      }
    } catch (e) {
      failed = problem("The file couldn't be saved. If the shared folder is still syncing, try again in a moment.", 'saving a made file', e);
    }
    busy = false;
  }
</script>

{#if saved}
  <Notice kind="done" --notice-margin="8px 10px">
    Saved as <b data-hide>{saved.name}</b> in {PLACES[saved.place]}{#if !saved.old}{saved.place === 'script' ? ', on no row' : ''}.{:else}.
      {#if saved.rows.length}{saved.rows.length === 1 ? 'Row' : 'Rows'} {saved.rows.join(', ')} now {saved.rows.length === 1 ? 'shows' : 'show'} it.
      {:else if saved.pages}{saved.pages === 1 ? 'A page now shows' : `${saved.pages} pages now show`} it.
      {:else}Nothing showed <span data-hide>{saved.old}</span>, so nothing was swapped.{/if}
      <span data-hide>{saved.old}</span> is kept.{/if}
  </Notice>
{:else}
  <Notice kind="note" row --notice-margin="8px 10px">
    {#if taken}
      <p><b data-hide>{taken.old}</b> is already in {PLACES[taken.place]}.</p>
      <button class="dark small" class:busy disabled={busy} onclick={() => taken && keep(taken.place, taken.old)}>{#if busy}<Spin /> Saving…{:else}Replace it{/if}</button>
      <button class="outline small" disabled={busy} onclick={() => taken && keep(taken.place, '')}>Keep both</button>
    {:else}
      <p>It made <b data-hide>{file.name}</b>.</p>
      {#each places as place, i (place)}
        <button class={i ? 'outline small' : 'dark small'} class:busy disabled={busy || !settled} onclick={() => choose(place)}>{#if busy && !i}<Spin /> Saving…{:else}{places.length > 1 ? `Save to ${PLACES[place]}` : 'Save as a new file'}{/if}</button>
      {/each}
    {/if}
    <button class="link small" disabled={busy} onclick={onDiscard}>Discard</button>
  </Notice>
  {#if failed}<Notice --notice-margin="0 10px 8px" details={failed}>{failed}</Notice>{/if}
{/if}

<style>
  p { margin: 0; }
</style>
