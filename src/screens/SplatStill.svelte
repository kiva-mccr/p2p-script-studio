<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import type { SplatView } from '../lib/splatview';

  // A Gaussian splat as a picture of one view (GS-1): the row's tile and the timeline's block. `url` is the file's
  // blob URL; `view` none draws its first view. Drawn by lib/splat.ts, fetched only now (three.js and Spark).
  // onFail: the file couldn't be drawn (not a splat after all, or too big for this computer).
  let { url, name, view = null, width, height, onFail }: {
    url: string; name: string; view?: SplatView | null; width: number; height: number; onFail?: () => void;
  } = $props();

  let src = $state('');
  const key = $derived(`${url}\n${JSON.stringify(view)}\n${width}x${height}`);
  $effect(() => {
    void key;
    let gone = false;
    untrack(() => {
      void import('../lib/splat')
        .then((m) => m.splatStill(url, name, view, width * 2, height * 2))
        .then((blob) => {
          if (gone) return;
          if (src) URL.revokeObjectURL(src);
          src = URL.createObjectURL(blob);
        })
        .catch(() => !gone && onFail?.());
    });
    return () => (gone = true);
  });
  onDestroy(() => src && URL.revokeObjectURL(src));
</script>

<span class="splat" style:width="{width}px" style:height="{height}px" data-splat={src ? 'drawn' : 'drawing'}>
  {#if src}<img {src} alt="" />{/if}
  <span class="tag">3D</span>
</span>

<style>
  .splat { position: relative; display: block; max-width: 100%; background: var(--black); overflow: hidden; }
  .splat img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .tag { position: absolute; left: 5px; top: 5px; padding: 1px 5px; border-radius: var(--radius-s); background: var(--ink-a72); color: var(--white);
    font-size: var(--text-xs); line-height: 1.4; font-weight: 600; pointer-events: none; }
</style>
