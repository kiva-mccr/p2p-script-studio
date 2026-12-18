<script lang="ts" module>
  // The details ticked under each frame.
  export type Show = { time: boolean; names: boolean; length: boolean; words: boolean; screen: boolean };
</script>
<script lang="ts">
  import IcCornerDownRight from '@lucide/svelte/icons/corner-down-right';
  import IcPlay from '@lucide/svelte/icons/play';
  import Icon from './Icon.svelte';
  import { opens } from '../lib/opening.svelte';
  import { onMount, untrack } from 'svelte';
  import { frameLength, frameNames, frameTime, frameWhere, frameWord, type Pic, type StoryFrame } from '../lib/storyboard';
  import { storyStill } from '../lib/storystills';
  import { pageSheet } from '../lib/pagesheet';

  // The storyboard (BD-1, Kiva's picks 2026-12-16): one frame per cut, in reading order (left to right, then the next
  // line; a line that carries on starts with the one picture line's wrap mark, no arrows between frames). Under each
  // frame the details ticked (`show`). `per`: frames to a line (S/M/L = 5/4/3). Printed like Print (EX-1): only while
  // printing, a direct child of #app; `onScreen` is the export screen's preview, never printed.
  // BD-2 (the timeline's Storyboard layout): `now` is the frame under the playhead, outlined; with `onPick` each frame
  // is a button: a click picks it (the playhead goes there), a double click or Enter goes to it (`onGo`).
  let { frames, dir, title, version, show, per, onScreen = false, onReady = () => {}, now = 0, onPick, onGo }: {
    frames: StoryFrame[]; dir: FileSystemDirectoryHandle; title: string; version: string; show: Show; per: number;
    onScreen?: boolean; onReady?: () => void; now?: number; onPick?: (f: StoryFrame) => void; onGo?: (f: StoryFrame) => void;
  } = $props();
  let drawn = $state(false);
  opens(untrack(() => onScreen) ? 'export: Storyboard preview' : 'window: Storyboard', () => drawn);

  const lines = $derived(Array.from({ length: Math.ceil(frames.length / per) }, (_, k) => frames.slice(k * per, k * per + per)));
  const key = (p: Pic) => `${p.path}@${p.at}@${JSON.stringify(p.edit)}`;
  let stills = $state<Record<string, string | null>>({});

  // Each picture once, one after another (a long script's frames would otherwise decode dozens of videos at once).
  onMount(() => {
    let gone = false;
    const made: string[] = [];
    (async () => {
      const pics = untrack(() => frames).flatMap((f) => [...f.pics, ...f.onTop.map((o) => o.pic)]);
      for (const pic of pics) {
        const k = key(pic);
        if (gone) return;
        if (k in stills) continue;
        const url = await storyStill(dir, pic).catch(() => null);
        // Closed while it was being made: freed, never kept (KP-65, as Print's KP-69).
        if (gone) return void (url && URL.revokeObjectURL(url));
        if (url) made.push(url);
        stills[k] = url;
      }
      drawn = true;
      onReady();
    })();
    return () => {
      gone = true;
      made.forEach((url) => URL.revokeObjectURL(url));
    };
  });

  // Landscape, with a footer, as Print's (lib/pagesheet.ts).
  $effect(() => (onScreen ? undefined : pageSheet('landscape', '10mm 10mm 14mm', `${title} · ${version || 'Draft'} · Storyboard`)));
  const pct = (n: number) => `${n * 100}%`;
</script>

