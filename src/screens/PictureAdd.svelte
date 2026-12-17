<script lang="ts">
  import IcPlus from '@lucide/svelte/icons/plus';
  import IcUpload from '@lucide/svelte/icons/upload';
  import IcFolder from '@lucide/svelte/icons/folder-open';
  import AddMenu from './AddMenu.svelte';
  import SharedFiles from './SharedFiles.svelte';

  // #846 (Kiva, 2026-12-17: "Doesn't have a reuse???"): the timeline panel's Add, Choose a file… or Reuse a file…, as a
  // row's Images and files has. Reuse a file only where Write passes `root`. See PictureAdd.md.
  let { row, root, here, dir, onChoose, onReused }: {
    row: number; root?: FileSystemDirectoryHandle; here: string; dir: FileSystemDirectoryHandle; onChoose: () => void; onReused: (lines: string[]) => void;
  } = $props();
  let reusing = $state(false);
</script>

<AddMenu label="Add" icon={IcPlus} head="Add a picture or clip to row {row}" what="a picture to row {row}" align="start" ways={[
  { name: 'Choose a file…', icon: IcUpload, run: onChoose },
  ...(root ? [{ name: 'Reuse a file…', icon: IcFolder, run: () => (reusing = true) }] : []),
]} />
{#if reusing && root}<SharedFiles {root} {here} {dir} {row} onAdd={(added) => ((reusing = false), onReused(added.map((a) => a.line)))} onClose={() => (reusing = false)} />{/if}
