<script lang="ts">
  // The site's own player bar (Kiva 2026-12-19, mock-up https://claude.ai/artifact/R59gep4XXmDkUHaQ7t4CBC, option D):
  // the take's ▶ pill with where it is, a bar with a round handle to drag (a blue dot in it while paused), the
  // length, and mute. A sound's bar is its waveform (`wave`), drawn by wavesurfer.js, played part in blue; a video's
  // is a plain line. It drives the element the one player (MediaPlayer) hands over; it draws none of its own.
  import { Slider } from 'bits-ui';
  import { untrack } from 'svelte';
  import type WaveSurfer from 'wavesurfer.js';
  import IcVolume2 from '@lucide/svelte/icons/volume-2';
  import IcVolumeX from '@lucide/svelte/icons/volume-x';
  import IcMaximize from '@lucide/svelte/icons/maximize';
  import IcMinimize from '@lucide/svelte/icons/minimize';
  import Icon from './Icon.svelte';
  import PlayIcon from './PlayIcon.svelte';
  import { keys } from '../lib/keys';
  import { clock } from '../lib/time';
  import { waveTurn } from '../lib/waveturn';

  // media: the element to play. label: what is played, for the buttons' names. wave: the file's URL, to draw its
  // waveform as the bar (sounds only). autoplay: start once the element can play. full: the box holding the video and
  // this bar, put in full screen by the bar's last button, F or a double-click on the picture (Kiva 2026-12-19).
  let { media, label, wave = '', autoplay = false, full }: {
    media: HTMLMediaElement | undefined; label: string; wave?: string; autoplay?: boolean; full?: HTMLElement;
  } = $props();

  let time = $state(0);
  let length = $state(NaN);
  let on = $state(false);
  let muted = $state(false);
  let box = $state<HTMLElement>();
  let drawn = $state(false);
  let filling = $state(false); // `full` is in full screen
  let idle = $state(false); // in full screen, the mouse has rested: the bar fades

  // The element's own events keep the bar in step, whoever plays it (this bar, a row's click, another player's turn).
  $effect(() => {
    const m = media;
    if (!m) return;
    const read = () => {
      time = m.currentTime;
      length = m.duration;
      on = !m.paused && !m.ended;
      muted = m.muted;
    };
    read();
    let frame = 0;
    // While it plays, where it is is read every frame (`timeupdate` comes only four times a second).
    const tick = () => {
      time = m.currentTime;
      frame = requestAnimationFrame(tick);
    };
    const play = () => { read(); cancelAnimationFrame(frame); frame = requestAnimationFrame(tick); };
    const stop = () => { read(); cancelAnimationFrame(frame); };
    const events = ['loadedmetadata', 'durationchange', 'timeupdate', 'seeked', 'volumechange', 'emptied'] as const;
    for (const e of events) m.addEventListener(e, read);
    m.addEventListener('play', play);
    m.addEventListener('pause', stop);
    m.addEventListener('ended', stop);
    if (!m.paused && !m.ended) play(); // the element's own state: `on` read here would run this again on every play
    return () => {
      cancelAnimationFrame(frame);
      for (const e of events) m.removeEventListener(e, read);
      m.removeEventListener('play', play);
      m.removeEventListener('pause', stop);
      m.removeEventListener('ended', stop);
    };
  });

  // Started once for each element given (the big view): never again on its pause or end.
  $effect(() => {
    const m = media;
    if (m && autoplay) untrack(() => void m.play().catch(() => {}));
  });

  // A sound's waveform, once its box is seen: wavesurfer.js draws it into the bar from the same element.
  $effect(() => {
    if (!wave || !media || !box) return;
    const into = box, element = media, from = wave;
    let gone = false, made: WaveSurfer | undefined, free = () => {};
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      void waveTurn().then((done) => {
        free = done;
        if (gone) return done();
        return import('wavesurfer.js').then(({ default: WS }) => {
          if (gone) return free();
          const colour = (name: string) => getComputedStyle(into).getPropertyValue(name).trim();
          made = WS.create({
            container: into, media: element, url: from, height: 'auto', interact: false, normalize: true, sampleRate: 3000,
            waveColor: colour('--faint'), progressColor: colour('--accent'), cursorWidth: 0, barWidth: 2, barGap: 1, barRadius: 1,
          });
          made.on('ready', () => { free(); drawn = true; });
          made.on('error', free);
        });
      }).catch(free);
    });
    watch.observe(into);
    return () => {
      gone = true;
      watch.disconnect();
      free();
      made?.destroy();
      drawn = false;
    };
  });

  // The slider counts in thousandths of the length, always whole, so the value handed in is never snapped (a snapped
  // value comes back as a change, and sought the element over and over while it played).
  const STEPS = 1000;
  const NUDGE = 5; // seconds an arrow key moves, as in most players
  const known = $derived(Number.isFinite(length) && length > 0);
  const at = $derived(known ? Math.min(1, Math.max(0, time / length)) : 0);

  function toggle() {
    if (!media) return;
    if (on) media.pause();
    else {
      if (media.ended) media.currentTime = 0;
      void media.play().catch(() => {});
    }
  }
  function seek(seconds: number) {
    if (!media || !known) return;
    media.currentTime = seconds;
    time = seconds;
  }
  // On the handle: ← and → move five seconds (the slider's own step is a thousandth), Space plays and pauses; Home and
  // End stay the slider's. None of them goes on to the page (the big view's ← → flip files, Space plays the script).
  function jump(event: KeyboardEvent) {
    if (event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      return toggle();
    }
    if (event.key === 'Home' || event.key === 'End') event.stopPropagation();
    const by = { ArrowLeft: -NUDGE, ArrowDown: -NUDGE, ArrowRight: NUDGE, ArrowUp: NUDGE }[event.key];
    if (!by) return;
    event.preventDefault();
    event.stopPropagation();
    if (known) seek(Math.min(length, Math.max(0, time + by)));
  }
  function mute() {
    if (media) media.muted = !media.muted;
  }
  // Full screen: the browser's own (Fullscreen API) on the box. While in it, the bar fades after two seconds with the
  // mouse at rest and playing, and comes back when it moves.
  const IDLE_MS = 2000;
  $effect(() => {
    const box = full;
    if (!box) return;
    box.classList.add('player-full');
    let timer = 0;
    const rest = () => {
      idle = false;
      clearTimeout(timer);
      if (filling) timer = window.setTimeout(() => (idle = !!media && !media.paused), IDLE_MS);
    };
    const changed = () => { filling = document.fullscreenElement === box; rest(); };
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    // F, as a layer of lib/keys.ts while the box is shown ("f" alone also hears Ctrl+F: that one stays the browser's).
    const unkey = keys.on({
      f: (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return false;
        e.preventDefault();
        fill();
        return true;
      },
    }, { within: () => box });
    const double = () => fill();
    document.addEventListener('fullscreenchange', changed);
    box.addEventListener('mousemove', rest);
    // Paused or played with a key while the mouse rests: the bar shows again, and fades again only while playing.
    media?.addEventListener('pause', rest);
    media?.addEventListener('play', rest);
    media?.addEventListener('dblclick', double);
    return () => {
      clearTimeout(timer);
      box.classList.remove('player-full');
      document.removeEventListener('fullscreenchange', changed);
      box.removeEventListener('mousemove', rest);
      media?.removeEventListener('pause', rest);
      media?.removeEventListener('play', rest);
      unkey();
      media?.removeEventListener('dblclick', double);
    };
  });
  $effect(() => {
    if (full) full.classList.toggle('idle', idle && filling);
  });
  function fill() {
    if (!full) return;
    if (document.fullscreenElement === full) void document.exitFullscreen().catch(() => {});
    else void full.requestFullscreen().catch(() => {});
  }
