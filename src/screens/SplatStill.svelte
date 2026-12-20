<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import type { SplatView } from '../lib/splatview';

  // A Gaussian splat as a picture of one view (GS-1): the row's tile and the timeline's block. `url` is the file's
  // blob URL; `view` none draws its first view. Drawn by lib/splat.ts, fetched only now (three.js and Spark).
  // onFail: the file couldn't be drawn (not a splat after all, or too big for this computer). onDrawn: its picture
  // is there (or can't be). `fill`: as big as its box, no tag (a clip on top in the preview, a file shown big); it is
  // drawn `width` × `height` all the same.
  let { url, name, view = null, width, height, fill = false, tag = '3D', onFail, onDrawn }: {
    url: string; name: string; view?: SplatView | null; width: number; height: number; fill?: boolean; tag?: string; onFail?: () => void; onDrawn?: () => void;
  } = $props();

  let src = $state('');
  let failed = $state(false);
  const key = $derived(`${url}\n${JSON.stringify(view)}\n${width}x${height}`);
  $effect(() => {
    void key;
    const stop = new AbortController();
    const gone = () => stop.signal.aborted;
    untrack(() => {
      void import('../lib/splat')
        .then((m) => m.splatStill(url, name, view, width * 2, height * 2, stop.signal))
        .then((blob) => {
          if (gone()) return;
          if (src) URL.revokeObjectURL(src);
          src = URL.createObjectURL(blob);
        })
        .catch(() => !gone() && ((failed = true), onFail?.()))
        .finally(() => !gone() && onDrawn?.());
    });
    return () => stop.abort(); // a picture not yet begun is never drawn (scrolled past)
  });
  onDestroy(() => src && URL.revokeObjectURL(src));
</script>

<span class="splat" class:fill style:width={fill ? undefined : `${width}px`} style:height={fill ? undefined : `${height}px`} data-splat={src ? 'drawn' : 'drawing'}>
  {#if src}<img {src} alt="" />{/if}
  <!-- Until its first picture: "Reading the splat…", as the Edit window says (a big capture takes a while). -->
  {#if !fill}<span class="tag">{src || failed ? tag : 'Reading the splat…'}</span>{/if}
</span>

<style>
  .splat { position: relative; display: block; max-width: 100%; background: var(--black); overflow: hidden; }
  .splat.fill { width: 100%; height: 100%; max-width: none; }
  .splat img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .tag { position: absolute; left: 5px; top: 5px; padding: 1px 5px; border-radius: var(--radius-s); background: var(--ink-a72); color: var(--white);
    font-size: var(--text-xs); line-height: 1.4; font-weight: 600; pointer-events: none; }
</style>
