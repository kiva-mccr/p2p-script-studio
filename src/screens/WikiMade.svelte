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
  let { root, file, page = '', busy = $bindable(false), onDiscard, onSwap }: {
    root: FileSystemDirectoryHandle; file: File; page?: string; busy?: boolean; onDiscard: () => void;
    /** The page this calculator sits in changes its own text (and saves it itself): whether it showed `old`. */
    onSwap?: (old: string, next: string) => boolean;
  } = $props();

  type Place = 'script' | 'wiki';
  const PLACES: Record<Place, string> = { script: "the script's files", wiki: "the wiki's files" };
  // The open script's, when the wiki sits beside one; from the script list there is only the wiki.
  const places = $derived<Place[]>(plugging.at ? ['script', 'wiki'] : ['wiki']);
  let taken = $state<{ place: Place; old: string } | null>(null);
  let pressed = $state('');
  let failed = $state('');
  let saved = $state<{ place: Place; name: string; old: string; rows: number[]; pages: number; missed: boolean } | null>(null);
  // No button can be pressed for a moment after the offer shows or its buttons change: it pushes the page down, and
  // a click meant for the calculator (or one it timed its offer for), or the second click of a double-click on Save,
  // must not land on Save or Replace it (as a plugin's offer, screens/PluginBox.md).
  let settled = $state(false);
  let settle: ReturnType<typeof setTimeout> | undefined;
  function unsettle() {
    settled = false;
    clearTimeout(settle);
    settle = setTimeout(() => (settled = true), 500);
  }
  unsettle();
  $effect(() => () => clearTimeout(settle));

  // One press at a time; `which` is the button that shows Saving….
  async function press(which: string, job: () => Promise<void>) {
    if (busy || !settled) return;
    busy = true;
    pressed = which;
    failed = '';
    try {
      await job();
    } catch (e) {
      failed = problem("The file couldn't be saved. If the shared folder is still syncing, try again in a moment.", 'saving a made file', e);
    }
    busy = false;
  }

  // Where it goes: a name already there asks first.
  async function choose(place: Place) {
    const old = place === 'script' ? await (plugging.at?.newest(file.name) ?? '') : newestCopy(file.name, await listAssets(root));
    if (old) ((taken = { place, old }), unsettle());
    else await keep(place, '');
  }

  // Kept as a new file; with `old`, what showed that file shows the new one instead.
  async function keep(place: Place, old: string) {
    if (place === 'script') {
      const swapped = old ? await plugging.at?.swapper(old, file) : null;
      const line = old ? swapped?.line : await plugging.at?.keeper('', file, 'the wiki');
      if (!line) failed = "It wasn't saved to the script's files.";
      else saved = { place, name: line.replace(/^assets\//, ''), old, rows: swapped?.rows ?? [], pages: 0, missed: false };
      return;
    }
    const name = await addWikiFile(root, file);
    // The file is saved now, whatever becomes of pointing the pages at it: a failure there never asks for a second save.
    const swap = old ? await swapWikiFile(root, old, name, onSwap ? page : '').catch(() => ({ changed: 0, failed: 1 })) : { changed: 0, failed: 0 };
    saved = { place, name, old, rows: [], pages: swap.changed + (old && onSwap?.(old, name) ? 1 : 0), missed: swap.failed > 0 };
  }
</script>

{#if saved}
  <Notice kind="done" --notice-margin="8px 10px">
    Saved as <b data-hide>{saved.name}</b> in {PLACES[saved.place]}{#if !saved.old}{saved.place === 'script' ? ', on no row' : ''}.{:else}.
      {#if saved.rows.length}{saved.rows.length === 1 ? 'Row' : 'Rows'} {saved.rows.join(', ')} now {saved.rows.length === 1 ? 'shows' : 'show'} it.
      {:else if saved.pages}{saved.pages === 1 ? 'A page now shows' : `${saved.pages} pages now show`} it.
      {:else if !saved.missed}Nothing showed <span data-hide>{saved.old}</span>, so nothing was swapped.{/if}
      <span data-hide>{saved.old}</span> is kept.{/if}
  </Notice>
  {#if saved.missed}<Notice --notice-margin="0 10px 8px">Some pages couldn't be changed to show it. Put <span data-hide>![[{saved.name}]]</span> on them by hand.</Notice>{/if}
{:else}
  <Notice kind="note" row --notice-margin="8px 10px">
    {#if taken}
      {@const { place, old } = taken}
      <p><b data-hide>{old}</b> is already in {PLACES[place]}.</p>
      <button class="dark small" class:busy={busy && pressed === 'replace'} disabled={busy || !settled} onclick={() => press('replace', () => keep(place, old))}>{#if busy && pressed === 'replace'}<Spin /> Saving…{:else}Replace it{/if}</button>
      <button class="outline small" class:busy={busy && pressed === 'both'} disabled={busy || !settled} onclick={() => press('both', () => keep(place, ''))}>{#if busy && pressed === 'both'}<Spin /> Saving…{:else}Keep both{/if}</button>
    {:else}
      <p>It made <b data-hide>{file.name}</b>.</p>
      {#each places as place, i (place)}
        <button class={i ? 'outline small' : 'dark small'} class:busy={busy && pressed === place} disabled={busy || !settled} onclick={() => press(place, () => choose(place))}>{#if busy && pressed === place}<Spin /> Saving…{:else}{places.length > 1 ? `Save to ${PLACES[place]}` : 'Save as a new file'}{/if}</button>
      {/each}
    {/if}
    <button class="link small" disabled={busy} onclick={onDiscard}>Discard</button>
  </Notice>
  {#if failed}<Notice --notice-margin="0 10px 8px" details={failed}>{failed}</Notice>{/if}
{/if}

<style>
  p { margin: 0; }
</style>
