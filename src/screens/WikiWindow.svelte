<script lang="ts">
  import { opens } from '../lib/opening.svelte';
  import Wiki from './Wiki.svelte';
  import Window from './Window.svelte';
  import { glide } from '../lib/glide';

  // The wiki from the script list (AP-69): the same Wiki as Write's panel, in a wide window over the list, so it
  // opens without a script. It is as tall as the screen allows, list and page alike, and scrolls inside: grown to
  // each page as it was read and drawn, it jumped five times a click (Kiva's pick A, 2026-12-18).
  let { root, me, onClose }: { root: FileSystemDirectoryHandle; me: string; onClose: () => void } = $props();
  opens('window: Wiki');
</script>

<Window labelledby="wiki-title" width={820} gap={48} escape={(e) => !(e.target as Element).closest?.('textarea, input')} {onClose}>
  {#snippet top()}
      <h2 id="wiki-title">Wiki</h2>
  {/snippet}
    <div class="body" {@attach glide}><Wiki {root} {me} /></div>
</Window>

<style>
  /* The window's gap (48 px) above and below, and its title bar (61 px). */
  .body { box-sizing: border-box; height: calc(100vh - 96px - 61px); min-height: 320px; overflow: auto; padding: 12px 24px 24px; }
</style>
