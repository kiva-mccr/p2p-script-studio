<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import type { SplatView } from '../lib/splatview';
  import type { SplatStage } from '../lib/splat';

  // A Gaussian splat in the playing preview (GS-1): drawn live on its own canvas from the row's view, which the
  // preview's stage copies as it does a reversed clip's frames (a `frame` event after each change, lib/shotstage.ts).
  // onCanvas: the canvas, once made; onReady: its first whole picture is drawn (or it can't be).
  let { url, name, view = null, onCanvas, onReady }: {
    url: string; name: string; view?: SplatView | null; onCanvas: (c: HTMLCanvasElement) => void; onReady: () => void;
  } = $props();

  let canvas = $state<HTMLCanvasElement>();
  let stage: SplatStage | null = null;
  let size = { w: 0, h: 0 };
  onMount(() => {
    let gone = false;
    const sizer = new ResizeObserver(([e]) => {
      size = { w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) };
      fit();
    });
    sizer.observe(canvas!);
    void import('../lib/splat').then(async ({ SplatStage }) => {
      if (gone) return;
      stage = new SplatStage(canvas!, true, () => canvas?.dispatchEvent(new Event('frame')));
      fit();
      await stage.load(url, name);
      if (gone) return;
      stage.look($state.snapshot(view));
      await stage.settled();
      if (!gone) (onCanvas(canvas!), onReady());
    }).catch(() => !gone && onReady());
    return () => ((gone = true), sizer.disconnect());
  });
  onDestroy(() => stage?.destroy());
  // Drawn at twice the size shown at most: sharp on a big screen, never a 4K picture for a small preview.
  function fit() {
    if (!stage || !size.w) return;
    const k = Math.min(2, devicePixelRatio || 1);
    stage.size(Math.round(size.w * k), Math.round(size.h * k));
  }
  $effect(() => {
    const v = $state.snapshot(view); // read first: with no stage yet, it must still be followed
    stage?.look(v);
  });
</script>

<canvas bind:this={canvas} class="splat"></canvas>

<style>
  .splat { display: block; width: 100%; height: 100%; }
</style>
