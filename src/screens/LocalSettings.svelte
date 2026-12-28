<script lang="ts">
  import Notice from './Notice.svelte';
  // Settings › This computer (LF-1): the folder on this computer, what is kept there, Change folder… and Stop using it.
  import { allowLocal, chooseLocal, forgetLocal, local } from '../lib/localfolder.svelte';
  import { SETTINGS_FILE } from '../lib/localsettings';
  import { problem } from '../lib/problems';
  import LocalWhy from './LocalWhy.svelte';
  import { sizeText } from '../lib/time';
  import { clearCopies, copies, LIMIT_GB, LIMIT_MAX, measure, setLimit } from '../lib/localcopies.svelte';

  import { drive } from '../lib/drive.svelte';
  import { anyKept, anyWaiting, clearMirror } from '../lib/mirror';

  // team: the team's folder, which this one can't be (or be inside).
  let { team }: { team?: FileSystemDirectoryHandle } = $props();
  let error = $state('');

  let waiting = $state(false); // edits made while the drive was down aren't sent yet (LF-2c): they are in this folder
  let texts = $state(false); // scripts are kept here (LF-2a), whatever the big files take
  $effect(() => void (local.ok && (measure(), anyKept().then((any) => (texts = any)), anyWaiting().then((any) => (waiting = any)))));
  const stay = $derived(drive.away || waiting);
  // 380 MB, 2.3 GB: what the copies take.

  async function choose() {
    error = '';
    try {
      error = await chooseLocal(team ?? null);
    } catch (e) {
      error = problem("That folder couldn't be opened. Try again, or pick a different folder.", 'opening the folder on this computer', e);
    }
  }

  const clear = async () => (await Promise.all([clearCopies(), clearMirror()]), (texts = await anyKept()));

  async function allow() {
    error = (await allowLocal()) ? '' : 'The browser needs your OK to use the folder. Click Allow again, or choose the folder again if it has moved.';
  }
</script>

<h4>Folder on this computer</h4>
{#if local.folder}
  <div class="row">
    <p class="name"><span data-hide>{local.folder.name}</span>{#if !local.ok}<small>The browser asks once more before using it.</small>{/if}</p>
    {#if !local.ok}<button class="outline" onclick={allow}>Allow</button>{/if}
    <button class="outline" disabled={stay} onclick={choose}>Change folder…</button>
  </div>
  {#if local.ok}
    <p class="hint">Kept there: your settings and shortcuts ({SETTINGS_FILE}), and copies of scripts you open, with their pictures, videos and takes. Nothing in it is shared with the team.</p>
    <label for="copies-limit">Copies of scripts you open</label>
    <div class="row">
      <span class="took" role="status">{copies.bytes < 0 ? 'Counting…' : sizeText(copies.bytes)} of</span>
      <input id="copies-limit" type="number" min="0" max={LIMIT_MAX} step="1" value={copies.limitGb}
        onchange={(e) => { setLimit(Number(e.currentTarget.value)); if (!copies.limitGb) void clear(); e.currentTarget.value = String(copies.limitGb); }} />
      <span class="took">GB</span>
      <button class="outline" disabled={copies.bytes === 0 && !texts} onclick={clear}>Clear</button>
    </div>
    {#if copies.waiting}<p class="hint" role="status">Copying {copies.waiting} {copies.waiting === 1 ? 'file' : 'files'} to this computer…</p>{/if}
    <p class="hint help">A file is copied the first time its script is open, and read from here after, so only the first visit waits on the team's folder. The oldest copies go at the limit; {LIMIT_GB} to start, 0 turns it off. Clearing never touches the team's folder.</p>
    {#if local.found}<p class="hint" role="status">Settings found in this folder are used from the next time the app opens.</p>{/if}
  {/if}
  {#if stay}<p class="hint" role="status">This folder can be changed once the edits you made while the drive was down are sent.</p>{/if}
  <button class="link stop" disabled={stay} onclick={forgetLocal}>Stop using it</button>
{:else}
  <LocalWhy />
  <button class="outline choose" onclick={choose}>Choose a folder…</button>
{/if}
{#if error}<Notice --notice-margin="8px 0 0">{error}</Notice>{/if}

<style>
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .name { flex: 1 1 160px; min-width: 0; margin: 0; font-size: var(--text-l); font-weight: 500; overflow-wrap: anywhere; }
  .name small { display: block; font-size: var(--text-m); font-weight: 400; color: var(--muted); }
  label { display: block; margin: 14px 0 6px; font-size: var(--text-l); font-weight: 500; }
  .took { font-size: var(--text-l); color: var(--ink-2); }
  #copies-limit { width: 90px; min-height: 44px; box-sizing: border-box; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-l);
    font: inherit; font-size: var(--text-l); }
  .choose { margin-top: 10px; }
  .stop { padding: 0; margin-top: 4px; font-size: var(--text-m); }
</style>