{#snippet picture(pic: Pic, alt: string)}
  {@const url = stills[key(pic)]}
  <!-- A file's name (the picture's alt, or the name in its place) is the script's: Cover hides it. -->
  {#if url}<img src={url} {alt} data-hide />{:else}<span class="none" data-hide>{alt}</span>{/if}
{/snippet}

<div class="board" class:print-view={!onScreen} style:--per={per} data-testid="storyboard">
  <header>
    <h1 data-hide>{title}</h1>
    <p>Storyboard · {frames.length} {frames.length === 1 ? 'frame' : 'frames'} · {version || 'Draft'}</p>
  </header>
  {#each lines as line, k (k)}
    <div class="line">
      {#if k}
        <span class="wrap" role="img" aria-label="Continued from the line above" title="Continued from the line above">
          <Icon of={IcCornerDownRight} size={16} />
        </span>
      {:else}<span class="wrap" aria-hidden="true"></span>{/if}
      {#each line as f (f.n)}
        <figure class="frame" class:now={f.n === now} aria-label="Frame {f.n}">
          {#if onPick}
            <!-- Over the whole frame, so a click anywhere on it picks it; from the keyboard (no click count) it goes there. -->
            <button class="pick" aria-label="Frame {f.n} at {frameTime(f.start)}: double-click to go there" aria-current={f.n === now ? 'true' : undefined}
              onclick={(e) => (e.detail === 0 ? onGo?.(f) : onPick(f))} ondblclick={() => onGo?.(f)}></button>
          {/if}
          {#if f.n === now}<span class="here">Playhead</span>{/if}
          {#if show.time}
            <div class="when"><span class="n">{f.n}</span> <b>{frameTime(f.start)}</b> <span class="where">{#if frameWord(f)}Row {f.row} · on “<span data-hide>{frameWord(f)}</span>”{:else}{frameWhere(f)}{/if}</span></div>
          {/if}
          <div class="shot">
            {#if f.card}
              <div class="card">
                <span class="kind">{f.where === 'placeholder' ? 'Placeholder' : f.find.length ? 'Still to find' : 'No picture'}</span>
                <span data-hide>{f.card}</span>
                {#if f.find.length}<span class="find" data-hide>To find: {f.find.join(', ')}</span>{/if}
              </div>
            {:else if f.pics.length > 1}
              {#each f.pics as pic, i (i)}
                {@const b = f.boxes[i]}
                <div class="place" class:still={f.changed.length && !f.changed.includes(i)} class:new={f.changed.includes(i)}
                  style:left={pct(b.x)} style:top={pct(b.y)} style:width={pct(b.w)} style:height={pct(b.h)}>
                  {@render picture(pic, pic.path.split('/').at(-1) ?? '')}
                  <span class="num">{i + 1}</span>
                  {#if pic.video}<span class="play" role="img" aria-label="Video"><Icon of={IcPlay} size={10} /></span>{/if}
                  {#if f.changed.includes(i)}<span class="tag">New</span>{/if}
                </div>
              {/each}
            {:else if f.pics.length}
              {@render picture(f.pics[0], f.pics[0].path.split('/').at(-1) ?? '')}
              {#if f.pics[0].video}<span class="play" role="img" aria-label="Video, {frameLength(f)}"><Icon of={IcPlay} size={10} /> {frameLength(f)}</span>{/if}
            {/if}
            {#each f.onTop as top, i (i)}
              <div class="top" style:left={pct(top.box.x)} style:top={pct(top.box.y)} style:width={pct(top.box.w)} style:height={pct(top.box.h)}>
                {@render picture(top.pic, top.pic.path.split('/').at(-1) ?? '')}
              </div>
            {/each}
            {#if f.section}<span class="section" data-hide>{f.section}</span>{/if}
            {#if f.runsOn}<span class="badge">runs on</span>{:else if f.where === 'hold'}<span class="badge">Hold</span>{/if}
          </div>
          {#if f.change}<p class="change" data-hide>{f.change}</p>{/if}
          <!-- A card's line names no file: the app's own words, shown in a feedback picture. File names are off at first
               (Kiva 2026-12-17): the picture, with a video's play mark, says what the frame is. -->
          {#if show.names || show.length}
            <p class="file" data-hide={f.card || !show.names ? null : ''}>{show.names && show.length ? f.file : show.names ? frameNames(f) : frameLength(f)}</p>
          {/if}
          {#if show.words && f.words}<p class="words" data-hide>{f.words}</p>{/if}
          {#if show.screen && f.screen}<p class="screen" data-hide>{f.screen}</p>{/if}
        </figure>
      {/each}
    </div>
  {/each}
</div>

<style>
  @media screen { .print-view { display: none; } }
  .board { font: 10pt/1.45 var(--font); color: var(--ink); background: var(--white); }
  header { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; padding-bottom: 6px; margin-bottom: 12px; border-bottom: 1.5px solid var(--ink); }
  h1 { margin: 0; font-size: 1.4em; font-weight: 600; }
  header p { margin: 0; color: var(--muted); white-space: nowrap; }
  .line { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 12px; break-inside: avoid; }
  /* The one picture line's wrap mark (one-line), at the start of a line that carries on; the first gets an equal blank. */
  .wrap { flex: 0 0 16px; display: flex; align-items: center; justify-content: center; align-self: center; color: var(--faint); }
  .frame { flex: 0 0 calc((100% - 26px - (var(--per) - 1) * 10px) / var(--per)); box-sizing: border-box; min-width: 0; margin: 0;
    display: flex; flex-direction: column; gap: 4px; padding: 6px; border: 1px solid var(--line); border-radius: var(--radius-l); break-inside: avoid; }
  /* BD-2: the frame under the playhead (the playhead's own colour) and the button over each frame. */
  .frame { position: relative; }
  .frame.now { outline: 3px solid var(--flag-mark); outline-offset: 2px; }
  .here { position: absolute; right: 8px; top: -10px; z-index: 1; padding: 0 6px; border-radius: var(--radius-s); background: var(--flag-mark); color: var(--white); font-size: 0.75em; font-weight: 600; }
  .pick { position: absolute; inset: 0; z-index: 2; padding: 0; border: 0; border-radius: inherit; background: none; cursor: pointer; }
  .pick:hover { background: color-mix(in srgb, var(--accent) 8%, transparent); }
  .pick:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .when { display: flex; align-items: center; gap: 6px; font-size: 0.85em; font-variant-numeric: tabular-nums; min-width: 0; }
  .n { display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; padding: 0 4px; box-sizing: border-box;
    border-radius: var(--pill); background: var(--ink); color: var(--white); font-size: 0.85em; font-weight: 600; }
  .where { color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .shot { position: relative; aspect-ratio: 16 / 9; overflow: hidden; border-radius: var(--radius-s); background: var(--ink); }
  .shot > img, .place img, .top img { display: block; width: 100%; height: 100%; object-fit: contain; }
  .none { display: flex; align-items: center; justify-content: center; height: 100%; padding: 4px; box-sizing: border-box; color: var(--faint); font-size: 0.8em; text-align: center; overflow-wrap: anywhere; }
  .place, .top { position: absolute; box-sizing: border-box; }
  .place.still { filter: grayscale(1); opacity: 0.55; }
  .place.new { outline: 3px solid var(--accent); outline-offset: -3px; }
  .num { position: absolute; left: 3px; top: 3px; padding: 0 4px; border-radius: var(--radius-s); background: var(--ink); color: var(--white); font-size: 0.75em; font-weight: 600; }
  .tag { position: absolute; right: 3px; bottom: 3px; padding: 1px 5px; border-radius: var(--radius-s); background: var(--accent); color: var(--white); font-size: 0.75em; font-weight: 600; }
  .top { outline: 1px solid var(--white); }
  /* A video's mark (Kiva's pick 2026-12-17): play and the frame's length, top right, clear of the section and badges. */
  .play { position: absolute; right: 3px; top: 3px; display: inline-flex; align-items: center; gap: 2px; padding: 1px 5px; border-radius: var(--radius-s);
    background: color-mix(in srgb, var(--ink) 72%, transparent); color: var(--white); font-size: 0.75em; font-weight: 600; }
  .play :global(svg) { fill: currentColor; }
  .card { position: absolute; inset: 4px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 6px;
    border: 1.5px dashed var(--faint); border-radius: var(--radius-s); background: var(--surface-sunken); color: var(--ink-2); text-align: center; font-size: 0.9em; overflow: hidden; }
  .find { font-size: 0.8em; color: var(--muted); }
  .kind { font-size: 0.75em; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; color: var(--muted); }
  .section { position: absolute; left: 4px; bottom: 4px; padding: 1px 6px; border-radius: var(--radius-s); background: var(--white); color: var(--ink-2);
    font-size: 0.75em; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; }
  .badge { position: absolute; right: 4px; bottom: 4px; padding: 1px 6px; border-radius: var(--radius-s); background: color-mix(in srgb, var(--ink) 72%, transparent); color: var(--white); font-size: 0.75em; }
  p { margin: 0; }
  .change { padding: 2px 6px; border-radius: var(--radius-s); background: var(--accent-tint); color: var(--accent-dark); font-size: 0.85em; }
  .file { font-size: 0.85em; color: var(--ink-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .words { font-size: 0.95em; }
  .screen { font-size: 0.85em; color: var(--muted); }
  /* Printed, the browser keeps the picture's colours (the grey of unchanged places, the dark frames). */
  @media print { .board { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
</style>