</script>

<div class="player">
  <button type="button" class="play" aria-label="{on ? 'Pause' : 'Play'} {label}" onclick={toggle}>
    <PlayIcon pause={on} /> <span class="now">{clock(time)}</span>
  </button>
  <Slider.Root type="single" class="track{wave ? ' waved' : ''}" min={0} max={STEPS} step={1} value={Math.round(at * STEPS)}
    onValueChange={(v) => seek((v / STEPS) * length)} disabled={!known}>
    {#if wave}
      <span class="wave" class:drawn bind:this={box} aria-hidden="true"></span>
      {#if !drawn}<span class="line"><span style:width="{at * 100}%"></span></span>{/if}
    {:else}
      <span class="line"><Slider.Range class="done" /></span>
    {/if}
    <Slider.Thumb index={0} class="handle{on ? '' : ' paused'}" onkeydown={jump} aria-label="Where in {label}" aria-valuetext="{clock(time)} of {known ? clock(length) : '–'}" />
  </Slider.Root>
  <span class="length">{known ? clock(length) : '–'}</span>
  <button type="button" class="mute" aria-pressed={muted} aria-label={muted ? 'Sound on' : 'Mute'} title={muted ? 'Sound on' : 'Mute'} onclick={mute}><Icon of={muted ? IcVolumeX : IcVolume2} size={16} /></button>
  {#if full}
    <button type="button" class="mute" aria-label={filling ? 'Leave full screen' : 'Full screen'} title={filling ? 'Leave full screen (Esc)' : 'Full screen (F)'} onclick={fill}><Icon of={filling ? IcMinimize : IcMaximize} size={16} /></button>
  {/if}
</div>

<style>
  .player { display: flex; align-items: center; gap: 12px; min-width: 0; font-size: var(--text-m); color: var(--muted); }
  .play { flex: none; display: inline-flex; align-items: center; gap: 6px; min-height: 28px; padding: 0 10px; border: 1px solid var(--accent);
    border-radius: var(--pill); background: var(--accent-tint); color: var(--accent); font-size: var(--text-m); font-weight: 500; cursor: pointer; }
  .now, .length { font-variant-numeric: tabular-nums; }
  .length { flex: none; }
  .player :global(.track) { position: relative; flex: 1; min-width: 48px; height: 20px; display: flex; align-items: center; cursor: pointer; touch-action: none; }
  .player :global(.track[data-disabled]) { cursor: default; }
  .line { position: absolute; left: 0; right: 0; height: 4px; border-radius: var(--radius-s); background: var(--line); overflow: hidden; }
  .line > span, .line :global(.done) { display: block; height: 100%; background: var(--accent); }
  .wave { position: absolute; z-index: 0; inset: 3px 0; opacity: 0; transition: opacity 0.15s; }
  .wave.drawn { opacity: 1; }
  .player :global(.handle) { position: absolute; z-index: 1; width: 14px; height: 14px; box-sizing: border-box; border: 1px solid var(--line-strong);
    border-radius: var(--round); background: var(--ground); box-shadow: var(--mark-shadow); display: flex; align-items: center; justify-content: center; }
  .player :global(.handle.paused)::after { content: ''; width: 6px; height: 6px; border-radius: var(--round); background: var(--accent); }
  .player :global(.handle:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .mute { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0;
    border: 0; border-radius: var(--radius-l); background: none; color: var(--muted); cursor: pointer; }
  .mute:hover { background: var(--tray); }
  /* Full screen: the picture fills the screen on black; the bar floats along the bottom on a white strip. */
  :global(.player-full:fullscreen) { background: var(--black); }
  :global(.player-full:fullscreen video) { position: fixed; inset: 0; z-index: 0; width: 100vw; height: 100vh; max-width: none; max-height: none;
    border-radius: 0; object-fit: contain; background: var(--black); }
  :global(.player-full:fullscreen) .player { position: fixed; left: 24px; right: 24px; bottom: 20px; z-index: 2; padding: 10px 16px;
    border-radius: var(--radius-xl); background: var(--ground); transition: opacity 0.3s; }
  :global(.player-full.idle:fullscreen) { cursor: none; }
  :global(.player-full.idle:fullscreen) .player { opacity: 0; }
  @media (prefers-reduced-motion: reduce) { .wave, :global(.player-full:fullscreen) .player { transition: none; } }
</style>
