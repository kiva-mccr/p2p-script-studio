<script lang="ts">
  // "Wiki pages to check against" in Screen with an assistant (WL-2g, Kiva's picks 2026-12-28: an Add a page button,
  // remembered for everyone in the folder): the picked pages as chips, and a box to find more. See AssistantPages.md.
  import IcX from '@lucide/svelte/icons/x';
  import Icon from './Icon.svelte';
  import Notice from './Notice.svelte';
  import { focusNow } from '../lib/focusnow';
  import { glide } from '../lib/glide';
  import { pickPage, rulesOf } from '../lib/screenpages';
  import { shownPath, type Page } from '../lib/wiki';

  let { root, pages, picked = $bindable(), me, ready, onChange }: {
    root: FileSystemDirectoryHandle; pages: Page[]; picked: string[]; me: string; ready: boolean; onChange: () => void;
  } = $props();

  let adding = $state(false);
  let query = $state('');
  let failed = $state(false);
  let button = $state<HTMLButtonElement>();

  const by = $derived(new Map(pages.map((p) => [p.path, p])));
  const read = $derived(new Map(pages.map((p) => [p.path, rulesOf(p)])));
  const total = $derived(picked.reduce((sum, path) => sum + (read.get(path)?.words ?? 0), 0));
  const lessons = $derived(picked.reduce((sum, path) => sum + (read.get(path)?.rules.length ?? 0), 0));
  const left = $derived(pages.filter((p) => !picked.includes(p.path)));
  const found = $derived(left.filter((p) => shownPath(p).toLowerCase().includes(query.trim().toLowerCase())));
  const count = (n: number) => `${n.toLocaleString('en')} ${n === 1 ? 'word' : 'words'}`;

  // Shown at once, then written; taken back when it couldn't be.
  const put = (path: string, on: boolean) => (picked = [...picked.filter((p) => p !== path), ...(on ? [path] : [])]);
  function pick(path: string, on: boolean) {
    failed = false;
    put(path, on);
    close();
    onChange();
    pickPage(root, path, on, me).catch(() => {
      put(path, !on);
      onChange();
      failed = true;
    });
  }
  function close() {
    adding = false;
    query = '';
    button?.focus();
  }
  // Esc closes the box, from its input or a page in it, never the window (and the answer pasted there).
  function esc(e: KeyboardEvent) {
    if (e.key === 'Escape') (e.preventDefault(), e.stopPropagation(), close());
  }
  function key(e: KeyboardEvent) {
    esc(e);
    if (e.key === 'Enter' && found[0]) (e.preventDefault(), pick(found[0].path, true));
  }
</script>

<div class="pages" role="group" aria-labelledby="assistant-pages">
  <h4 id="assistant-pages">Wiki pages to check against</h4>
  <div class="picked">
    {#each picked as path (path)}
      {@const page = by.get(path)}
      {#if ready}
        <span class="page" class:gone={!page}>
          <span data-hide>{page?.title ?? path}</span>{#if !page}{' · not found'}{/if}
          <button class="off" aria-label="Take off {page?.title ?? path}" data-hide onclick={() => pick(path, false)}><Icon of={IcX} /></button>
        </span>
      {/if}
    {/each}
    <button class="outline small" bind:this={button} disabled={!ready} aria-expanded={adding} onclick={() => (adding ? close() : (adding = true))}>+ Add a page</button>
  </div>
  {#if adding}
    <div class="find">
      <input bind:value={query} onkeydown={key} placeholder="Find a page" aria-label="Find a page" autocomplete="off" {@attach focusNow} />
      <div class="list" {@attach glide}>
        {#each found as page (page.path)}
          <button class="item" onkeydown={esc} onclick={() => pick(page.path, true)}><span class="name" data-hide>{shownPath(page)}</span><span class="quiet">{count(read.get(page.path)?.words ?? 0)}</span></button>
        {:else}
          <p class="quiet none">{query.trim() ? 'No other page by that name.' : 'No pages to add. Write one in the Wiki, such as a style guide.'}</p>
        {/each}
      </div>
    </div>
  {/if}
  <p class="quiet">{picked.length ? `${lessons} ${lessons === 1 ? 'lesson' : 'lessons'}, about ${count(total)}. Remembered for everyone in this folder.` : 'Such as a style guide or wording rules: each rule counts as a lesson. Remembered for everyone in this folder.'}</p>
  {#if failed}<Notice small>That couldn't be saved. The folder may be busy: try again.</Notice>{/if}
</div>

<style>
  .pages { display: flex; flex-direction: column; align-items: stretch; gap: 6px; }
  h4 { margin: 4px 0 0; font-size: var(--text-m); font-weight: 600; }
  .picked { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .page { display: inline-flex; align-items: center; min-width: 0; padding-left: 12px; border-radius: var(--pill); background: var(--accent-tint); font-size: var(--text-m); overflow-wrap: anywhere; white-space: pre-wrap; }
  .gone { background: var(--tray); color: var(--muted); }
  .off { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; padding: 0; border: 0; border-radius: var(--round); background: none; color: var(--muted); }
  .off:hover { color: var(--ink); }
  .find { padding: 8px; border: 1px solid var(--line-strong); border-radius: var(--radius-xl); }
  input { box-sizing: border-box; width: 100%; height: 36px; padding: 0 10px; border: 1px solid var(--accent); border-radius: var(--radius-l); font: inherit; font-size: var(--text-m); }
  .list { max-height: 200px; margin-top: 4px; overflow-y: auto; }
  .item { display: flex; justify-content: space-between; align-items: center; gap: 12px; width: 100%; min-height: 36px; padding: 6px 10px; border: 0; border-radius: var(--radius-l); background: none; color: inherit; font-size: var(--text-m); text-align: left; }
  .item:hover, .item:focus-visible { background: var(--accent-tint); }
  .item .quiet { flex: none; }
  .name { min-width: 0; overflow-wrap: anywhere; }
  .quiet { margin: 0; font-size: var(--text-m); color: var(--muted); }
  .none { padding: 8px 10px; }
</style>
