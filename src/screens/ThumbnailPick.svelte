<script lang="ts">
  // Choose the published video's thumbnail (YT-1) from the pictures in the script's own files, or upload one (YT-2):
  // copied into the script's assets/ and chosen, in no row.
  import IcUpload from '@lucide/svelte/icons/upload';
  import { assetList } from '../lib/assets';
  import { opens } from '../lib/opening.svelte';
  import { fileKind } from '../lib/filekinds';
  import { addAsset } from '../lib/folder';
  import { problem } from '../lib/problems';
  import { usable } from '../lib/usable';
  import type { Script } from '../lib/script';
  import Icon from './Icon.svelte';
  import Notice from './Notice.svelte';
  import Thumbnail from './Thumbnail.svelte';
  import Window from './Window.svelte';

  let { script, dir, chosen, onPick, onClose }: {
    script: Script; dir: FileSystemDirectoryHandle; chosen: string; onPick: (path: string) => void; onClose: () => void;
  } = $props();
  opens('window: Choose the thumbnail');
  // The rows' pictures, and the one chosen when it is in no row (uploaded, YT-2), first.
  const pictures = $derived.by(() => {
    const paths = assetList(script).flatMap((a) => (a.kind === 'path' && fileKind(a.target) === 'image' ? [a.target] : []));
    return chosen && !paths.includes(chosen) ? [chosen, ...paths] : paths;
  });
  const fileName = (path: string) => path.split('/').pop() ?? path;

  let picker: HTMLInputElement;
  let copying = $state(false);
  let said = $state('');
  let failed = $state('');

  // A picture from this computer (the button or a drop): taken as every browser shows it (a HEIC becomes a JPEG,
  // lib/usable.md), copied into assets/ and chosen. Anything a browser can't show as a picture stays out.
  async function upload(file: File | undefined) {
    if (!file || copying) return;
    [said, failed] = ['', ''];
    copying = true;
    try {
      const shown = await usable(file);
      if (fileKind(shown.file.name) !== 'image') {
        said = shown.said
          ? `${file.name} is a HEIC photo that couldn't be converted just now, so it wasn't added. Try again, or save it as a JPEG first.`
          : `${file.name} isn't a picture a browser can show. Choose a .jpg, .png, .webp or .gif.`;
        return;
      }
      const path = await addAsset(dir, shown.file);
      onPick(path);
      onClose();
    } catch (e) {
      failed = problem("Couldn't copy the picture into the script's folder.", 'uploading a thumbnail', e);
    } finally {
      copying = false;
    }
  }
  function picked() {
    const file = picker.files?.[0];
    picker.value = '';
    void upload(file);
  }
  const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
</script>

<Window labelledby="thumbnail-title" width={640} canClose={!copying} {onClose}>
  {#snippet top()}<h2 id="thumbnail-title">Choose the thumbnail</h2>{/snippet}
  <div class="body" role="group" aria-label="Pictures" ondragover={(e) => hasFiles(e) && e.preventDefault()}
    ondrop={(e) => hasFiles(e) && (e.preventDefault(), upload(e.dataTransfer?.files[0]))}>
    <div class="grid">
      <button class="upload" disabled={copying} onclick={() => picker.click()}>
        <Icon of={IcUpload} size={22} />{copying ? 'Copying…' : 'Upload a picture…'}
      </button>
      {#each pictures as path (path)}
        <button aria-pressed={path === chosen} disabled={copying} onclick={() => (onPick(path), onClose())}>
          <span class="box"><Thumbnail {dir} {path} small /></span>
          <span class="name" data-hide>{fileName(path)}</span>
        </button>
      {/each}
    </div>
    <input bind:this={picker} type="file" accept="image/*,.heic,.heif" hidden onchange={picked} />
    {#if failed}<Notice small details={failed}>{failed}</Notice>{:else if said}<Notice small kind="note">{said}</Notice>{/if}
    {#if chosen}<button class="link" disabled={copying} onclick={() => (onPick(''), onClose())}>No thumbnail</button>{/if}
  </div>
</Window>

<style>
  .body { display: flex; flex-direction: column; align-items: flex-start; gap: 12px; padding: 16px 20px 20px; font-size: var(--text-l); }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; width: 100%; }
  .grid button { display: flex; flex-direction: column; gap: 6px; padding: 6px; border: 1px solid var(--line); border-radius: var(--radius-l); background: none; text-align: left; }
  .grid button:hover, .grid button[aria-pressed='true'] { border-color: var(--accent); }
  .grid .upload { align-items: center; justify-content: center; min-height: 100px; border: 1.5px dashed var(--accent); background: var(--accent-tint); color: var(--accent-dark); font-weight: 500; text-align: center; }
  .grid .upload:disabled { opacity: 0.6; }
  .box { display: block; aspect-ratio: 16 / 9; border-radius: var(--radius-s); background: var(--line); overflow: hidden; }
  .name { font-size: var(--text-s); color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
