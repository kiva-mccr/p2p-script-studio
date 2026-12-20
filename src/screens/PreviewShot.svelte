<script lang="ts">
  import { untrack } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import { isSplat, isVideo } from '../lib/filekinds';
  import SplatShot from './SplatShot.svelte';
  import { playback } from '../lib/speed.svelte';
  import { speedOf, type ClipEdit } from '../lib/clipedit';
  import MediaPlayer from './MediaPlayer.svelte';
  import { kind, sample } from '../lib/sense';
  import type { Stage } from '../lib/shotstage';
  import { rasterFor } from '../lib/raster';
  import { collageBoxes, type Box } from '../lib/collage';

  // The playing preview's picture(s) (issue #260): a cut put a new <img> or <video> in place of the old one, and
  // the browser showed nothing until it had decoded it, a flicker of black. Now each shot is a layer drawn over
  // the last one, unseen until its pictures are decoded (a video: its first frame), and only then does the old
  // layer go. paths: the pictures of the moment (two or more: a collage); urls: their blob URLs, by path.
  // edits: each video's edit (AS-5), played as it says.
  // playing: the script is playing (a video plays only then: SB-25's preview is there paused too); at: seconds into
  // the shot, where a video is put while paused and when it has drifted (a seek, a drag of the playhead).
  // next (PB-1): the shot after this one, made ready under it: its pictures decoded and a video at its first frame, so
  // at its cut it only has to come to the top, on the frame it is due, every picture in it together.
  // ats (AS-12): each picture's own seconds, in a collage where one place's pictures take turns, in place of `at`.
  // boxes (step 3): a collage's places once a layout is picked or one is set by hand (lib/collage.ts `placedBoxes`),
  // each picture fitted in its box; without them a collage is laid out as before.
  // moving: the places while one is dragged on the preview (PreviewBoxes), drawn by the shot of the moment. Not in the
  // key: a new layer each move loaded every video and decoded every photo again (Kiva 2026-12-18: lag, flicker).
  let { paths, urls, edits = {}, boxes, moving, upright = false, playing = true, at, ats, next = null }: {
    paths: string[]; urls: Record<string, string>; edits?: Record<string, ClipEdit | null>; boxes?: Box[]; moving?: Box[]; upright?: boolean; playing?: boolean; at?: number; ats?: number[];
    next?: { paths: string[]; edits: Record<string, ClipEdit | null>; boxes?: Box[]; at?: number; ats?: number[] } | null;
  } = $props();

  // z: the order on screen (a layer made ready ahead, `ahead`, is 0, under the shot on show). Layers are never moved
  // in the page: a <video> taken out and put back is paused by the browser. decoded: every picture in it is ready.
  // due: when it was asked for on screen (the "preview: cut" sensor).
  type Layer = { id: number; key: string; paths: string[]; urls: Record<string, string>; edits: Record<string, ClipEdit | null>; boxes?: Box[]; waiting: number;
    decoded: boolean; ready: boolean; ahead: boolean; z: number; at?: number; ats?: number[]; due: number; early: boolean };
  let layers = $state<Layer[]>([]);
  const BLEND = 33; // ms: a cut is a one-frame blend (Kiva's pick, 2026-12-09), drawn by the stage (`.in` without one)

  // PB-11: the pictures are drawn on one canvas by the graphics card (lib/shotstage.ts, Pixi.js, fetched when a
  // preview first shows). The layers below stay in the page as place-holders: they lay the pictures out and play the
  // videos, unseen, and the stage draws each picture in its place-holder's box. `stage` is null while it is coming
  // and false where the browser has no WebGL: then the layers are shown as themselves, as before.
  let stage = $state<Stage | null | false>(null);
  let give!: (s: Stage | null) => void;
  const staged = new Promise<Stage | null>((resolve) => (give = resolve));
  function staging(host: HTMLElement) {
    let made: Stage | null = null, gone = false;
    const from = performance.now();
    import('../lib/shotstage').then((m) => m.makeStage(host)).catch(() => null).then((s) => {
      if (gone) return s?.destroy();
      stage = (made = s) ?? false;
      // Sensor: Pixi's start, from the preview showing to its stage there (the import and `makeStage`), AR-10l.
      sample('preview: start', Math.round(performance.now() - from), { gl: !!s }, 0);
      give(s);
    });
    return () => {
      gone = true;
      made?.destroy();
    };
  }
  $effect(() => {
    const list = layers.map((l) => ({ id: l.id, z: l.z, on: l.ready, ahead: l.ahead, due: l.due }));
    void [moving, layers.map((l) => l.boxes)]; // a place moved: the stage draws again (a still photo's box moving asks nothing else)
    if (stage) stage.arrange(list);
  });
  let count = 0;
  // A picture's URL counts only as there or not (PF-22): a video's URL changing to its copy in memory mid-shot doesn't
  // start it again. Each layer keeps the URLs it was made with.
  const keyOf = (list: string[], cuts: Record<string, ClipEdit | null>, places?: Box[]) =>
    list.map((p) => `${p}\n${urls[p] ? 1 : 0}\n${JSON.stringify(isSplat(p) && cuts[p] ? { ...cuts[p], slot: undefined } : cuts[p] ?? null)}`).join('\n') + (places ? `\n§${JSON.stringify(places)}` : '');
  const pictures = (k: string) => k.split('\n§')[0]; // a key without its places
  const key = $derived(keyOf(paths, edits, boxes));
  // PB-14: only the shot of the moment (its layer's key is `key`) follows the playhead's `at`. The one going out was
  // handed the new shot's time (`at` changes with `key`, before the layers do) and sought for nothing as it went.
  const nextKey = $derived(next ? keyOf(next.paths, next.edits, next.boxes) : '');

  function make(k: string, list: string[], cuts: Record<string, ClipEdit | null>, places: Box[] | undefined, ahead: boolean, from?: number, each?: number[]): Layer {
    const id = ++count;
    const layer: Layer = { id, key: k, paths: [...list], urls: Object.fromEntries(list.map((p) => [p, urls[p] ?? ''])), edits: { ...cuts }, ...(places ? { boxes: places } : {}),
      waiting: list.filter((p) => urls[p]).length, decoded: false, ready: false, ahead, z: ahead ? 0 : id, at: from, ats: each, due: performance.now(), early: false };
    layer.decoded = !layer.waiting;
    return layer;
  }

  $effect(() => {
    const k = key;
    untrack(() => {
      const top = layers.reduce<Layer | null>((t, l) => (!l.ahead && (!t || l.z > t.z) ? l : t), null);
      if (top?.key === k) return;
      const made = layers.find((l) => l.ahead && l.key === k);
      // Only the places changed (one dropped after a drag, or a layout picked), with no layer made ready for it: the
      // shot on show keeps its pictures and moves them, never made again (Kiva 2026-12-18: lag, flicker).
      if (!made && top && pictures(top.key) === pictures(k)) {
        top.key = k;
        top.boxes = boxes;
        return;
      }
      if (made) {
        // Made ready ahead: it comes to the top now.
        made.ahead = false;
        made.z = ++count;
        made.due = performance.now();
        made.early = made.decoded;
        if (made.decoded) show(made.id);
        return;
      }
      const layer = make(k, paths, edits, boxes, false);
      layers = [...layers, layer];
      if (layer.decoded) show(layer.id);
    });
  });
  // The shot after this one: made ready under it; one no longer next goes.
  $effect(() => {
    const k = nextKey, list = next?.paths ?? [], cuts = next?.edits ?? {}, places = next?.boxes, from = next?.at, each = next?.ats;
    untrack(() => {
      layers = layers.filter((l) => !l.ahead || l.key === k);
      if (k && !layers.some((l) => l.key === k)) layers = [make(k, list, cuts, places, true, from, each), ...layers];
    });
  });

  // A layer whose pictures are all ready shows, and the layers under it go (not one made ready ahead).
  function show(id: number) {
    const layer = layers.find((l) => l.id === id);
    if (!layer || layer.ahead) return;
    layer.ready = true;
    // Sensor (lib/sense.ts): from a cut being due to it being on screen, and whether it was made ready ahead.
    sample('preview: cut', Math.round(performance.now() - layer.due), { ahead: layer.early }, 0);
    // PB-3: it fades in over the shot before (`.in`, one frame), which goes once that is done.
    const z = layer.z;
    setTimeout(() => (layers = layers.filter((l) => l.ahead || l.z >= z)), BLEND + 30);
  }
  function decoded(id: number) {
    const layer = layers.find((l) => l.id === id);
    if (!layer || --layer.waiting > 0) return;
    layer.decoded = true;
    show(id);
  }

  // A still is ready to be drawn once decoded. One that can't be decoded counts as ready too, and none holds the old
  // shot for more than a second.
  function ready(node: HTMLImageElement, id: number) {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      decoded(id);
    };
    node.decode().then(finish, finish);
    const late = setTimeout(finish, 1000);
    return { destroy: () => { done = true; clearTimeout(late); } };
  }

  // A photo's place-holder: the stage draws it there, decoded at the size shown. Ready once it is (or can't be read),
  // and after a second at most. The decoding starts at once, while Pixi may still be starting (AR-10l): it waited for
  // the stage first, and its file then queued behind the timeline's other reads.
  // A picture's turn and crop (AS-6) are drawn into it as it is decoded.
  function photo(node: HTMLElement, [id, path, url]: [number, string, string]) {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      decoded(id);
    };
    const edit = layers.find((l) => l.id === id)?.edits[path] ?? null;
    const from = performance.now(), early = rasterFor(node, url, path, edit);
    // Sensor: the decode, the photo's file read and decoded at its box's size.
    void early.image.then(() => sample('preview: decode', Math.round(performance.now() - from), { kind: kind(path) }, 0));
    void staged.then((s) => s ? s.photo(node, id, url, path, early, edit) : early.image.then((r) => void (r?.image instanceof ImageBitmap && r.image.close())))
      .then((there) => there !== undefined && finish());
    const late = setTimeout(finish, 1000);
    return { destroy: () => { done = true; clearTimeout(late); if (stage) stage.take(node); } };
  }
  // A video's frames are drawn in its place-holder's box once its element is there.
  // A reversed clip's frames come on a canvas instead, once its first is drawn (MediaPlayer's `onFrames`).
  function seen(id: number, path: string, video: HTMLMediaElement | HTMLCanvasElement) {
    const slot = video.closest<HTMLElement>('.cut');
    const edit = layers.find((l) => l.id === id)?.edits[path];
    void staged.then((s) => s && slot?.isConnected && s.video(slot, id, video as HTMLVideoElement | HTMLCanvasElement, edit?.crop, speedOf(edit ?? null, video instanceof HTMLMediaElement ? video.duration : undefined)));
  }

  // A splat still being read and sorted (until SplatShot's onReady): its layer shows after a second anyway, so it says
  // so rather than stay black.
  const splatsIn = new SvelteSet<string>();
  const splatsLost = new SvelteSet<string>(); // couldn't be drawn: says so, never plain black

  // A video is ready when the player says so (its first frame is there; an edited one has sought to its cut's
  // start), or after a second at most.
  const counted = new Set<string>();
  function readyFor(id: number, path: string) {
    const token = `${id}\n${path}`;
    if (counted.has(token)) return;
    counted.add(token);
    decoded(id);
  }
  function late(_node: HTMLElement, [id, path]: [number, string]) {
    const t = setTimeout(() => readyFor(id, path), 1000);
    return { destroy: () => { clearTimeout(t); if (stage) stage.take(_node); } };
  }

