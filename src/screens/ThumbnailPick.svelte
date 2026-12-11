<script lang="ts">
  // Choose the published video's thumbnail (YT-1) from the pictures in the script's own files.
  import { assetList } from '../lib/assets';
  import { opens } from '../lib/opening.svelte';
  import { previewKind } from '../lib/preview';
  import type { Script } from '../lib/script';
  import Thumbnail from './Thumbnail.svelte';
  import Window from './Window.svelte';

  let { script, dir, chosen, onPick, onClose }: {
    script: Script; dir: FileSystemDirectoryHandle; chosen: string; onPick: (path: string) => void; onClose: () => void;
  } = $props();
  opens('window: Choose the thumbnail');
  const pictures = $derived(assetList(script).filter((a) => a.kind === 'path' && previewKind(a.target) === 'image'));
  const fileName = (path: string) => path.split('/').pop() ?? path;
</script>

<Window labelledby="thumbnail-title" width={640} {onClose}>
  {#snippet top()}<h2 id="thumbnail-title">Choose the thumbnail</h2>{/snippet}
  <div class="body">
    {#if pictures.length}
      <div class="grid">
        {#each pictures as p (p.target)}
          <button aria-pressed={p.target === chosen} onclick={() => (onPick(p.target), onClose())}>
            <span class="box"><Thumbnail {dir} path={p.target} small /></span>
            <span class="name" data-hide>{fileName(p.target)}</span>
          </button>
        {/each}
      </div>
    {:else}
      <p>This script has no pictures yet. Add one to a row's Images &amp; files in Write, then choose it here.</p>
    {/if}
    {#if chosen}<button class="link" onclick={() => (onPick(''), onClose())}>No thumbnail</button>{/if}
  </div>
</Window>

<style>
  .body { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; padding: 16px 20px 20px; font-size: var(--text-l); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; width: 100%; }
  .grid button { display: flex; flex-direction: column; gap: 6px; padding: 6px; border: 1px solid var(--line); border-radius: var(--radius-l); background: none; text-align: left; }
  .grid button:hover, .grid button[aria-pressed='true'] { border-color: var(--accent); }
  .box { display: block; aspect-ratio: 16 / 9; border-radius: var(--radius-s-plus); background: var(--line); overflow: hidden; }
  .name { font-size: var(--text-s); color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  p { margin: 0; line-height: 1.5; }
</style>
