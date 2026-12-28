<script lang="ts">
  // The line over the script list while the drive is down, and once after it is back (LF-2b, LF-2c, lib/drive.svelte.ts).
  import { onDestroy } from 'svelte';
  import { drive } from '../lib/drive.svelte';
  import { routeHash } from '../lib/route';
  import Notice from './Notice.svelte';

  onDestroy(() => (drive.done = null)); // said once
</script>

{#if drive.away}
  <Notice kind="note" --notice-margin="0 0 24px">The drive can't be reached, so you're working from this computer. Each script is as it was when last open here; your edits are sent when the drive is back.</Notice>
{:else if drive.done}
  {#if drive.done.edits && !drive.done.ask.length}
    <Notice kind="done" --notice-margin="0 0 24px">The drive is back. Your {drive.done.edits === 1 ? 'edit was' : `${drive.done.edits} edits were`} sent.</Notice>
  {:else if !drive.done.ask.length && !drive.done.failed}
    <Notice kind="done" --notice-margin="0 0 24px">The drive is back.</Notice>
  {/if}
  {#each drive.done.ask as script (script)}
    <Notice kind="note" --notice-margin="0 0 24px">The drive is back. You and someone else changed the same place in <a href={routeHash([script])} data-hide>{script}</a>: open it to pick which to keep.</Notice>
  {/each}
  {#if drive.done.failed}<Notice details={drive.done.failed} --notice-margin="0 0 24px"><span data-hide>{drive.done.failed}</span></Notice>{/if}
{:else if drive.waiting}
  <Notice kind="note" --notice-margin="0 0 24px">Edits you made while the drive was down are still on this computer. They are sent as soon as they can be.</Notice>
{/if}
