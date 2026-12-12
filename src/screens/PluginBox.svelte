<script lang="ts">
  import Notice from './Notice.svelte';
  import Spin from './Spin.svelte';
  import { loadPlugin } from '../lib/plugins';
  import type { Plugged } from '../lib/plugged.svelte';

  // One plugin running (PL-1a, lib/plugins.md): someone else's HTML app, in the locked box (public/sandbox.html,
  // framed with sandbox="allow-scripts": no folder, no storage, nothing loaded from the internet). It runs only as
  // it was agreed to: files changed since are not run until agreed to again.
  let { plugged, id }: { plugged: Plugged; id: string } = $props();

  let html = '';
  let at = $state<'reading' | 'runs' | 'changed' | 'problem'>('reading');
  let problem = $state('');
  let frame = $state<HTMLIFrameElement>();
  const name = $derived(plugged.of(id)?.name ?? id);

  $effect(() => {
    let gone = false;
    const mark = plugged.of(id)?.mark;
    at = 'reading';
    if (__SEALED__) return;
    loadPlugin(plugged.root, id).then((got) => {
      if (gone) return;
      if (typeof got === 'string') ((problem = got), (at = 'problem'));
      else if (got.mark !== mark) at = 'changed';
      else ((html = got.html), (at = 'runs'));
    });
    return () => (gone = true);
  });

  // The frame says when it's ready, each time it loads (an app's "Start over" may reload it); only this frame's
  // messages count, and all it is ever sent is the agreed app.
  function heard(e: MessageEvent) {
    if (!frame || e.source !== frame.contentWindow || !e.data || typeof e.data !== 'object') return;
    if (e.data.ready && html) frame.contentWindow?.postMessage({ html }, '*');
  }
</script>

<svelte:window onmessage={heard} />

<section class="plugin" aria-label={name}>
  <header>
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
    <b data-hide>{name}</b><span class="help">plugin · runs in a locked box</span>
    <button class="link small" onclick={() => plugged.remove(id)}>Remove</button>
  </header>
  {#if __SEALED__}
    <Notice kind="note" --notice-margin="12px">Plugins run on the website version of the app, not the downloaded one.</Notice>
  {:else if at === 'reading'}
    <p class="wait"><Spin /> Reading the plugin…</p>
  {:else if at === 'problem'}
    <Notice --notice-margin="12px" data-hide>{problem}</Notice>
  {:else if at === 'changed'}
    <Notice kind="note" row --notice-margin="12px">
      <p>This plugin's files changed since you agreed to it, so it wasn't run.</p>
      <button class="outline small" onclick={() => (plugged.remove(id), (plugged.managing = true))}>Look at it again</button>
    </Notice>
  {:else}
    <iframe bind:this={frame} src="./sandbox.html" sandbox="allow-scripts" title={name} data-hide></iframe>
  {/if}
</section>

<style>
  .plugin { flex: 1; min-height: 0; display: flex; flex-direction: column; }
  header { display: flex; align-items: center; gap: 6px; padding: 4px 4px 4px 12px; border-bottom: 1px solid var(--line); background: var(--surface-sunken);
    font-size: var(--text-s); color: var(--muted); }
  header b { color: var(--ink); font-weight: 600; }
  header button { margin-left: auto; }
  iframe { flex: 1; min-height: 0; display: block; width: 100%; border: 0; background: var(--white); }
  .wait { display: flex; align-items: center; gap: 8px; margin: 12px; color: var(--muted); font-size: var(--text-m); }
  p { margin: 0; }
</style>
