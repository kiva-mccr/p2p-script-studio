<script lang="ts">
  import Wiki from './Wiki.svelte';
  import Window from './Window.svelte';

  // The wiki from the script list (AP-69): the same Wiki as Write's panel, in a wide window over the list, so it
  // opens without a script.
  let { root, me, onClose }: { root: FileSystemDirectoryHandle; me: string; onClose: () => void } = $props();
</script>

<Window labelledby="wiki-title" width={820} gap={48} escape={(e) => !(e.target as Element).closest?.('textarea, input')} {onClose}>
  {#snippet top()}
      <h2 id="wiki-title">Wiki</h2>
  {/snippet}
    <div class="body"><Wiki {root} {me} /></div>
</Window>

<style>
  h2 { margin: 0; font-size: 17px; font-weight: 600; }
  .body { padding: 12px 24px 24px; }
</style>
