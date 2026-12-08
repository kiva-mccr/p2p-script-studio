<script lang="ts">
  import { untrack } from 'svelte';
  import { isVideo } from '../lib/timeline';
  import { playback } from '../lib/speed.svelte';
  import type { ClipEdit } from '../lib/clipedit';
  import EditedVideo from './EditedVideo.svelte';

  // The playing preview's picture(s) (issue #260): a cut put a new <img> or <video> in place of the old one, and
  // the browser showed nothing until it had decoded it, a flicker of black. Now each shot is a layer drawn over
  // the last one, unseen until its pictures are decoded (a video: its first frame), and only then does the old
  // layer go. paths: the pictures of the moment (two or more: a collage); urls: their blob URLs, by path.
  // edits: each video's edit (AS-5), played as it says.
  // playing: the script is playing (a video plays only then: SB-25's preview is there paused too); at: seconds into
  // the shot, where a video is put while paused and when it has drifted (a seek, a drag of the playhead).
  let { paths, urls, edits = {}, upright = false, playing = true, at }: { paths: string[]; urls: Record<string, string>; edits?: Record<string, ClipEdit | null>; upright?: boolean; playing?: boolean; at?: number } = $props();

  type Layer = { id: number; key: string; paths: string[]; urls: Record<string, string>; edits: Record<string, ClipEdit | null>; waiting: number; ready: boolean };
  let layers = $state<Layer[]>([]);
  let count = 0;
  // A picture's URL counts only as there or not (PF-22): a video's URL changing to its copy in memory mid-shot doesn't
  // start it again. Each layer keeps the URLs it was made with.
  const key = $derived(paths.map((p) => `${p}\n${urls[p] ? 1 : 0}\n${JSON.stringify(edits[p] ?? null)}`).join('\n'));

  $effect(() => {
    const k = key;
    untrack(() => {
      if (layers.at(-1)?.key === k) return;
      const layer: Layer = { id: ++count, key: k, paths: [...paths], urls: Object.fromEntries(paths.map((p) => [p, urls[p] ?? ''])), edits: { ...edits }, waiting: paths.filter((p) => urls[p]).length, ready: false };
      layers = [...layers, layer];
      if (!layer.waiting) show(layer.id);
    });
  });

  // A layer whose pictures are all ready shows, and the layers under it go.
  function show(id: number) {
    const layer = layers.find((l) => l.id === id);
    if (!layer) return;
    layer.ready = true;
    layers = layers.filter((l) => l.id >= id);
  }

  // One picture of a layer is ready to be drawn: decoded, or a video's first frame there. A file that can't be
  // decoded counts as ready too, and none holds the old shot for more than a second.
  function ready(node: HTMLImageElement | HTMLVideoElement, id: number) {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      const layer = layers.find((l) => l.id === id);
      if (layer && --layer.waiting <= 0) show(id);
    };
    if (node instanceof HTMLImageElement) node.decode().then(finish, finish);
    else if (node.readyState >= 2) finish();
    else {
      node.addEventListener('loadeddata', finish, { once: true });
      node.addEventListener('error', finish, { once: true });
    }
    const late = setTimeout(finish, 1000);
    return { destroy: () => { done = true; clearTimeout(late); } };
  }

  // An edited video (AS-5) is ready once it has sought to its cut's start, or after a second at most.
  const counted = new Set<string>();
  function readyFor(id: number, path: string) {
    const token = `${id}\n${path}`;
    if (counted.has(token)) return;
    counted.add(token);
    const layer = layers.find((l) => l.id === id);
    if (layer && --layer.waiting <= 0) show(id);
  }
  function late(_node: HTMLElement, [id, path]: [number, string]) {
    const t = setTimeout(() => readyFor(id, path), 1000);
    return { destroy: () => clearTimeout(t) };
  }

  // A clip plays at the script's speed (AU-15), and follows a change while it plays.
  function speed(node: HTMLVideoElement) {
    $effect(() => {
      node.defaultPlaybackRate = node.playbackRate = playback.rate;
    });
  }
  // A clip follows the player (SB-25): it plays while the script plays and pauses with it, at the playhead's moment.
  // Paused, it is put at `at` (so a click on a block or a dragged playhead shows that frame); playing, only when it is
  // more than half a second off (a seek), never every tick, which would stutter.
  const DRIFT = 0.5;
  function follow(node: HTMLVideoElement) {
    $effect(() => {
      const go = playing, t = at;
      if (t !== undefined && Number.isFinite(t) && (!go || Math.abs(node.currentTime - t) > DRIFT) && node.readyState >= 1) node.currentTime = t;
      if (go && node.paused && !node.ended) node.play().catch(() => {});
      else if (!go && !node.paused) node.pause();
    });
    const start = () => { if (at !== undefined && Number.isFinite(at)) node.currentTime = at; if (playing) node.play().catch(() => {}); };
    node.addEventListener('loadedmetadata', start, { once: true });
    return { destroy: () => node.removeEventListener('loadedmetadata', start) };
  }
</script>

{#each layers as layer (layer.id)}
  <div class="layer" class:waiting={!layer.ready} class:collage-on={layer.paths.length > 1} class:grid={layer.paths.length === 4} class:upright data-ready={layer.ready || undefined}>
    {#each layer.paths as path (path)}
      {#if isVideo(path) && layer.urls[path] && layer.edits[path]}
        <span class="cut" use:late={[layer.id, path]}><EditedVideo url={layer.urls[path]} edit={layer.edits[path]} {playing} rate={playback.rate} muted onReady={() => readyFor(layer.id, path)} /></span>
      {:else if isVideo(path) && layer.urls[path]}
        <video src={layer.urls[path]} muted playsinline preload="auto" use:ready={layer.id} use:speed use:follow></video>
      {:else if layer.urls[path]}
        <img src={layer.urls[path]} alt="" use:ready={layer.id} />
      {:else}
        <span class="vid">{path.split('/').at(-1)}</span>
      {/if}
    {/each}
  </div>
{/each}

<style>
  .layer { position: absolute; inset: 0; display: flex; gap: 3px; background: #0b0b0b; }
  .layer.waiting { opacity: 0; }
  .layer.collage-on { padding: 8% 6%; box-sizing: border-box; }
  .layer.upright { flex-direction: column; }
  .layer.upright.collage-on { padding: 6% 8%; }
  /* Four make a 2×2 grid, wide or upright (lib/collage.ts collageBoxes). */
  .layer.grid, .layer.upright.grid { display: grid; grid-template: 1fr 1fr / 1fr 1fr; padding: 3%; }
  .cut { display: block; }
  img, video, .vid, .cut { flex: 1; min-width: 0; min-height: 0; width: 100%; height: 100%; object-fit: contain; }
  .vid { display: flex; align-items: flex-end; box-sizing: border-box; padding: 4px; background: #2b2b2b; color: #eee; font-size: 10px; overflow: hidden; white-space: nowrap; }
</style>
