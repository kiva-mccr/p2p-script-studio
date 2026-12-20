<script lang="ts">
  // The video export's preview (SB-3, board 70): one moment of the video, drawn by the same code that makes the file
  // (lib/video.ts `frame`), with the picture track's clips underneath to pick the moment. Once a video is made, it
  // plays here; a click on a clip goes back to the stills. While making: the progress and Cancel (AU-13: Stop is only for playing).
  import { untrack } from 'svelte';
  import type { Plan } from '../lib/editxml';
  import { isSplat } from '../lib/filekinds';
  import { assetFile } from '../lib/folder';
  import { makePreview, revokePreview } from '../lib/preview';
  import { clock } from '../lib/time';
  import type { Shape } from '../lib/timeline';
  import { frame, itemAt, liveSound, megabytes, playLive, videoBits, videoFps, videoFrame, type Live, type VideoHow } from '../lib/video';
  import type { VideoText } from '../lib/videotext';
  import MediaPlayer from './MediaPlayer.svelte';
  import PlayerBar from './PlayerBar.svelte';
  let film = $state<HTMLMediaElement>(); // the saved video, played by the bar under it
  let watch = $state<HTMLElement>(); // the picture and its bar: what goes full screen
  import PlayIcon from './PlayIcon.svelte';

  let { plan, dir, shape, how, text, name, made, progress, onStop }: {
    plan: Plan; text: VideoText | null; dir: FileSystemDirectoryHandle; shape: Shape; how: VideoHow; name: string;
    made: { url: string; mp4: boolean } | null; progress: number | null; onStop: () => void;
  } = $props();

  // The frame as chosen (the last good one while a Custom box, #217, holds something that isn't a size or rate).
  let size = $state({ width: 1920, height: 1080 });
  let fps = $state(30);
  $effect.pre(() => {
    const s = videoFrame(how, shape);
    if (s) size = s;
    const f = videoFps(how);
    if (f) fps = f;
  });
  const fpsName = $derived(String(Math.round(fps * 1000) / 1000));
  const items = $derived(plan.video[0] ?? []);
  let at = $state(0); // the clip shown
  let watching = $state(true); // the made video, rather than the stills
  $effect(() => {
    if (made) watching = true;
  });
  const shown = $derived(Math.min(at, Math.max(0, items.length - 1)));
  const pct = (s: number) => (plan.total ? (s / plan.total) * 100 : 0);
  const label = (n: string) => {
    const source = plan.media.get(n);
    if (source?.kind === 'card') return source.text;
    if (source?.kind === 'collage') return 'Collage';
    if (source?.kind === 'png' && isSplat(source.path)) return source.path.split('/').at(-1) ?? n; // not its "-edited.png"
    return n;
  };

  // A tiny picture on each clip (#220, board 82), so a click reads as "see this one bigger": a picture's small copy,
  // a video's first frame (also for a hold after it), a collage's first picture. Made once per file, as Assets'
  // thumbnails are (two at a time), and freed when the preview goes or the files change.
  const thumbOf = (n: string): string | undefined => {
    const source = plan.media.get(n);
    if (source?.kind === 'copy' || source?.kind === 'png' || source?.kind === 'last') return source.path;
    if (source?.kind === 'collage') return source.paths[0];
  };
  const thumbPaths = $derived([...new Set(items.map((i) => thumbOf(i.name)).filter((p) => p !== undefined))].join('\n'));
  let thumbs = $state<Record<string, string>>({});
  $effect(() => {
    const list = thumbPaths ? thumbPaths.split('\n') : [];
    let gone = false;
    const stop = new AbortController(); // a splat's picture not begun is never drawn once the files change or it goes
    const made: string[] = [];
    (async () => {
      for (const path of list) {
        const file = await assetFile(dir, path);
        if (gone) return;
        const preview = file && (await makePreview(file, path));
        if (gone) return revokePreview(preview);
        if (preview?.kind === 'splat') {
          // A splat (GS-1): its view on the first clip that shows it, drawn small; the file's own URL is let go.
          const url = await splatThumb(preview.url, path, stop.signal);
          revokePreview(preview);
          if (gone) return void (url && URL.revokeObjectURL(url));
          if (!url) continue;
          made.push(url);
          thumbs = { ...thumbs, [path]: url };
          continue;
        }
        const url = preview?.kind === 'video' ? preview.still : preview?.kind === 'image' || preview?.kind === 'tif' ? preview.url : undefined;
        if (preview?.kind === 'video') URL.revokeObjectURL(preview.url); // only the still is used
        else if (preview && !url) revokePreview(preview);
        if (!url) continue;
        made.push(url);
        thumbs = { ...thumbs, [path]: url };
      }
    })();
    return () => {
      gone = true;
      stop.abort();
      made.forEach((u) => URL.revokeObjectURL(u));
      thumbs = {};
    };
  });

  async function splatThumb(url: string, path: string, stop: AbortSignal): Promise<string | undefined> {
    const source = [...plan.media.values()].find((m) => m.kind === 'png' && m.path === path);
    const view = source?.kind === 'png' ? source.edit?.view ?? null : null;
    const { splatStill } = await import('../lib/splat');
    return splatStill(url, path, view, 80, 45, stop).then((blob) => URL.createObjectURL(blob), () => undefined);
  }

  // Drawn small (a third of the frame) so it's quick; cards and text scale with it.
  let canvas = $state<HTMLCanvasElement>();
  $effect(() => {
    const item = items[shown];
    if (!canvas || !item || (made && watching) || playing) return; // after Play, the still comes back
    canvas.width = Math.round(size.width / 3);
    canvas.height = Math.round(size.height / 3);
    // A moment just inside the clip, so a subtitle that starts with it shows (with its first word lit, if heard).
    const t = item.start + Math.min(0.5, item.seconds / 2);
    void frame(dir, plan, t, canvas, text).catch(() => {});
  });

  function pick(i: number) {
    stop();
    at = i;
    watching = false;
  }

  // Play (EX-36, Kiva's pick 2026-12-19): the video drawn live on the canvas as it plays (lib/video.ts `playLive`),
  // following its sound (`liveSound`) in the one player, from the block picked. It stops at the end, on Stop, on a
  // click on a block, when another sound starts (the player is paused) and when anything it draws changes.
  let live = $state.raw<Live | null>(null); // raw: a proxy of it would never be the one ending
  let sound = $state<string | null>(null); // the sound's object URL while playing
  // The sound made once for this plan and choice of videos' sound, kept for the next Play (a long script's mix is big
  // and slow to make), freed when either changes or the preview goes.
  let mixed: { plan: Plan; with: boolean; url: string } | null = null;
  $effect(() => () => {
    if (mixed) URL.revokeObjectURL(mixed.url);
    mixed = null;
  });
  let starting = $state(false); // the sound being mixed
  let now = $state(0); // the moment drawn while playing
  let run = 0;
  const playing = $derived(starting || !!sound);
  async function play() {
    const item = items[shown];
    if (!canvas || !item) return;
    stop();
    const me = ++run;
    now = item.start;
    starting = true;
    if (mixed?.plan !== plan || mixed.with !== how.sound) {
      const p = plan, w = how.sound;
      const blob = await liveSound(dir, p, how).catch(() => null);
      if (!blob) return me === run && stop();
      if (mixed) URL.revokeObjectURL(mixed.url);
      mixed = { plan: p, with: w, url: URL.createObjectURL(blob) };
    }
    if (me !== run) return;
    starting = false;
    sound = mixed.url;
  }
  function heard(el: HTMLMediaElement) {
    const from = now, c = canvas;
    if (!c) return stop();
    el.currentTime = from;
    el.onplaying = () => {
      if (live || !sound) return;
      c.width = Math.round(size.width / 3);
      c.height = Math.round(size.height / 3);
      live = playLive(dir, plan, how, text, c, from, () => el.currentTime, (t) => {
        now = t;
        const i = itemAt(items, t);
        if (i >= 0) at = i;
      });
    };
    el.onpause = stop; // Stop, the end, or another sound starting
    el.play().catch(stop);
  }
  function stop() {
    run++;
    starting = false;
    live?.stop();
    live = null;
    sound = null;
  }
  $effect(() => {
    void [plan, how, text, size, made];
    return () => untrack(stop);
  });
