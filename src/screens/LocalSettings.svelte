<script lang="ts">
  // Settings › This computer (LF-1): the folder on this computer, what is kept there, Change folder… and Stop using it.
  import { allowLocal, chooseLocal, forgetLocal, local } from '../lib/localfolder.svelte';
  import { SETTINGS_FILE } from '../lib/localsettings';
  import { problem } from '../lib/problems';
  import LocalWhy from './LocalWhy.svelte';

  // team: the team's folder, which this one can't be (or be inside).
  let { team }: { team?: FileSystemDirectoryHandle } = $props();
  let error = $state('');

  async function choose() {
    error = '';
    try {
      error = await chooseLocal(team ?? null);
    } catch (e) {
      error = problem("That folder couldn't be opened. Try again, or pick a different folder.", 'opening the folder on this computer', e);
    }
  }

  async function allow() {
    error = (await allowLocal()) ? '' : 'The browser needs your OK to use the folder. Click Allow again, or choose the folder again if it has moved.';
  }
</script>

<h3>This computer</h3>
{#if local.folder}
  <div class="row">
    <p class="name"><span data-hide>{local.folder.name}</span>{#if !local.ok}<small>The browser asks once more before using it.</small>{/if}</p>
    {#if !local.ok}<button class="outline" onclick={allow}>Allow</button>{/if}
    <button class="outline" onclick={choose}>Change folder…</button>
  </div>
  {#if local.ok}
    <p class="hint">Kept there: your settings and shortcuts ({SETTINGS_FILE}). Nothing in it is shared with the team.</p>
    {#if local.found}<p class="hint" role="status">Settings found in this folder are used from the next time the app opens.</p>{/if}
  {/if}
  <button class="link stop" onclick={forgetLocal}>Stop using it</button>
{:else}
  <LocalWhy />
  <button class="outline choose" onclick={choose}>Choose a folder…</button>
{/if}
{#if error}<p class="error" role="alert">{error}</p>{/if}

<style>
  h3 { margin: 24px 0 12px; font-size: 13px; font-weight: 600; color: var(--muted); }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .name { flex: 1 1 160px; min-width: 0; margin: 0; font-size: 14px; font-weight: 500; overflow-wrap: anywhere; }
  .name small { display: block; font-size: 13px; font-weight: 400; color: var(--muted); }
  .hint { margin: 8px 0 0; font-size: 13px; line-height: 1.5; color: var(--muted); }
  .choose { margin-top: 10px; }
  .stop { padding: 0; margin-top: 4px; font-size: 13px; }
  .error { margin: 8px 0 0; font-size: 13px; color: var(--danger); }
</style>
