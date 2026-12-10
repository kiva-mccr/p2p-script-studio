<script lang="ts">
  // Settings › Big example (BX-2, mock-up https://claude.ai/artifact/DZZHadohUJHWF1WN32RpYh): the long episode with
  // NASA footage (BX-1). On the website it is fetched into this browser here, with its progress; then Open, Start over
  // and Remove, which App.svelte does (lib/help.svelte.ts `big`). The sealed app can't reach a website: it shows the
  // steps to download the zip and open it as a folder.
  import { bigReady, getBig } from '../lib/bigexample';
  import { big } from '../lib/help.svelte';
  import { problem } from '../lib/problems';
  import { REPO } from '../lib/version';

  let ready = $state(bigReady());
  let getting = $state<{ done: number; total: number } | null>(null);
  let failed = $state('');
  let stop: AbortController | null = null;
  const mb = (bytes: number) => Math.round(bytes / 1e6);

  async function get() {
    failed = '';
    stop = new AbortController();
    getting = { done: 0, total: 0 };
    try {
      await getBig((done, total) => (getting = { done, total }), stop.signal);
      ready = true;
      big.asked++;
    } catch (e) {
      if (!stop.signal.aborted) failed = problem("The big example couldn't be fetched. Try again: it picks up where it left off.", 'fetching the big example', e);
    } finally {
      getting = null;
    }
  }

  function remove() {
    ready = false;
    big.remove++;
  }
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
  <p class="status" aria-live="polite">Getting the big example: {mb(getting.done)} of {mb(getting.total)} MB</p>
  <progress max={getting.total || 1} value={getting.done}></progress>
  <p class="hint help">It's kept in this browser, so next time it opens at once. If it stops, it picks up where it left off.</p>
  <p class="row"><button class="outline" onclick={() => stop?.abort()}>Cancel</button></p>
{:else if ready}
  <p class="hint">In this browser{big.open ? ', open now' : ''}.</p>
  <p class="row">
    {#if !big.open}<button class="dark" onclick={() => big.asked++}>Open</button>{/if}
    <button class="outline" onclick={() => big.restart++}>Start over</button>
    <button class="outline" onclick={remove}>Remove</button>
  </p>
  <p class="hint help">Start over works like the small example's, with Undo. Remove frees the space; Open fetches it again.</p>
{:else}
  <p class="hint">One long episode with real footage that uses every feature, for checking playback and export. About 145 MB, kept in this browser.</p>
  <p class="row"><button class="dark" onclick={get}>Open the big example</button></p>
  {#if failed}<p class="problem" role="alert">{failed}</p>{/if}
{/if}

<style>
  .row { display: flex; gap: 8px; margin: 10px 0 0; }
  .row button { min-height: 36px; padding: 0 14px; font-size: 13px; }
  .status { margin: 0 0 8px; font-size: 14px; }
  progress { width: 100%; height: 8px; }
  ol { margin: 8px 0 0; padding-left: 20px; font-size: 14px; line-height: 1.6; }
  .problem { margin: 8px 0 0; font-size: 13px; color: var(--danger); }
</style>
