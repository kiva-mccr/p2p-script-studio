<script lang="ts">
  import { untrack } from 'svelte';
  import { mediaLength, mediaRate, playable } from '../lib/media';
  import { claimMedia } from '../lib/onesound';
  import { opening, sample, sense } from '../lib/sense';
  import { croppedSize, cropTransform, editedLength, looped, MIN_LOOP, sourceTime, speedOf, type ClipEdit } from '../lib/clipedit';
  import { backwards, paint, taken, type Backwards } from '../lib/backwards';

  // The one player (CR-8): every video or sound a screen plays from a file goes through here. Three ways to use it:
  // - `bare` or `kind="audio"`: the bare element with no controls of its own, played by the screen (which gets the
  //   element from `onMedia`, most often for screens/PlayerBar.svelte); `time`, `on` and `length` can be bound to follow it.
  // - `playing`: a video played as its edit says (AS-5): from the cut's start to its end, at its speed (times `rate`,
  //   the script's playback speed on the timeline), muted, backwards, cropped or flattened. Paused, `poster` (a still)
  //   shows cropped the same way. `natural`: as tall as the cropped picture at the box's width (a tile); else it fits
  //   inside the box, centred (the timeline's preview). `seconds`: the file's length, when already known.
  // - `follow`: a video with no edit that keeps to someone else's clock (the timeline's preview, SB-25): it plays
  //   while `playing`, and is put at `at` (seconds) while paused or when it has drifted.
  // Whatever makes sound takes its turn (AU-13); `muted` never does, nor one `led` by something that takes the turn
  // itself (the script's player, which plays takes in it: lib/takesound.ts hands it each take, so it has no `url`).
  let {
    url, kind = 'video', edit = null, poster = '', playing = true, rate = 1, muted = false, natural = false, seconds, label = '',
    bare: plain = false, autoplay = false, preload = 'auto', follow = false, led = false, at, start, warm = false, name,
    time = $bindable(0), on = $bindable(false), length = $bindable(NaN),
    onEnded = () => {}, onReady = () => {}, onMedia = () => {}, onFrames = () => {}, onError = () => {},
  }: {
    url?: string; kind?: 'video' | 'audio'; edit?: ClipEdit | null; poster?: string; playing?: boolean; rate?: number; muted?: boolean; natural?: boolean;
    seconds?: number; label?: string; bare?: boolean; autoplay?: boolean; preload?: 'auto' | 'metadata'; follow?: boolean; led?: boolean; at?: number;
    start?: number; // an edited clip begins this far into its cut (read once, as the file loads: AS-12)
    // Reversed: start decoding its frames backwards while still paused (PB-25: the timeline's preview, for the shot on
    // show before Play and the one made ready ahead), not on the first play.
    warm?: boolean;
    name?: string; // the file's path: a reversed clip the timeline opened early is taken (lib/backwards.ts `early`)
    time?: number; on?: boolean; length?: number;
    onEnded?: () => void; onReady?: () => void; onMedia?: (media: HTMLMediaElement) => void; onError?: () => void;
    // Reversed: the canvas its frames are drawn on, once the first is (the timeline's stage draws from it instead).
    onFrames?: (canvas: HTMLCanvasElement) => void;
  } = $props();

  const bare = $derived(plain || kind === 'audio');
  const claim = (event: Event) => { if (!muted && !led) claimMedia(event); };

  // Bare: `time`, `on` and `length` follow the element, every frame while it plays so a fill moves smoothly.
  function watched(el: HTMLMediaElement) {
    let frame = 0;
    const read = () => {
      time = el.currentTime;
      length = el.duration;
      on = !el.paused && !el.ended;
      if (on) frame = requestAnimationFrame(read);
    };
    const start = () => (cancelAnimationFrame(frame), read());
    const events = ['play', 'pause', 'seeked', 'timeupdate', 'ended', 'emptied', 'loadedmetadata', 'durationchange'];
    for (const e of events) el.addEventListener(e, start);
    untrack(() => onMedia(el));
    return () => {
      cancelAnimationFrame(frame);
      for (const e of events) el.removeEventListener(e, start);
    };
  }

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

  async function loaded() {
    const v = video!;
    size = { width: v.videoWidth || 16, height: v.videoHeight || 9 };
    if (follow) {
      if (at !== undefined && Number.isFinite(at)) v.currentTime = at;
      if (playing) sense('video: start', () => v.play()).catch(() => {});
      return onMedia(v);
    }
    raw = seconds && Number.isFinite(seconds) ? seconds : await mediaLength(v);
    // `start` (AS-12): this far into the cut, when the clip is already running as its player is made (a collage's
    // video over a cut in another place). Short of its end, or playing would take it as run out and start it again.
    // One that repeats (AS-21) is taken round its cut instead.
    const from = start !== undefined && Number.isFinite(start) ? Math.max(0, Math.min(looped(edit, raw, start), editedLength(edit, raw) - 0.1)) : 0;
    if (edit?.reversed) at0 = from;
    v.currentTime = sourceTime(edit, raw, from);
    onMedia(v);
    sought(v);
  }

  // As edited: ready once it has sought to the cut's start and has that frame (or can't be decoded). Ready at once,
  // the timeline's preview showed the layer with no frame yet, and black once the shot under it went: 0.12 to 0.38 s
  // on Kiva's computers as the script came back to its first shot, a 4K clip cut from 0:10 (PB-21).
  function sought(v: HTMLVideoElement) {
    const done = () => {
      v.removeEventListener('seeked', there);
      v.removeEventListener('loadeddata', there);
      v.removeEventListener('error', done);
      onReady();
    };
    const there = () => !v.seeking && v.readyState >= 2 && done();
    v.addEventListener('seeked', there);
    v.addEventListener('loadeddata', there);
    v.addEventListener('error', done);
  }

  // Following: ready once its first frame can be drawn (a cut never shows black, #260), or it can't be decoded.
  function firstFrame(v: HTMLVideoElement) {
    if (!untrack(() => follow)) return;
    const done = () => onReady();
    if (v.readyState >= 2) return untrack(done);
    v.addEventListener('loadeddata', done, { once: true });
    v.addEventListener('error', done, { once: true });
    return () => { v.removeEventListener('loadeddata', done); v.removeEventListener('error', done); };
  }
  // Following: at the speed given, and a change is followed while it plays.
  $effect(() => {
    if (follow && video) video.defaultPlaybackRate = video.playbackRate = mediaRate(rate);
  });
  // Following: it plays while `playing` and pauses with it. Paused, it is put at `at` (a click on a block or a dragged
  // playhead shows that frame); playing, only when it is more than half a second off (a seek), never every tick,
  // which would stutter.
  const DRIFT = 0.5;
  $effect(() => {
    const v = video, go = playing, t = at;
    if (!follow || !v) return;
    const off = t !== undefined && Number.isFinite(t) && v.readyState >= 1 ? v.currentTime - t : null;
    // Sensors (lib/sense.ts): "video: drift", how far the video is from the script's clock while it plays (once a
    // second), and "video: resync" each time that was too far and it was put back.
    if (go && !v.paused && off !== null) untrack(() => {
      sample('video: drift', Math.abs(Math.round(off * 1000)), { drift: Math.round(off * 1000) });
      if (Math.abs(off) > DRIFT) sample('video: resync', Math.abs(Math.round(off * 1000)), undefined, 0);
    });
    // A clip that has run out while its row goes on stays on its last frame: no seek past its end on every tick.
    const over = go && off !== null && t! >= v.duration && v.currentTime >= v.duration - 0.1;
    if (over) return;
    // Paused, only when it isn't there already: asked again while it seeks, the seek starts over and never ends (a
    // clip on top made ready ahead stood with no frame till it played, 2026-12-17).
    if (off !== null && (go ? Math.abs(off) > DRIFT : Math.abs(off) > 0.001)) v.currentTime = t!;
    // PB-1: a little off while playing is put right by running it a touch faster or slower (at most 10%, gone within
    // about a second), never by a seek, which stutters.
    else if (go && off !== null) {
      const want = mediaRate(rate) * (Math.abs(off) < 0.02 ? 1 : 1 - Math.max(-0.1, Math.min(0.1, off)));
      if (Math.abs(v.playbackRate - want) > 0.005) v.playbackRate = want;
    }
    // A video the browser can't decode stays paused whatever is asked: asking again on every frame was 120 play()s a
    // second on Kiva's computer (PB-13).
    if (go && v.paused && !v.ended && !v.error) untrack(() => sense('video: start', () => v.play())).catch(() => {});
    else if (!go && !v.paused) v.pause();
  });

  // Forwards: the element plays at the edit's speed and stops at the cut's end. Backwards (browsers can't play
  // backwards): the element is paused and the file's frames, decoded ahead by lib/backwards.ts, are drawn on a canvas
  // over it as the clock runs. Until the first is there, or where the file can't be decoded that way, the element is
  // stepped back a frame at a time, as before.
  let frame = 0;
  let back: Promise<Backwards | null> | null = null, opened: Backwards | null | undefined; // undefined: still opening
  let canvas = $state<HTMLCanvasElement>();
  let drawn = $state(false); // the canvas has a frame: it shows over the element
  // Opened on the first play backwards, at the size shown; closed when the file or the direction changes.
  $effect(() => {
    void url;
    if (!edit?.reversed) return;
    return () => {
      void back?.then((b) => b?.close());
      [back, opened, drawn] = [null, undefined, false];
    };
  });
  function open(e: ClipEdit, whole: number) {
    if (back) return;
    const width = Math.max(boxW, shown.width, 160) * (devicePixelRatio || 1);
    const w = Math.ceil(width / 128) * 128;
    const own = () => backwards(url!, w).catch(() => null);
    // One opened early that couldn't open (its file still being copied, its URL replaced) is opened again here.
    back = taken(name, w)?.then((b) => b ?? own()) ?? own();
    const mine = back;
    void mine.then((b) => {
      if (back !== mine) return b?.close();
      opened = b;
      b?.warm(sourceTime(e, whole, 0)); // the cut's end, where it starts again
    });
  }
  // PB-25: warm, it opens as soon as the file's length and the box's size are known, so the cut's end is decoded
  // before it plays (it stood about 210 ms on its first frame after Play and each cut).
  $effect(() => {
    const e = edit, whole = raw;
    if (warm && e?.reversed && whole !== null && boxW > 0) untrack(() => open(e, whole));
  });
  function draw(c: ImageBitmap) {
    const out = canvas;
    if (!out) return;
    paint(out, c);
    if (!drawn) {
      drawn = true;
      untrack(() => onFrames(out));
    }
  }
  const STEP = 250; // ms between steps back while the first frame is decoded
  let stepped = -Infinity;
  let began = 0, at0 = 0, backRate = 0; // backwards: where it was when last started, when, and at what rate (0: not running)
  function stop() {
    cancelAnimationFrame(frame);
    if (backRate) at0 += ((performance.now() - began) / 1000) * backRate;
    backRate = 0;
    delete canvas?.dataset.running;
  }
  $effect(() => {
    const v = video, total = raw, go = playing, e = edit, r = rate;
    if (!v || total === null) return;
    untrack(() => run(v, total, go, e, r));
    return stop;
  });
  // PB-24: an edited clip runs on its own clock, so one that waited for its file (a 4K clip on a busy drive stood
  // 2.2 s, then stayed behind its row) is put where its row is (`at`, the shot's seconds) once it is over half a
  // second behind. Only behind: a row's clock that stands (a take stalling) must not pull the picture back again and
  // again. Never while it still waits or seeks, nor within a second of its last seek ending (a seek on a slow drive
  // may wait again). Past the cut's end: its last frame, and the end check pauses it.
  let caught = -Infinity;
  function catchUp(v: HTMLVideoElement, whole: number, total: number, e: ClipEdit | null, now: number) {
    const due = at === undefined ? at : looped(e, whole, at); // AS-21: a repeating clip's row clock, taken round its cut
    if (due === undefined || !Number.isFinite(due) || v.paused || v.error || v.seeking || v.readyState < 3 || performance.now() - caught < 1000) return;
    let off = now - Math.min(due, total);
    if (e?.repeats && off < -total / 2) off += total; // just round again while the row's clock is at the cut's end: ahead, not behind
    if (off >= -DRIFT) return;
    caught = Infinity; // until the seek is over
    v.addEventListener('seeked', () => (caught = performance.now()), { once: true });
    untrack(() => sample('video: resync', Math.round(-off * 1000), { edited: true }, 0));
    v.currentTime = sourceTime(e, whole, Math.min(due, total));
  }
  // Sensor "video: waiting" (PB-24): from the element stopping to wait (for its file's bytes, or after a seek) until it
  // plays again or is paused. `ahead`: the seconds of file it had loaded past where it stood, as it began to wait
  // (none: the file came too slowly; plenty: the decoder or the graphics card held it). `seek`: a seek brought it.
  $effect(() => {
    const v = video;
    if (!v || bare) return;
    let done: ((data: Record<string, number | boolean>) => void) | null = null, ahead = 0, seek = false;
    const wait = () => {
      if (v.paused || done) return;
      const t = v.currentTime, range = [...Array(v.buffered.length).keys()].find((i) => v.buffered.start(i) <= t + 0.05 && v.buffered.end(i) >= t);
      ahead = range === undefined ? 0 : Math.round((v.buffered.end(range) - t) * 100) / 100;
      seek = v.seeking;
      done = opening('video: waiting', performance.now());
    };
    const over = () => { done?.({ ahead, seek }); done = null; };
    const ends = ['playing', 'pause', 'emptied', 'ended', 'error'];
    v.addEventListener('waiting', wait);
    for (const n of ends) v.addEventListener(n, over);
    return () => {
      over();
      v.removeEventListener('waiting', wait);
      for (const n of ends) v.removeEventListener(n, over);
    };
  });
  const SEEK_STEP = 1 / 30; // stepped (past what an element plays): seconds of the file between two seeks
  function run(v: HTMLVideoElement, whole: number, go: boolean, e: ClipEdit | null, r: number) {
    stop();
    const total = editedLength(e, whole);
    const loops = !!e?.repeats && total > MIN_LOOP; // AS-21: round its cut again at the end, never ended
    const into = () => (e?.reversed ? at0 + ((performance.now() - began) / 1000) * r : (v.currentTime - sourceTime(e, whole, 0)) / speedOf(e, whole));
    if (!go) return v.pause();
    if (e?.reversed) {
      v.pause();
      open(e, whole);
      at0 = Math.min(at0, total);
      if (at0 >= total - 0.01) at0 = 0;
      began = performance.now();
      backRate = r;
      let warmed = -1;
      if (canvas) canvas.dataset.running = '1'; // the picture sensors: its frames should be coming (lib/pictures.ts)
      const tick = () => {
        const t = into();
        if (t >= total && !loops) return ((backRate = 0), (at0 = total), delete canvas?.dataset.running, onEnded());
        // Repeating (AS-21): the cut's end, where the next round starts, is decoded again a second before it's due.
        if (loops && t % total > total - 1 && Math.floor(t / total) !== warmed) (warmed = Math.floor(t / total)), opened?.warm(sourceTime(e, whole, 0));
        const c = opened?.frame(sourceTime(e, whole, looped(e, whole, t)));
        if (c) draw(c);
        // Until its first frame is decoded (a long stretch on a busy computer: the snowplough stood still for its
        // whole row, 2026-12-11), or where it can't be, the element is stepped back instead.
        // While decoding, at most every quarter second (each seek decodes from the key frame, beside the worker).
        else if ((opened === null || (!drawn && performance.now() - stepped >= STEP)) && !v.seeking) (v.currentTime = sourceTime(e, whole, looped(e, whole, t))), (stepped = performance.now());
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      return;
    }
    if (into() >= total - 0.02) v.currentTime = sourceTime(e, whole, 0);
    // Faster or slower than an element plays (a clip past 16× or under 1/16×, uncapped 2026-12-14): it stays paused and
    // is put where the clock says, one seek at a time (each waits for the last), from where it stands. Its clock is
    // never behind its row's (`at`, as `catchUp`), and a seek waits until the frame wanted has moved on (a seek decodes
    // from the key frame: slowed, or held, every tick would ask for the same frame again).
    if (!playable(speedOf(e, whole) * r)) {
      v.pause();
      const from = into(), t0 = performance.now();
      let asked = v.currentTime;
      const tick = () => {
        const due = at !== undefined && Number.isFinite(at) ? at : 0;
        const t = Math.max(from + ((performance.now() - t0) / 1000) * r, due);
        if (t >= total && !loops) return ((v.currentTime = sourceTime(e, whole, total)), onEnded());
        const want = sourceTime(e, whole, looped(e, whole, t));
        if (!v.seeking && Math.abs(want - asked) >= SEEK_STEP) v.currentTime = asked = want;
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      return;
    }
    v.playbackRate = mediaRate(speedOf(e, whole) * r);
    void untrack(() => sense('video: start', () => v.play())).catch(() => {});
    const tick = () => {
      // AS-21: one that repeats goes back to its cut's start (the stage keeps the frame it has while it seeks).
      if (into() >= total - 0.01 && loops && !v.seeking) {
        v.currentTime = sourceTime(e, whole, 0);
        if (v.paused) void v.play().catch(() => {}); // a cut to the file's end has ended the element
      } else if (into() >= total - 0.01 && !loops) return (v.pause(), onEnded());
      catchUp(v, whole, total, e, into());
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }
</script>

{#if kind === 'audio'}
  <audio src={url} {preload} {muted} onplay={claim} onended={onEnded} onerror={onError} {@attach watched}></audio>
{:else if bare}
  <!-- svelte-ignore a11y_media_has_caption -->
  <video src={url} {autoplay} {preload} {muted} playsinline aria-label={label || undefined} onplay={claim} onended={onEnded} onerror={onError} {@attach watched}></video>
{:else}
  <div class="edited" class:natural bind:clientWidth={boxW} bind:clientHeight={boxH} style:height={natural ? `${shown.height}px` : undefined}>
    <!-- PB-4: uncropped and fitted, the frame is the box and the picture fits it by CSS, in the same frame as a resize;
         sized from the box's measured size it trailed the big preview's corner by a frame. -->
    <div class="frame" class:fit={!transform && !natural} style:width={transform || natural ? `${shown.width}px` : undefined} style:height={transform || natural ? `${shown.height}px` : undefined}>
      <!-- svelte-ignore a11y_media_has_caption -->
      <video bind:this={video} src={url} playsinline disablepictureinpicture preload="auto" muted={muted || !!edit?.muted || !!edit?.reversed} aria-label={label}
        class:cropped={!!transform} style:width={transform ? `${size.width}px` : undefined} style:height={transform ? `${size.height}px` : undefined}
        style:transform={transform || undefined} onloadedmetadata={loaded} onplay={claim} onerror={onError} {@attach firstFrame}></video>
      {#if edit?.reversed}
        <canvas bind:this={canvas} class:cropped={!!transform} class:drawn style:width={transform ? `${size.width}px` : undefined} style:height={transform ? `${size.height}px` : undefined}
          style:transform={transform || undefined} aria-hidden="true"></canvas>
      {/if}
      {#if poster && !playing}
        <img src={poster} alt="" class:cropped={!!transform} style:width={transform ? `${size.width}px` : undefined} style:height={transform ? `${size.height}px` : undefined}
          style:transform={transform || undefined} />
      {/if}
    </div>
  </div>
{/if}

<style>
  .edited { position: relative; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; overflow: hidden; }
  .edited.natural { display: block; }
  .frame { position: relative; overflow: hidden; flex: none; }
  .frame video, img, canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: fill; }
  .frame.fit { width: 100%; height: 100%; }
  .frame.fit video, .frame.fit img, .frame.fit canvas { object-fit: contain; }
  canvas:not(.drawn) { visibility: hidden; }
  .cropped { inset: auto; left: 0; top: 0; max-width: none; max-height: none; transform-origin: 0 0; }
</style>
