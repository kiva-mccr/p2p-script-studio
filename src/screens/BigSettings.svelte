<script lang="ts">
  // Settings › Big example (BX-2, mock-up https://claude.ai/artifact/DZZHadohUJHWF1WN32RpYh): the long episode with
  // NASA footage (BX-1). On the website it is fetched into this browser here, with its progress; then Open, Start over
  // and Remove, which App.svelte does (lib/help.svelte.ts `big`). The sealed app can't reach a website: it shows the
  // steps to download the zip and open it as a folder.
  import { bigReady, getBig, startOverBig } from '../lib/bigexample';
  import { big } from '../lib/help.svelte';
  import { problem } from '../lib/problems';
  import { REPO } from '../lib/version';

  let ready = $state(bigReady());
  // Getting it, or getting it again for Start over: "X of Y MB" and the bar, the same for both.
  let getting = $state<{ what: string; done: number; total: number } | null>(null);
  let failed = $state('');
  // Just got or started over: it is never opened by itself (the user, 2026-12-10); Open breathes until clicked.
  let fresh = $state(false);
  let undoStart = $state<(() => Promise<unknown>) | null>(null); // Undo for Start over, shown for UNDO_FOR
  let undoTimer: ReturnType<typeof setTimeout> | undefined;
  let stop: AbortController | null = null;
  const UNDO_FOR = 10000; // as long as the example's own bar offers it (App.svelte)
  const mb = (bytes: number) => Math.round(bytes / 1e6);

  async function get() {
    failed = '';
    stop = new AbortController();
    getting = { what: 'Getting the big example', done: 0, total: 0 };
    try {
      await getBig((done, total) => (getting = { what: 'Getting the big example', done, total }), stop.signal);
      ready = true;
      fresh = true;
    } catch (e) {
      if (!stop.signal.aborted) failed = problem("The big example couldn't be fetched. Try again: it picks up where it left off.", 'fetching the big example', e);
    } finally {
      getting = null;
    }
  }

  // Open, it starts over in place with the example's own Undo bar (App.svelte). Closed, it starts over here, with its
  // progress (it copies the old one for Undo, then fetches 150 MB again): before, nothing showed for minutes.
  async function startOver() {
    if (big.open) return void big.restart++;
    failed = '';
    getting = { what: 'Starting over', done: 0, total: 0 };
    try {
      const { undo } = await startOverBig((done, total) => (getting = { what: 'Starting over', done, total }));
      fresh = true;
      undoStart = undo;
      clearTimeout(undoTimer);
      undoTimer = setTimeout(() => (undoStart = null), UNDO_FOR);
    } catch (e) {
      failed = problem("The big example couldn't be started over. Try again.", 'starting the big example over', e);
    } finally {
      getting = null;
    }
  }

  async function undoStartOver() {
    const back = undoStart;
    undoStart = null;
    failed = '';
    getting = { what: 'Putting the old one back', done: 0, total: 0 }; // so Open can't open it half put back
    try {
      await back?.();
    } catch (e) {
      failed = problem("The big example couldn't be put back.", 'undoing the big example start over', e);
    } finally {
      getting = null;
    }
  }

  function open() {
    fresh = false;
    big.asked++;
  }

  function remove() {
    ready = false;
    fresh = false;
    undoStart = null;
    big.remove++;
  }

  $effect(() => () => clearTimeout(undoTimer));
</script>

{#if __SEALED__}
  <p class="hint">One long episode with real footage that uses every feature, for checking playback and export.</p>
  <ol>
    <li>Download <a href="{REPO}/releases?q=big-example" target="_blank" rel="noreferrer">big-example.zip from GitHub</a> (about 145 MB).</li>
    <li>Unzip it anywhere on this computer.</li>
    <li>Open the unzipped <b>Water Cycle</b> folder, as you would your scripts folder.</li>
  </ol>
  <p class="hint help">It's a real folder, so your changes are saved into it. To start over, unzip it again.</p>
{:else if getting}
  <p class="status" aria-live="polite">{getting.what}{getting.total ? `: ${mb(getting.done)} of ${mb(getting.total)} MB` : '…'}</p>
  <progress max={getting.total || 1} value={getting.done}></progress>
  {#if getting.what === 'Getting the big example'}
    <p class="hint help">It's kept in this browser, so next time it opens at once. If it stops, it picks up where it left off.</p>
    <p class="row"><button class="outline" onclick={() => stop?.abort()}>Cancel</button></p>
  {:else if getting.what === 'Starting over'}
    <p class="hint help">The old copy is kept, so Undo can bring it back.</p>
  {/if}
{:else if ready}
  <p class="hint">{big.open ? 'In this browser, open now.' : fresh ? 'Ready, as new.' : 'In this browser.'}</p>
  <p class="row">
    {#if !big.open}<button class="dark" class:breathe={fresh} onclick={open}>Open</button>{/if}
    {#if undoStart}<button class="outline" onclick={undoStartOver}>Undo</button>
    {:else}<button class="outline" onclick={startOver}>Start over</button>{/if}
    <button class="outline" onclick={remove}>Remove</button>
  </p>
  {#if fresh && !big.open}
    <p class="hint help">Open it when you like.</p>
  {:else}
    <p class="hint help">Start over works like the small example's, with Undo. Remove frees the space; Get fetches it again.</p>
  {/if}
  {#if failed}<p class="problem" role="alert">{failed}</p>{/if}
{:else}
  <p class="hint">One long episode with real footage that uses every feature, for checking playback and export. About 145 MB, kept in this browser.</p>
  <p class="row"><button class="dark" onclick={get}>Get the big example</button></p>
  {#if failed}<p class="problem" role="alert">{failed}</p>{/if}
{/if}

<style>
  .row { display: flex; gap: 8px; margin: 10px 0 0; }
  .row button { min-height: 36px; padding: 0 14px; font-size: var(--text-m); }
  .status { margin: 0 0 8px; font-size: var(--text-l); }
  progress { width: 100%; height: 8px; }
  ol { margin: 8px 0 0; padding-left: 20px; font-size: var(--text-l); line-height: 1.6; }
  /* Open breathes once the big example is ready (the user, 2026-12-10): a soft ring that swells and fades. */
  .breathe { animation: breathe 2.4s ease-in-out infinite; }
  @keyframes breathe { 0%, 100% { box-shadow: 0 0 0 0 transparent; } 50% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--accent) 28%, transparent); } }
  @media (prefers-reduced-motion: reduce) { .breathe { animation: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 35%, transparent); } }
  .problem { margin: 8px 0 0; font-size: var(--text-m); color: var(--danger); }
</style>
