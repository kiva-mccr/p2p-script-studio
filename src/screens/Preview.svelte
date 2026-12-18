<script lang="ts">
  import Icon from './Icon.svelte';
  import IcPause from '@lucide/svelte/icons/pause';
  import IcPlay from '@lucide/svelte/icons/play';
  import { type Preview } from '../lib/preview';
  import { clock } from '../lib/time';
  import { badges, croppedSize, cropTransform, editedLength, sourceCrop, type ClipEdit } from '../lib/clipedit';
  import MediaPlayer from './MediaPlayer.svelte';
  import SplatStill from './SplatStill.svelte';

  // One file's preview (AP-19, mock-up 41): a picture (also a TIFF, or a PDF's page 1 with its page count), a small
  // video that plays in place, a slim sound player, or the first lines of a text or Word file. onOpen opens the file;
  // onFail is called when the browser can't play a video or sound after all; a picture
  // that won't draw just hides.
  // edit: a video's edit (AS-5), played as it says, with its badges and its edited length; or a picture's turn and
  // crop (AS-6), its small copy drawn through them.
  // A splat (GS-1) is drawn from `edit.view`.
  // onWidth: a picture's width as shown, once drawn (FilesCell leaves ✎ Edit off a small one).
  let { preview, name, onOpen, onFail, edit = null, onWidth }: {
    preview: Preview; name: string; onOpen: () => void; onFail: () => void; edit?: ClipEdit | null; onWidth?: (px: number) => void;
  } = $props();
  const TALL = 120, WIDE = 213; // as wide as an edited video's tile // the most a picture's tile is shown at, px
  let natural = $state({ width: 0, height: 0 });
  const part = $derived(preview.kind === 'image' || preview.kind === 'tif' ? sourceCrop(edit) : undefined);
  const framed = $derived.by(() => {
    if (!part || !natural.width) return null;
    const cut = croppedSize(part, natural.width, natural.height);
    const k = Math.min(TALL / cut.height, WIDE / cut.width);
    const width = Math.round(cut.width * k), height = Math.round(cut.height * k);
    return { width, height, transform: cropTransform(part, natural.width, natural.height, width, height) };
  });
  let paused = $state(false);

  let media = $state<HTMLMediaElement>();
  let started = $state(false);
  let playing = $state(false);
  let duration = $state(NaN);
  let time = $state(0);

  function play() {
    started = true;
    void media?.play().catch(() => {});
  }

  function seek(event: MouseEvent) {
    if (!media || !Number.isFinite(duration)) return;
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    media.currentTime = ((event.clientX - box.left) / box.width) * duration;
  }
</script>

