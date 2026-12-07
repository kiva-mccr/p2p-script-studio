<script lang="ts">
  import { untrack } from 'svelte';
  import { claimMedia } from '../lib/onesound';
  import { croppedSize, cropTransform, editedLength, sourceTime, type ClipEdit } from '../lib/clipedit';

  // A video played as its edit says (AS-5): from the cut's start to its end, at its speed (times `rate`, the script's
  // playback speed on the timeline), muted, backwards, cropped or flattened. Paused, `poster` (a still) shows
  // cropped the same way. `natural`: as tall as the cropped picture at the box's width (a tile); else it fits inside
  // the box, centred (the timeline's preview). `seconds`: the file's length, when already known.
  let {
    url, edit, poster = '', playing = true, rate = 1, muted = false, natural = false, seconds, label = '', onEnded = () => {}, onReady = () => {}, onMedia = () => {},
  }: {
    url: string; edit: ClipEdit | null; poster?: string; playing?: boolean; rate?: number; muted?: boolean; natural?: boolean; seconds?: number;
    label?: string; onEnded?: () => void; onReady?: () => void; onMedia?: (video: HTMLVideoElement) => void;
  } = $props();

  let video = $state<HTMLVideoElement>();
  let size = $state({ width: 16, height: 9 }); // the file's picture, in px, once known
  let raw = $state<number | null>(null); // the file's length
  let boxW = $state(0), boxH = $state(0);
  const cut = $derived(croppedSize(edit?.crop, size.width, size.height));
  // The cropped picture's size on screen: the box's width (natural), or fitted inside the box.
  const shown = $derived.by(() => {
    if (natural) return { width: boxW, height: boxW * (cut.height / cut.width) };
    const k = Math.min(boxW / cut.width, boxH / cut.height) || 0;
    return { width: cut.width * k, height: cut.height * k };
  });
  const transform = $derived(edit?.crop && shown.width ? cropTransform(edit.crop, size.width, size.height, shown.width, shown.height) : '');

  // A recorded webm says Infinity until asked for a time past its end (lib/cliplength.md).
  async function measure(v: HTMLVideoElement): Promise<number> {
    if (seconds && Number.isFinite(seconds)) return seconds;
    if (Number.isFinite(v.duration)) return v.duration;
    const found = new Promise<void>((done) => v.addEventListener('durationchange', () => done(), { once: true }));
    v.currentTime = 1e9;
    await Promise.race([found, new Promise((done) => setTimeout(done, 3000))]);
    return Number.isFinite(v.duration) ? v.duration : 0;
  }

  async function loaded() {
    const v = video!;
    size = { width: v.videoWidth || 16, height: v.videoHeight || 9 };
    raw = await measure(v);
    v.currentTime = sourceTime(edit, raw, 0);
    onMedia(v);
    onReady();
  }

  // Forwards: the element plays at the edit's speed and stops at the cut's end. Backwards: it is paused and stepped
  // back a frame at a time (browsers can't play backwards), as the clock runs.
  let frame = 0;
  let began = 0, at0 = 0, backRate = 0; // backwards: where it was when last started, when, and at what rate (0: not running)
  function stop() {
    cancelAnimationFrame(frame);
    if (backRate) at0 += ((performance.now() - began) / 1000) * backRate;
    backRate = 0;
  }
  $effect(() => {
    const v = video, length = raw, go = playing, e = edit, r = rate;
    if (!v || length === null) return;
    untrack(() => run(v, length, go, e, r));
    return stop;
  });
  function run(v: HTMLVideoElement, length: number, go: boolean, e: ClipEdit | null, r: number) {
    stop();
    const total = editedLength(e, length);
    const into = () => (e?.reversed ? at0 + ((performance.now() - began) / 1000) * r : (v.currentTime - sourceTime(e, length, 0)) / (e?.speed ?? 1));
    if (!go) return v.pause();
    if (e?.reversed) {
      v.pause();
      at0 = Math.min(at0, total);
      if (at0 >= total - 0.01) at0 = 0;
      began = performance.now();
      backRate = r;
      const tick = () => {
        const t = into();
        if (t >= total) return ((backRate = 0), (at0 = total), onEnded());
        if (!v.seeking) v.currentTime = sourceTime(e, length, t);
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      return;
    }
    if (into() >= total - 0.02) v.currentTime = sourceTime(e, length, 0);
    v.playbackRate = Math.min(16, Math.max(0.0625, (e?.speed ?? 1) * r));
    void v.play().catch(() => {});
    const tick = () => {
      if (into() >= total - 0.01) return (v.pause(), onEnded());
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
</script>

<div class="edited" class:natural bind:clientWidth={boxW} bind:clientHeight={boxH} style:height={natural ? `${shown.height}px` : undefined}>
  <div class="frame" style:width="{shown.width}px" style:height="{shown.height}px">
    <!-- svelte-ignore a11y_media_has_caption -->
    <video bind:this={video} src={url} playsinline preload="auto" muted={muted || !!edit?.muted || !!edit?.reversed} aria-label={label}
      class:cropped={!!transform} style:width={transform ? `${size.width}px` : undefined} style:height={transform ? `${size.height}px` : undefined}
      style:transform={transform || undefined} onloadedmetadata={loaded} onplay={claimMedia}></video>
    {#if poster && !playing}
      <img src={poster} alt="" class:cropped={!!transform} style:width={transform ? `${size.width}px` : undefined} style:height={transform ? `${size.height}px` : undefined}
        style:transform={transform || undefined} />
    {/if}
  </div>
</div>

<style>
  .edited { position: relative; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; overflow: hidden; }
  .edited.natural { display: block; }
  .frame { position: relative; overflow: hidden; flex: none; }
  video, img { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: fill; }
  .cropped { inset: auto; left: 0; top: 0; max-width: none; max-height: none; transform-origin: 0 0; }
</style>