</script>

<div class="shots" class:gl={!!stage} {@attach staging}>
{#each layers as layer (layer.id)}
  <div class="layer" class:waiting={!layer.ready && !layer.ahead} style:z-index={layer.z} class:placed={layer.paths.length > 1} class:upright class:in={layer.ready} data-ready={layer.ready || undefined} data-frame-skip={layer.ahead || undefined}>
    {#each layer.paths as path, i (path)}
      {@const b = layer.paths.length > 1 ? ((moving && layer.key === key && !layer.ahead ? moving : layer.boxes) ?? collageBoxes(layer.paths.length, upright))[i] : undefined}
      {@const spot = b ? `left:${b.x * 100}%;top:${b.y * 100}%;width:${b.w * 100}%;height:${b.h * 100}%` : undefined}
      {#if isSplat(path) && layer.urls[path]}
        <!-- GS-1: a splat drawn live from the row's view, copied by the stage as a clip's frames are. -->
        <span class="cut" style={spot} use:late={[layer.id, path]}><SplatShot url={layer.urls[path]} name={path} view={layer.edits[path]?.view ?? null}
          end={layer.edits[path]?.end ?? null} seconds={(layer.key === key ? edits : layer.edits)[path]?.slot ?? 0} at={layer.ahead ? layer.ats?.[i] ?? layer.at : layer.key === key ? ats?.[i] ?? at : undefined}
          playing={!layer.ahead && playing} rate={playback.rate} onCanvas={(c) => seen(layer.id, path, c)} onReady={() => (splatsIn.add(`${layer.id}\n${path}`), readyFor(layer.id, path))} onFail={() => splatsLost.add(`${layer.id}\n${path}`)} /></span>
        {#if splatsLost.has(`${layer.id}\n${path}`)}<span class="vid reading" style={spot}>This splat can’t be drawn here.</span>
        {:else if !splatsIn.has(`${layer.id}\n${path}`)}<span class="vid reading" style={spot}>Reading the splat…</span>{/if}
      {:else if isVideo(path) && layer.urls[path]}
        <span class="cut" style={spot} use:late={[layer.id, path]}><MediaPlayer url={layer.urls[path]} edit={layer.edits[path] ?? null} follow={!layer.edits[path]} at={layer.ahead ? layer.ats?.[i] ?? layer.at : layer.key === key ? ats?.[i] ?? at : undefined} start={layer.edits[path] ? (layer.ahead ? layer.ats?.[i] : ats?.[i]) : undefined} playing={!layer.ahead && playing} rate={playback.rate} muted warm name={path} onReady={() => readyFor(layer.id, path)} onMedia={(v) => seen(layer.id, path, v)} onFrames={(c) => seen(layer.id, path, c)} /></span>
      {:else if layer.urls[path] && stage !== false && !/\.gif$/i.test(path)}
        <span class="pic" style={spot} use:photo={[layer.id, path, layer.urls[path]]}></span>
      {:else if layer.urls[path]}
        <!-- No WebGL, or a GIF (it may move: the browser plays it, over the canvas). -->
        <img src={layer.urls[path]} alt="" style={spot} use:ready={layer.id} />
      {:else}
        <span class="vid" data-hide style={spot}>{path.split('/').at(-1)}</span>
      {/if}
    {/each}
  </div>
{/each}
</div>

<style>
  /* Its own stacking order (the layers' z-index), under the preview's card, tag and words. */
  .shots { position: absolute; inset: 0; z-index: 0; }
  .layer { position: absolute; inset: 0; display: flex; gap: 3px; background: var(--ink); }
  .layer.waiting { opacity: 0; }
  /* PB-3: a cut fades the new shot in over the old one in one frame (BLEND, 33 ms); the old stays whole beneath it. */
  .layer.in { animation: cut-in 33ms linear; }
  @keyframes cut-in { from { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .layer.in { animation: none; } }
  /* A collage: each picture in its place's box (an inline style), as the MP4 draws it (lib/collage.ts), so a place
     set by hand (step 3) never moves the others. */
  .placed > :is(img, .pic, .vid, .cut) { position: absolute; }
  .cut { display: block; }
  img, .pic, .vid, .cut { flex: 1; min-width: 0; min-height: 0; width: 100%; height: 100%; object-fit: contain; }
  /* PB-11: with the stage, the canvas under the layers shows the pictures; the layers only hold their places (and
     play the videos), unseen. A file-name chip still shows, in the shot on show. */
  .shots :global(canvas.stage) { position: absolute; inset: 0; z-index: -1; width: 100%; height: 100%; }
  .gl .layer { background: none; animation: none; }
  .gl .cut, .pic { opacity: 0; }
  .gl .layer:not([data-ready]) :is(.vid, img) { visibility: hidden; }
  .reading { position: absolute; inset: 0; }
  .vid { display: flex; align-items: flex-end; box-sizing: border-box; padding: 4px; background: var(--ink-2); color: var(--tray); font-size: var(--text-xs); overflow: hidden; white-space: nowrap; }
</style>
