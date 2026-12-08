<script lang="ts">
  // After Update… (SE-13) reloads the tab: says which version is now open, and offers to remove the downloaded copy
  // (Chrome's Allow). Shown once, on the reload that the update made.
  import { onMount } from 'svelte';
  import { loadFile, saveFile } from '../lib/remember';
  import { removeFile, sameStamp, stampLabel, takeUpdated, type Stamp } from '../lib/selfupdate';

  const now: Stamp = __VERSION__ ? { pr: __VERSION__.pr, at: __VERSION__.at } : 'dev';
  let shown = $state<{ from: Stamp; to: Stamp } | null>(null);
  let download = $state<FileSystemFileHandle | null>(null);
  let note = $state('');

  onMount(async () => {
    shown = takeUpdated();
    if (shown) download = await loadFile('download');
  });

  async function remove() {
    if (!download) return;
    try {
      note = (await removeFile(download)) ? 'The downloaded copy is removed.' : `Chrome didn't remove it: delete ${download.name} from Downloads yourself.`;
    } catch {
      note = `${download.name} was already gone, or couldn't be removed.`;
    }
    keep();
  }

  function keep() {
    download = null;
    saveFile('download', null).catch(() => {});
  }

  function close() {
    keep();
    shown = null;
  }
</script>

{#if shown}
  <div class="updated" role="status" aria-label="Update">
    {#if sameStamp(shown.to, now)}
      <p><b>Updated to {stampLabel(now)}</b> (from {stampLabel(shown.from)}). Your folder, speech models and settings are as they were.</p>
    {:else}
      <p class="bad"><b>The update didn't take:</b> this is still {stampLabel(now)}. Chrome may be showing an older copy: close this tab and open the app's file again.</p>
    {/if}
    {#if note}<p>{note}</p>{/if}
    <div class="buttons">
      {#if download}
        <button class="outline small" onclick={remove}>Remove the downloaded copy</button>
        <button class="outline small" onclick={close}>Keep it</button>
      {:else}
        <button class="outline small" onclick={close}>Close</button>
      {/if}
    </div>
  </div>
{/if}

<style>
  .updated { position: fixed; top: 64px; left: 50%; z-index: 19; transform: translateX(-50%); width: min(560px, calc(100% - 32px));
    box-sizing: border-box; padding: 14px 16px; border: 1px solid #17703a; border-radius: 10px; background: #ecf8f0;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12); font-size: 14px; line-height: 1.5; }
  .updated p { margin: 0 0 8px; color: #1f3b2a; }
  .updated .bad { color: var(--danger); }
  .buttons { display: flex; flex-wrap: wrap; gap: 8px; }
  .small { min-height: 36px; padding: 0 14px; font-size: 13px; }
  .outline { background: #fff; }
</style>
