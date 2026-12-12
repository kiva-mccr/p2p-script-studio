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
    if (e.data.ready && html) ((loaded = false), frame.contentWindow?.postMessage({ html }, '*'));
    else if (e.data.loaded) loaded = true;
    else if (e.data.download) caught(e.data.download);
  }

  // A file of a row handed to this plugin (PL-1b): once the app has run, it is dropped on it, and again for each
  // new hand-over. The app gets a copy of that one file's bytes and its name: no folder, no path.
  let loaded = $state(false);
  const hand = $derived(plugged.hand?.id === id ? plugged.hand : null);
  $effect(() => {
    if (loaded && hand) frame?.contentWindow?.postMessage({ file: hand.file }, '*');
  });

  // The app's own Download, caught in the box (PL-1b): nothing is saved until the person presses Save as a new file.
  // What a plugin posts is not trusted: only a name and a Blob of a size the folder can take are kept, and only the
  // newest, so a plugin can't pile up offers.
  const MADE_LIMIT = 500 * 1024 * 1024;
  let made = $state.raw<File | null>(null);
  let saving = $state(false);
  let saved = $state('');
  function caught(d: unknown) {
    const { name, blob } = (d ?? {}) as { name?: unknown; blob?: unknown };
    if (typeof name !== 'string' || !(blob instanceof Blob) || !blob.size || blob.size > MADE_LIMIT) return;
    made = new File([blob], (name.split(/[\\/]/).pop() ?? '').replace(/^\.+/, '').trim().slice(0, 120) || 'download', { type: blob.type });
    saved = '';
  }
  async function save() {
    if (!made || saving) return;
    saving = true;
    const file = made;
    const ok = await plugged.keeper(hand?.row ?? '', file, name).catch(() => false);
    saving = false;
    if (ok) ((saved = file.name), made === file && (made = null));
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
    {#if hand}
      <p class="handed"><span>Working on <b data-hide>{hand.file.name}</b>, from row {hand.n}</span>
        <button class="link small" onclick={() => frame?.contentWindow?.postMessage({ file: hand.file }, '*')}>Hand it over again</button></p>
    {/if}
    {#if made}
      <Notice kind="note" row --notice-margin="8px 12px">
        <p>It made <b data-hide>{made.name}</b>.</p>
        <button class="dark small" class:busy={saving} disabled={saving} onclick={save}>{#if saving}<Spin /> Saving…{:else}Save as a new file{hand ? ` on row ${hand.n}` : ''}{/if}</button>
        <button class="link small" onclick={() => (made = null)}>Discard</button>
      </Notice>
    {:else if saved}
      <Notice kind="done" --notice-margin="8px 12px">Saved <b data-hide>{saved}</b> as a new file{hand ? ` on row ${hand.n}` : ''}.</Notice>
    {/if}
    <iframe bind:this={frame} src="./sandbox.html" sandbox="allow-scripts" title={name} data-hide></iframe>
  {/if}
</section>

<style>
  .plugin { flex: 1; min-height: 0; display: flex; flex-direction: column; }
  header { display: flex; align-items: center; gap: 6px; padding: 4px 4px 4px 12px; border-bottom: 1px solid var(--line); background: var(--grey-05);
    font-size: var(--text-s); color: var(--muted); }
  header b { color: var(--ink); font-weight: 600; }
  header button { margin-left: auto; }
  iframe { flex: 1; min-height: 0; display: block; width: 100%; border: 0; background: var(--white); }
  .handed { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 4px 0 12px; border-bottom: 1px solid var(--line); font-size: var(--text-s); color: var(--muted); }
  .handed span { min-width: 0; overflow-wrap: anywhere; }
  .wait { display: flex; align-items: center; gap: 8px; margin: 12px; color: var(--muted); font-size: var(--text-m); }
  p { margin: 0; }
</style>
