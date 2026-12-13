<script lang="ts" module>
  // At most two sounds worked out at once: each is read whole and decoded (the fresh-eyes review: a grid of music beds
  // on the network drive all decoding together).
  const AT_ONCE = 2;
  let running = 0;
  const waiting: (() => void)[] = [];
  /** Waits for a free turn to work out a waveform; `done` frees it. */
  function turn(): Promise<() => void> {
    return new Promise((go) => {
      const start = () => {
        running++;
        let freed = false;
        go(() => {
          if (freed) return;
          freed = true;
          running--;
          waiting.shift()?.();
        });
      };
      if (running < AT_ONCE) start();
      else waiting.push(start);
    });
  }
</script>

<script lang="ts">
  // A sound file's tile picture in Reuse a file (AS-16d, Kiva 2026-12-13: "sound waveforms for sure"): its waveform,
  // drawn by wavesurfer.js once the tile comes into view, playing through the one player (MediaPlayer). The pointer
  // resting on it plays from that point, moving it jumps there (the Hover plugin shows the line and the time), and
  // leaving stops it.
  import MediaPlayer from './MediaPlayer.svelte';
  import type WaveSurfer from 'wavesurfer.js';

  let { read, onLength }: { read: () => Promise<File | null>; onLength: (seconds: number) => void } = $props();

  const REST = 250; // ms the pointer rests before it plays, so sweeping across the tiles stays quiet
  let url = $state('');
  let media = $state<HTMLMediaElement>();
  let box = $state<HTMLElement>();
  let wave = $state<WaveSurfer>();
  let drawn = $state(false);

  // Read only once the tile is seen.
  const seen = (node: HTMLElement) => {
    let gone = false;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      void read().then((file) => { if (file && !gone) url = URL.createObjectURL(file); }, () => {});
    });
    watch.observe(node);
    return () => {
      gone = true;
      watch.disconnect();
      if (url) URL.revokeObjectURL(url);
    };
  };

  $effect(() => {
    if (!url || !media || !box) return;
    const into = box, element = media, from = url;
    let gone = false, made: WaveSurfer | undefined, free = () => {};
    void turn().then((done) => {
      free = done;
      if (gone) return done();
      return Promise.all([import('wavesurfer.js'), import('wavesurfer.js/plugins/hover')]).then(([{ default: WS }, { default: Hover }]) => {
      if (gone) return;
      const colour = (name: string) => getComputedStyle(into).getPropertyValue(name).trim();
      made = WS.create({
        container: into, media: element, url: from, height: 'auto', interact: false, normalize: true, sampleRate: 3000,
        waveColor: colour('--ink-2'), progressColor: colour('--accent'), cursorWidth: 0, barWidth: 2, barGap: 1, barRadius: 1,
        plugins: [Hover.create({ lineColor: colour('--accent'), labelBackground: colour('--badge'), labelColor: colour('--ground'), labelSize: 10 })],
      });
      made.on('ready', (seconds) => {
        free();
        drawn = true;
        if (Number.isFinite(seconds)) onLength(seconds);
        if (pending) play(); // the pointer came to rest before it was ready
      });
      made.on('error', free);
      wave = made;
    }); }).catch(free);
    return () => {
      gone = true;
      free();
      clearTimeout(resting);
      made?.destroy();
      wave = undefined;
      drawn = false;
    };
  });

  let resting: ReturnType<typeof setTimeout> | undefined;
  let at = 0; // where the pointer is, 0 to 1
  let pending = false; // resting on it, waiting for the waveform
  function play() {
    pending = false;
    if (!wave) return;
    wave.seekTo(at);
    void wave.play().catch(() => {});
  }
  const where = (e: PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  };
  function enter(e: PointerEvent) {
    at = where(e);
    clearTimeout(resting);
    resting = setTimeout(() => (wave && drawn ? play() : (pending = true)), REST);
  }
  function move(e: PointerEvent) {
    const now = where(e);
    if (wave?.isPlaying() && Math.abs(now - at) > 0.02) wave.seekTo(now);
    at = now;
  }
  function leave() {
    clearTimeout(resting);
    pending = false;
    wave?.pause();
    wave?.seekTo(0);
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions (hearing is a look; the tile itself is the button) -->
<span class="sound" {@attach seen} onpointerenter={enter} onpointermove={move} onpointerleave={leave}>
  <span class="wave" class:drawn bind:this={box} aria-hidden="true"></span>
  {#if url}<MediaPlayer {url} kind="audio" preload="metadata" onMedia={(m) => (media = m)} />{/if}
</span>

<style>
  .sound { position: absolute; inset: 0; z-index: 0; display: flex; align-items: center; padding: 8px 6px; box-sizing: border-box; }
  .sound :global(audio) { display: none; }
  .wave { flex: 1; height: 100%; opacity: 0; transition: opacity 0.15s; }
  .wave.drawn { opacity: 1; }
</style>
