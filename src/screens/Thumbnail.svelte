<script lang="ts">
  // A picture from a script's own files, filling its box (YT-1): the published video's thumbnail. Never loaded from
  // another site. `small`: this browser's kept small copy is enough (PF-21); without it the file itself is shown.
  import { assetFile } from '../lib/folder';
  import { makePreview, revokePreview, type Preview } from '../lib/preview';
  import { thumbKey } from '../lib/thumbs';

  let { dir, path, small = false }: { dir: FileSystemDirectoryHandle; path: string; small?: boolean } = $props();
  let url = $state('');
  $effect(() => {
    const [d, p, s] = [dir, path, small];
    let made: Preview | null = null;
    let gone = false;
    url = '';
    if (!p) return;
    void (async () => {
      const file = await assetFile(d, p).catch(() => null);
      made = file ? await makePreview(file, p, s ? thumbKey(d.name, p) : undefined).catch(() => null) : null;
      if (gone) revokePreview(made);
      else url = made && (made.kind === 'image' || made.kind === 'tif') ? made.url : '';
    })();
    return () => {
      gone = true;
      revokePreview(made);
    };
  });
</script>

{#if url}<img src={url} alt="" />{/if}

<style>
  img { display: block; width: 100%; height: 100%; object-fit: cover; }
</style>
