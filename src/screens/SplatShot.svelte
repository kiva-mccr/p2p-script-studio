<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { viewBetween, type SplatView } from '../lib/splatview';
  import type { SplatStage } from '../lib/splat';

  // A Gaussian splat in the playing preview (GS-1): drawn live on its own canvas from the row's view, which the
  // preview's stage copies as it does a reversed clip's frames (a `frame` event after each change, lib/shotstage.ts).
  // onCanvas: the canvas, once made; onReady: its first whole picture is drawn (or it can't be).
  // GS-2: with an `end`, the camera glides from `view` to `end` over `seconds` (its turn in the row): `at` seconds into
  // it, and on by its own clock, stopping at the end view while `playing` (times `rate`), as a clip keeps to the script's. `at` undefined (the
  // shot going out, or the script played to its end): where it last was.
  // onFail (KP-89): it can't be drawn (the file, or the graphics card took the canvas back), before its onReady.
  let { url, name, view = null, end = null, seconds = 0, at, playing = false, rate = 1, onCanvas, onReady, onFail }: {
    url: string; name: string; view?: SplatView | null; end?: SplatView | null; seconds?: number; at?: number; playing?: boolean; rate?: number;
    onCanvas: (c: HTMLCanvasElement) => void; onReady: () => void; onFail?: () => void;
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
      stage.look(viewNow(last));
      await stage.settled();
      if (stage.lost) throw new Error('The graphics card took the canvas back');
      if (!gone) (onCanvas(canvas!), onReady());
    }).catch(() => !gone && (onFail?.(), onReady()));
    return () => ((gone = true), sizer.disconnect());
  });
  onDestroy(() => stage?.destroy());
  // Drawn at twice the size shown at most: sharp on a big screen, never a 4K picture for a small preview.
  function fit() {
    if (!stage || !size.w) return;
    const k = Math.min(2, devicePixelRatio || 1);
    stage.size(Math.round(size.w * k), Math.round(size.h * k));
  }
  // The view `t` seconds into the shot.
  function viewNow(t: number): SplatView | null {
    const from = $state.snapshot(view), to = $state.snapshot(end);
    return from && to && seconds > 0 ? viewBetween(from, to, t / seconds) : from;
  }
  // Still: the view at `at`. Playing: on from `at` by the clock, a frame at a time; `data-running` tells the preview's
  // stage the picture moves (lib/shotstage.ts).
  let last = 0; // seconds into the shot last shown
  $effect(() => {
    const t0 = at ?? last, go = playing && !!end && seconds > 0, k = rate;
    last = t0;
    const v = viewNow(t0); // read first: with no stage yet, it must still be followed
    stage?.look(v);
    if (!go || !canvas) return;
    canvas.dataset.running = '1';
    const from = performance.now();
    let raf = 0;
    const tick = () => {
      last = Math.min(seconds, t0 + ((performance.now() - from) / 1000) * k);
      stage?.look(viewNow(last));
      if (last < seconds) raf = requestAnimationFrame(tick);
      else if (canvas) delete canvas.dataset.running; // at the end view: still for the rest of the shot (review)
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (canvas) delete canvas.dataset.running;
    };
  });
</script>

<canvas bind:this={canvas} class="splat"></canvas>

<style>
  .splat { display: block; width: 100%; height: 100%; }
</style>