</script>

<p class="caption"><span data-hide>{name}</span>.{made && !made.mp4 ? 'webm' : 'mp4'} · {size.width} × {size.height} · {fpsName} fps · {clock(plan.total)} · about {megabytes(plan.total, videoBits(how, size))} MB</p>
<div class="box">
  <div class="watch" bind:this={watch}>
  <div class="screen" style:aspect-ratio="{size.width} / {size.height}" style:width="min(100%, 720px, {Math.round((427 * size.width) / size.height)}px)">
    {#if made && watching}
      <MediaPlayer url={made.url} bare onMedia={(m) => (film = m)} />
    {:else}
      <canvas bind:this={canvas} aria-label="Preview of the video at {clock(playing ? now : items[shown]?.start ?? 0)}"></canvas>
      {#if items.length && !playing}<button class="play" aria-label="Play from {clock(items[shown]?.start ?? 0)}" title="Play from here, drawn as the video will be" onclick={play}><PlayIcon size={22} /></button>{/if}
    {/if}
  </div>
  {#if made && watching}<div class="bar"><PlayerBar media={film} label="the video" full={watch} /></div>{/if}
  </div>
  {#if playing}
    <div class="playing" role="status"><span>{starting ? 'Getting the sound ready…' : `Playing · ${clock(now)} / ${clock(plan.total)}`}</span><button class="outline" onclick={stop}><PlayIcon pause /> Stop</button></div>
    {#if sound}<MediaPlayer kind="audio" url={sound} onMedia={heard} onEnded={stop} />{/if}
  {/if}
  <div class="clips">
    {#each items as item, i (item.start + item.name)}
      {@const source = plan.media.get(item.name)}
      <button class="clip" class:card={source?.kind === 'card'} aria-pressed={!watching && i === shown} style:left="{pct(item.start)}%" style:width="{pct(item.seconds)}%"
        title="{clock(item.start)} to {clock(item.start + item.seconds)} · {label(item.name)}" onclick={() => pick(i)}>
        <span class="in">
          {#if source?.kind === 'card'}<span class="thumb grey"></span>{:else if thumbs[thumbOf(item.name) ?? '']}<img class="thumb" src={thumbs[thumbOf(item.name) ?? '']} alt="" />{/if}
          <span class="name">{#if source?.kind === 'collage'}{label(item.name)}{:else}<span data-hide>{label(item.name)}</span>{/if}</span>
        </span>
      </button>
    {/each}
  </div>
  <p class="help">The same pictures and timings as the storyboard timeline at the bottom of Write. Click a block to see that moment{made ? '; the video you made plays above until you do' : ''}.</p>
</div>
{#if progress !== null}
  <div class="making" role="status">
    <div class="line"><b>Making the video… {Math.round(progress * 100)}%</b><button class="outline" onclick={onStop}>Cancel</button></div>
    <div class="bar"><span style:width="{progress * 100}%"></span></div>
    <p class="help">Faster than playing it. You can keep working in another tab.</p>
  </div>
{/if}

<style>
  .box { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 16px; border: 1px solid var(--line); border-radius: var(--radius-xl); }
  .screen { position: relative; background: var(--black); border-radius: var(--radius-m); overflow: hidden; } /* sized by the frame's shape: at most 720 wide, 427 high */
  .watch { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 100%; }
  .bar { width: min(100%, 720px); }
  canvas, .screen :global(video) { display: block; width: 100%; height: 100%; }
  /* Many clips (#220): each is a size container, so a narrow one shows its picture alone, a sliver drops it, then its padding; a clip too narrow
     for its own border can't push past the row's ends (overflow-x: clip, which keeps focus rings above and below). */
  .clips { position: relative; width: 100%; height: 40px; overflow-x: clip; overflow-clip-margin: 3px; }
  .clip { position: absolute; top: 2px; bottom: 2px; box-sizing: border-box; padding: 0; min-width: 0; border: 1px solid var(--accent-line); border-radius: var(--radius-s); background: var(--accent-tint);
    font-size: var(--text-xs); color: var(--accent-dark); text-align: left; white-space: nowrap; overflow: hidden; container-type: inline-size; }
  .in { display: flex; align-items: center; gap: 5px; height: 100%; padding: 3px; box-sizing: border-box; }
  .thumb { flex: 0 0 auto; width: 40px; max-width: 100%; height: 100%; border-radius: var(--radius-s); object-fit: cover; background: var(--accent-tint-strong); }
  .thumb.grey { background: var(--faint); }
  .name { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  @container (max-width: 64px) { .thumb + .name { display: none; } } /* narrow: the picture alone (its name is in the hover text) */
  @container (max-width: 20px) { .thumb { display: none; } .thumb + .name { display: inline; } }
  @container (max-width: 12px) { .in { padding: 0; } }
  .clip.card { border: 1px dashed var(--faint); background: var(--line); color: var(--ink-2); }
  .clip[aria-pressed='true'] { border: 2px solid var(--accent); background: var(--accent-tint-strong); }
  /* Play (drawn live): a round white ▶ in the middle of the still; while playing, the time and Stop under it. */
  .play { position: absolute; inset: 0; margin: auto; width: 56px; height: 56px; padding: 0 0 0 4px; border: 0; border-radius: var(--round); background: var(--white); box-shadow: var(--shadow-1); color: var(--ink); display: grid; place-items: center; }
  .play:hover { background: var(--white); }
  .playing { display: flex; align-items: center; justify-content: center; gap: 12px; width: 100%; font-size: var(--text-s); color: var(--muted); }
  .playing button { min-height: 32px; padding: 0 12px; display: inline-flex; align-items: center; gap: 6px; }
  .help { margin: 0; width: 100%; font-size: var(--text-s); color: var(--muted); }
  .making { display: flex; flex-direction: column; gap: 8px; margin-top: 16px; padding: 14px 16px; border: 1px solid var(--line); border-radius: var(--radius-xl); font-size: var(--text-m); }
  .line { display: flex; align-items: center; gap: 12px; }
  .line b { flex: 1; font-weight: 600; }
  .line button { min-height: 36px; padding: 0 12px; }
  .bar { height: 8px; border-radius: var(--pill); background: var(--tray); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--accent); }
</style>