{#if part && (preview.kind === 'image' || preview.kind === 'tif')}
  <button type="button" class="picture edited" aria-label="Open {name}" onclick={onOpen}
    style:width={framed ? `${framed.width}px` : undefined} style:height={framed ? `${framed.height}px` : undefined}>
    <img src={preview.url} alt="" style:width={framed ? `${natural.width}px` : undefined} style:height={framed ? `${natural.height}px` : undefined}
      style:transform={framed?.transform} style:visibility={framed ? undefined : 'hidden'}
      onload={(e) => { const i = e.currentTarget as HTMLImageElement; natural = { width: i.naturalWidth, height: i.naturalHeight }; requestAnimationFrame(() => onWidth?.(framed?.width ?? 0)); }}
      onerror={(e) => ((e.currentTarget as HTMLElement).parentElement!.hidden = true)} />
    <span class="badges">{#each badges(edit) as b (b)}<span>{b}</span>{/each}</span>
  </button>
{:else if preview.kind === 'image' || preview.kind === 'tif'}
  <button type="button" class="picture" aria-label="Open {name}" onclick={onOpen}>
    <img src={preview.url} alt="" onload={(e) => onWidth?.(e.currentTarget.clientWidth)} onerror={(e) => ((e.currentTarget as HTMLElement).parentElement!.hidden = true)} />
  </button>
{:else if preview.kind === 'splat'}
  <!-- GS-1: a Gaussian splat shows its kept view (or its first), with a 3D tag. -->
  <button type="button" class="picture" aria-label="Open {name}" onclick={onOpen}>
    <SplatStill url={preview.url} {name} view={edit?.view ?? null} width={213} height={120} tag={edit?.end ? '3D · moves' : '3D'} {onFail} />
  </button>
{:else if preview.kind === 'pdf' || preview.kind === 'docx'}
  <button type="button" class="pdf" aria-label="Open {name}" onclick={onOpen}>
    <img src={preview.url} alt="" />
    <span>Page 1 of {preview.pages}</span>
  </button>
{:else if preview.kind === 'video' && edit}
  <div class="video edited">
    <MediaPlayer url={preview.url} {edit} poster={preview.still} playing={started && !paused} label={name} onEnded={() => (started = false)} />
    {#if started && !paused}
      <button type="button" class="play-over" aria-label="Pause {name}" onclick={() => (paused = true)}></button>
    {:else}
      <button type="button" class="play-over" aria-label="Play {name} here, as edited" onclick={() => ((started = true), (paused = false))}>
        <span class="disc"><Icon of={IcPlay} size={16} on class="on-dark" /></span>
      </button>
    {/if}
    <span class="badges">{#each badges(edit) as b (b)}<span>{b}</span>{/each}</span>
    {#if Number.isFinite(preview.duration)}<span class="length">{clock(editedLength(edit, preview.duration))}</span>{/if}
  </div>
{:else if preview.kind === 'video'}
  <div class="video">
    {#if started}
      <MediaPlayer url={preview.url} controls autoplay label={name} onError={onFail} />
    {:else}
      <!-- The still from the start (AP-39): the player is only made when ▶ is pressed. -->
      <img src={preview.still} alt="" />
      <button type="button" class="play-over" aria-label="Play {name} here" onclick={() => (started = true)}>
        <span class="disc"><Icon of={IcPlay} size={16} on class="on-dark" /></span>
      </button>
      {#if Number.isFinite(preview.duration)}<span class="length">{clock(preview.duration)}</span>{/if}
    {/if}
  </div>
{:else if preview.kind === 'audio'}
  <div class="sound">
    <MediaPlayer kind="audio" url={preview.url} preload="metadata" bind:time bind:on={playing} bind:length={duration} onMedia={(m) => (media = m)} onError={onFail} />
    <button type="button" class="round" aria-label="{playing ? 'Pause' : 'Play'} {name}"
      onclick={() => (playing ? media?.pause() : play())}>
      {#if playing}
        <Icon of={IcPause} size={12} on class="on-dark" />
      {:else}
        <Icon of={IcPlay} size={12} on class="on-dark" />
      {/if}
    </button>
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <span class="bar" onclick={seek}><span style:width="{Number.isFinite(duration) && duration ? (time / duration) * 100 : 0}%"></span></span>
    <span class="time">{started ? `${clock(time)} / ${clock(duration)}` : clock(duration)}</span>
  </div>
{:else if preview.kind === 'text' || preview.kind === 'word'}
  <button type="button" class="lines" class:mono={preview.kind === 'text'} aria-label="Open {name}" onclick={onOpen}>
    <span class="label">{preview.label}</span>
    {#each preview.lines as line, i (i)}<span class="line" data-hide>{line}</span>{/each}
    {#if preview.more}<span class="line more">…</span>{/if}
  </button>
{/if}

<style>
  button { font: inherit; cursor: pointer; }
  .picture { display: block; max-width: 100%; padding: 0; border: 1px solid var(--line); border-radius: var(--radius-m); background: var(--surface); overflow: hidden; }
  .picture:hover, .lines:hover, .pdf:hover img { border-color: var(--accent); }
  .picture img { display: block; max-width: 100%; max-height: 120px; object-fit: contain; }
  .picture.edited { position: relative; min-width: 60px; min-height: 60px; max-width: none; }
  .picture.edited img { position: absolute; left: 0; top: 0; max-width: none; max-height: none; transform-origin: 0 0; }
  .pdf { display: flex; align-items: flex-end; gap: 8px; padding: 0; border: 0; background: none; color: var(--muted); font-size: var(--text-s); text-align: left; }
  .pdf img { display: block; height: 112px; border: 1px solid var(--line-strong); border-radius: var(--radius-s); background: var(--white); box-shadow: var(--shadow-1); }
  .video { position: relative; max-width: 100%; border: 1px solid var(--line); border-radius: var(--radius-m); overflow: hidden; background: var(--black); line-height: 0; }
  .video :global(video), .video img { display: block; max-width: 100%; width: 213px; max-height: 120px; object-fit: contain; }
  .video.edited { width: 213px; height: 120px; }
  .badges { position: absolute; left: 5px; bottom: 5px; right: 52px; display: flex; flex-wrap: wrap-reverse; gap: 3px; pointer-events: none; }
  .badges span { padding: 1px 5px; border-radius: var(--radius-s); background: var(--ink-a72); color: var(--white); font-size: var(--text-xs); line-height: 1.4; white-space: nowrap; }
  .play-over { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; border: 0; background: none; }
  .disc, .length { background: var(--badge); color: var(--ground); }
  .disc { display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: var(--round); }
  .play-over:hover .disc { background: var(--ink-a90); }
  .length { position: absolute; right: 6px; bottom: 6px; padding: 2px 6px; border-radius: var(--radius-s); font-size: var(--text-s); line-height: 1.4; }
  .sound { display: flex; align-items: center; gap: 8px; width: 220px; max-width: 100%; box-sizing: border-box; padding: 4px 10px 4px 4px;
    border: 1px solid var(--line); border-radius: var(--radius-2xl); background: var(--surface); font-size: var(--text-s); color: var(--ink-2); }
  .round { flex: none; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border: 0; border-radius: var(--round); background: var(--accent); }
  .bar { flex: 1; height: 4px; border-radius: var(--radius-s); background: var(--line-strong); cursor: pointer; }
  .bar span { display: block; height: 4px; border-radius: var(--radius-s); background: var(--accent); }
  .time { flex: none; font-variant-numeric: tabular-nums; }
  .lines { display: flex; flex-direction: column; width: 100%; max-width: 260px; box-sizing: border-box; padding: 8px 10px; border: 1px solid var(--line);
    border-radius: var(--radius-m); background: var(--white); text-align: left; font-size: var(--text-s); line-height: 1.5; color: var(--ink-2); }
  .lines.mono .line { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
  .label { margin-bottom: 2px; font-size: var(--text-xs); font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  .line { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .more { color: var(--muted); }
</style>
