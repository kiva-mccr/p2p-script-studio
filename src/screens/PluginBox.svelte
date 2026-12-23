<script lang="ts">
  import Icon from './Icon.svelte';
  import IcLock from '@lucide/svelte/icons/lock';
  import Notice from './Notice.svelte';
  import Spin from './Spin.svelte';
  import { connect, WindowMessenger, type Connection } from 'penpal';
  import { loadPlugin, type Ask } from '../lib/plugins';
  import { madeFile } from '../lib/madefile';
  import { tooBig } from '../lib/comments';
  import { clock } from '../lib/time';
  import type { Plugged } from '../lib/plugged.svelte';

  // One plugin running (PL-1a, lib/plugins.md): someone else's HTML app, in the locked box (public/sandbox.html,
  // framed with sandbox="allow-scripts": no folder, no storage, nothing loaded from the internet). It runs only as
  // it was agreed to: files changed since are not run until agreed to again.
  let { plugged, id }: { plugged: Plugged; id: string } = $props();

  let html = '';
  let adapter = '';
  let asks: Ask[] = [];
  let at = $state<'reading' | 'runs' | 'changed' | 'problem'>('reading');
  let problem = $state('');
  let frame = $state<HTMLIFrameElement>();
  const name = $derived(plugged.of(id)?.name ?? id);

  // Read as its own value: agreeing to or removing another plugin must not start this one again.
  const agreedMark = $derived(plugged.of(id)?.mark);
  $effect(() => {
    let gone = false;
    const mark = agreedMark;
    at = 'reading';
    if (__SEALED__) return;
    loadPlugin(plugged.root, id).then((got) => {
      if (gone) return;
      if (typeof got === 'string') ((problem = got), (at = 'problem'));
      else if (got.mark !== mark) at = 'changed';
      else ((html = got.html), (adapter = got.adapter), (asks = got.plugin.asks), (at = 'runs'));
    });
    // The frame goes with what it ran: so does its line to the site.
    return () => ((gone = true), clearTimeout(later), line?.destroy());
  });

  // The frame says when it's ready, each time it loads (an app's "Start over" may reload it); only this frame's
  // messages count, and all it is ever sent is the agreed app.
  function heard(e: MessageEvent) {
    if (!frame || e.source !== frame.contentWindow || !e.data || typeof e.data !== 'object') return;
    if (e.data.ready && html) ready();
    else if (e.data.loaded) loaded = true;
    else if (e.data.download) caught(e.data.download);
  }

  // The app is posted each time the frame says it's ready, but not more than a few times a second: a plugin that
  // says "ready" over and over would have the site send its whole app (up to 50 MB) each time. A second "ready"
  // inside that time is answered at its end, never dropped (an app that reloads itself must not stay blank).
  const APART = 250;
  let sentAt = 0;
  let later: ReturnType<typeof setTimeout> | undefined;
  function ready() {
    clearTimeout(later);
    const wait = sentAt + APART - performance.now();
    if (wait > 0) return void (later = setTimeout(ready, wait));
    const to = frame?.contentWindow;
    if (!to || !html) return;
    sentAt = performance.now();
    loaded = false;
    answer(to);
    to.postMessage({ html, adapter, plugin: true, tab: plugged.where() }, '*');
  }

  // What the plugin may ask the site (PL-1c), over Penpal: the box's half is `studio` in the frame (src/box/studio.ts).
  // Made again each time the frame loads, and gone with it. Both methods are always there, and each answers only if
  // the agreed plugin.json asked for it; the plugin is told why not. What a plugin sends is checked by the Editor
  // (lib/plugins.ts `checkSuggestion`), and there is a most it can suggest while a script is open.
  const MOST = 30;
  const TRIES = 200; // refused ones count here: each costs the site a look through the script
  let tries = 0;
  let line: Connection | undefined;
  const count = $derived(plugged.suggestedBy(id));
  function answer(to: Window) {
    line?.destroy();
    line = connect({
      messenger: new WindowMessenger({ remoteWindow: to, allowedOrigins: ['*'] }),
      methods: {
        words: () => {
          if (!asks.includes('words')) throw new Error('This plugin did not ask to read the words ("asks" in plugin.json).');
          return { rows: plugged.reader() };
        },
        suggest: async (change: unknown) => {
          if (!asks.includes('suggest')) throw new Error('This plugin did not ask to suggest changes ("asks" in plugin.json).');
          if (++tries > TRIES) throw new Error('This plugin sent too many suggestions that were refused. Open it again to go on.');
          if (plugged.suggestedBy(id) >= MOST) throw new Error(`A plugin can suggest ${MOST} changes at most while a script is open.`);
          // Counted before it is written: thirty sent at once are thirty, not one.
          plugged.countSuggestion(id, 1);
          const no = await plugged.suggester(name, change).catch(() => "The suggestion couldn't be saved.");
          if (no) {
            plugged.countSuggestion(id, -1);
            throw new Error(no);
          }
          return true;
        },
      },
    });
    line.promise.catch(() => {}); // the frame went before it answered
  }

  // A file of a row handed to this plugin (PL-1b): once the app has run, it is dropped on it, and again for each
  // new hand-over. The app gets a copy of that one file's bytes and its name: no folder, no path.
  let loaded = $state(false);
  // With the file goes the tab it was handed from (DR-3): Sketch shows its Review note menu from Review.
  const give = (file: File) => frame?.contentWindow?.postMessage({ file, tab: plugged.where() }, '*');
  const hand = $derived(plugged.hand?.id === id ? plugged.hand : null);
  $effect(() => {
    if (loaded && hand) give(hand.file);
  });

  // The app's own Download, caught in the box (PL-1b): nothing is saved until the person presses Save as a new file.
  // What a plugin posts is not trusted: only a name and a Blob of a size the folder can take are kept, and only the
  // newest, so a plugin can't pile up offers.
  // The offer keeps the row it was made for: a file handed from another row meanwhile doesn't move it there.
  // DR-2: made from a frame of the preview (`frame`: its file's name and its moment), it can go on a comment instead.
  // Only a PNG a comment can take (50 MB) is offered for one: it goes under the frame's .png name.
  const isPng = (file: File) => file.type === 'image/png' || /\.png$/i.test(file.name);
  let made = $state.raw<{ file: File; row: string; n: number; frame?: { name: string; at: number } } | null>(null);
  let saving = $state(false);
  let saved = $state<{ line: string; n: number } | null>(null);
  // Save can't be pressed for a moment after an offer shows or changes: the offer pushes the app down the page, and
  // a click meant for the app (or one a plugin timed its offer for) must not land on Save.
  let settled = $state(false);
  let settle: ReturnType<typeof setTimeout> | undefined;
  function caught(d: unknown) {
    const { name, blob } = (d ?? {}) as { name?: unknown; blob?: unknown };
    const file = saving ? null : madeFile(name, blob);
    if (!file) return;
    made = { file, row: hand?.row ?? '', n: hand?.n ?? 0, frame: hand?.frame === undefined || !isPng(file) || tooBig(file) ? undefined : { name: hand.file.name, at: hand.frame } };
    saved = null;
    settled = false;
    clearTimeout(settle);
    settle = setTimeout(() => (settled = true), 500);
  }
  $effect(() => () => clearTimeout(settle));
  async function save() {
    if (!made || saving || !settled) return;
    saving = true;
    const { file, row, n } = made;
    const line = await plugged.keeper(row, file, name).catch(() => '');
    saving = false;
    if (line) ((saved = { line: line.replace(/^assets\//, ''), n: row ? n : 0 }), (made = null));
    // Why it wasn't kept is a notice on the page, which full screen hides (DR-1): full screen is left to show it.
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  // DR-2: the drawing goes into a new comment's box on its row, under the frame's own name (which holds its moment,
  // lib/framegrab.ts), and a plugin in a window closes: the comment box is behind it.
  function comment() {
    if (!made?.frame || saving || !settled) return;
    const { file, row, frame } = made;
    made = null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (plugged.win === id) (plugged.win = ''), (plugged.hand = null);
    plugged.commenter(row, new File([file], frame.name, { type: file.type || 'image/png' }), frame.at);
  }
</script>

<svelte:window onmessage={heard} />

<section class="plugin" aria-label={name}>
  <header>
    <Icon of={IcLock} size={13} />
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
      <p class="handed"><span>Working on {#if hand.frame === undefined}<b data-hide>{hand.file.name}</b>{:else}<b>the frame at {clock(hand.frame)}</b>{/if}, from row {hand.n}</span>
        <button class="link small" onclick={() => give(hand.file)}>Hand it over again</button></p>
    {/if}
    {#if made}
      <Notice kind="note" row --notice-margin="8px 12px">
        <p>It made <b data-hide>{made.file.name}</b>.</p>
        {#if made.frame}<button class="dark small" disabled={saving || !settled} onclick={comment}>Add to a comment on row {made.n}</button>{/if}
        <button class="{made.frame ? 'outline' : 'dark'} small" class:busy={saving} disabled={saving || !settled} onclick={save}>{#if saving}<Spin /> Saving…{:else}Save as a new file{made.row ? ` on row ${made.n}` : ''}{/if}</button>
        <button class="link small" onclick={() => (made = null)}>Discard</button>
      </Notice>
    {:else if saved}
      <Notice kind="done" --notice-margin="8px 12px">Saved as a new file, <b data-hide>{saved.line}</b>{saved.n ? `, on row ${saved.n}` : ''}.</Notice>
    {/if}
    {#if count}
      <Notice kind="note" --notice-margin="8px 12px">It sent {count === 1 ? 'a suggestion' : `${count} suggestions`} to Comments, where each is accepted or rejected.</Notice>
    {/if}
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
  .handed { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 4px 0 12px; border-bottom: 1px solid var(--line); font-size: var(--text-s); color: var(--muted); }
  .handed span { min-width: 0; overflow-wrap: anywhere; }
  .wait { display: flex; align-items: center; gap: 8px; margin: 12px; color: var(--muted); font-size: var(--text-m); }
  p { margin: 0; }
</style>
