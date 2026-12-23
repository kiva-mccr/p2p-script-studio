<script lang="ts" module>
  import Box from '@lucide/svelte/icons/box';
  import FileIcon from '@lucide/svelte/icons/file';
  import FileArchive from '@lucide/svelte/icons/file-archive';
  import FileText from '@lucide/svelte/icons/file-text';
  import Film from '@lucide/svelte/icons/film';
  import Globe from '@lucide/svelte/icons/globe';
  import ImageIcon from '@lucide/svelte/icons/image';
  import Link from '@lucide/svelte/icons/link';
  import Presentation from '@lucide/svelte/icons/presentation';
  import Sheet from '@lucide/svelte/icons/sheet';
  import { fileKind } from '../lib/filekinds';

  // A file's kind as an icon, for a file with no picture (Kiva, 2026-12-21): here and on Write's timeline strip (TL-4).
  export function iconOf(name: string) {
    const kind = fileKind(name), ext = /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase() ?? '';
    if (kind === 'video') return Film;
    if (kind === 'splat') return Box;
    if (kind === 'image' || kind === 'tif' || ['heic', 'heif', 'psd', 'ai'].includes(ext)) return ImageIcon;
    if (kind === 'pdf' || kind === 'word' || kind === 'text' || ext === 'doc') return FileText;
    if (['ppt', 'pptx', 'key'].includes(ext)) return Presentation;
    if (['xls', 'xlsx'].includes(ext)) return Sheet;
    if (ext === 'zip') return FileArchive;
    if (ext === 'html' || ext === 'htm') return Globe;
    return FileIcon;
  }
</script>

<script lang="ts">
  // One file as a tile of the asset browser (AS-37: moved out of Reuse a file, so the Assets tab draws the same):
  // its picture (a video skims under the pointer, a sound shows its waveform), its name and what uses it.
  import type { Snippet } from 'svelte';
  import { kindName } from '../lib/filekinds';
  import { clock } from '../lib/time';
  import type { TileFile, TilePics } from '../lib/tilepics.svelte';
  import IconButton from './IconButton.svelte';
  import SoundWave from './SoundWave.svelte';
  import Maximize2 from '@lucide/svelte/icons/maximize-2';

  // `place`: its tick's place from 0, -1 unticked; left out where nothing is ticked. `onSee`: the See it big icon over
  // the picture (where a click ticks). `children`: drawn in the tile's cell, over the tile (the Assets tab's row numbers).
  let { pics, file, uses, place, actsOf, onclick, ondblclick, onkeydown, onSee, children }: {
    pics: TilePics; file: TileFile; uses: string; place?: number; actsOf: (node: Element) => void | (() => void);
    onclick: (e: MouseEvent) => void; ondblclick?: (e: MouseEvent) => void; onkeydown?: (e: KeyboardEvent) => void; onSee?: () => void; children?: Snippet;
  } = $props();

  const src = $derived(file.kind === 'link' ? '' : (pics.previews[file.key] ?? '')); // never a picture on another site (SE-1)
  const seconds = $derived(pics.lengths[file.key]);
  const sound = $derived(file.kind === 'path' && fileKind(file.name) === 'audio');
  const ticks = $derived(place !== undefined);
  const on = $derived((place ?? -1) >= 0);

  // A file with no picture (Kiva, 2026-12-21): its kind's icon and name, in place of the bare extension.
  const label = $derived(file.kind === 'link' ? 'Link ↗' : kindName(file.name));
  const Icon = $derived(file.kind === 'link' ? Link : iconOf(file.name));
  // A drawn page (a PDF's, a Word file's) carries its kind in a corner, as white pages look alike (Kiva's pick).
  const marked = $derived(!!src && !['image', 'video'].includes(fileKind(file.name) ?? ''));
</script>

<div class="cell" {@attach actsOf}>
  <button {@attach pics.seen(file)} class="tile" class:on aria-pressed={ticks ? on : undefined} {onclick} {ondblclick} {onkeydown}>
    {#if ticks}<span class="tick" aria-hidden="true">{on ? place! + 1 : ''}</span>{/if}
    <!-- svelte-ignore a11y_no_static_element_interactions (skimming is a look, the tile itself is the button) -->
    <span class="pic" onpointermove={seconds && src && !sound ? (e) => pics.skim(file, e) : undefined} onpointerleave={() => pics.leave(file.key)}>
      {#if sound}<SoundWave read={file.read} onLength={(s) => pics.setLength(file.key, s)} />
      {:else if src}<img {src} alt="" onerror={(e) => ((e.currentTarget as HTMLElement).hidden = true)} />{#if marked}<span class="kind">{label}</span>{/if}
      {:else if pics.lines[file.key]}<span class="sheet" data-hide>{#each pics.lines[file.key] as line, i (i)}<span>{line}</span>{/each}</span><span class="kind">{label}</span>
      {:else}<span class="icon"><Icon size={22} strokeWidth={1.6} aria-hidden="true" />{label}</span>{/if}
      {#if seconds && (sound || !src)}<span class="length">{clock(seconds)}</span>
      {:else if seconds}
        <canvas class="skim" class:on={pics.skimming?.key === file.key && pics.skimming.drawn} aria-hidden="true"></canvas>
        {#if pics.skimming?.key === file.key}<span class="bar" style:width="{pics.skimming.at * 100}%"></span>{/if}
        <span class="length">{clock(seconds)}</span>
      {/if}
    </span>
    <span class="name" title={file.name} data-hide>{file.name}</span>
    <span class="uses">{uses}</span>
  </button>
  {#if onSee}<IconButton class="see" icon={Maximize2} label="See it big" keyName="Space" tabindex={-1} data-tabster={'{"focusable":{"excludeFromMover":true}}'} onclick={onSee} />{/if}
  {@render children?.()}
</div>

<style>
  .tile { position: relative; display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 8px; border: 1px solid var(--line); border-radius: var(--radius-l);
    background: var(--white); text-align: left; font-size: var(--text-m); color: var(--ink); }
  .tile:hover { border-color: var(--line-strong); }
  .cell { position: relative; display: flex; min-width: 0; }
  .cell .tile { flex: 1; }
  /* See it big (AS-16b, an icon since AS-17): over the picture's top left, shown on the pointer or the keyboard's tile. */
  .cell :global(.see) { position: absolute; top: 12px; left: 12px; z-index: 1; width: 28px; height: 28px; border: 0; border-radius: var(--radius-m);
    background: var(--badge); color: var(--ground); opacity: 0; }
  .cell:hover :global(.see), .cell:focus-within :global(.see) { opacity: 1; }
  .tile.on { border: 2px solid var(--accent); padding: 7px; background: var(--accent-tint); }
  /* The tick (the user's pick A, 2026-12-11): an empty ring on every tile, filled and numbered once picked. */
  .tick { position: absolute; top: 12px; right: 12px; z-index: 1; display: flex; align-items: center; justify-content: center;
    width: 22px; height: 22px; box-sizing: border-box; border: 2px solid var(--ground); border-radius: var(--round); background: var(--ground);
    box-shadow: 0 0 0 1px var(--line-strong); font-size: var(--text-s); font-weight: 600; color: var(--ground); }
  .tile.on .tick { top: 11px; right: 11px; background: var(--accent); box-shadow: none; }
  .pic { position: relative; display: flex; align-items: center; justify-content: center; height: 72px; border-radius: var(--radius-s); background: var(--tray);
    overflow: hidden; font-size: var(--text-s); font-weight: 600; color: var(--ink-2); }
  .pic img { width: 100%; height: 100%; object-fit: cover; }
  /* A text file's first lines as a little page (AS-38c): set at the smallest type size, then drawn at 60% like a
     picture of the page (no type under 11px is set). */
  .sheet { position: absolute; top: 6px; left: 50%; display: flex; flex-direction: column; gap: 2px; width: 170px; height: 140px; padding: 10px 12px;
    overflow: hidden; background: var(--white); box-shadow: 0 0 0 1px var(--line); transform: translateX(-50%) scale(0.6); transform-origin: top center;
    font-size: var(--text-xs); font-weight: 400; line-height: 1.3; color: var(--ink-2); }
  .sheet span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .icon { display: flex; flex-direction: column; align-items: center; gap: 3px; color: var(--muted); }
  .kind { position: absolute; left: 4px; bottom: 4px; pointer-events: none; padding: 1px 5px; border-radius: var(--radius-s); background: var(--ground);
    box-shadow: 0 0 0 1px var(--line); font-size: var(--text-xs); font-weight: 600; color: var(--ink-2); }
  .skim { position: absolute; inset: 0; width: 100%; height: 100%; visibility: hidden; }
  .skim.on { visibility: visible; }
  .bar { position: absolute; left: 0; bottom: 0; height: 3px; background: var(--accent); }
  .length { position: absolute; z-index: 1; right: 4px; bottom: 4px; pointer-events: none; padding: 1px 5px; border-radius: var(--radius-s); background: var(--badge);
    font-size: var(--text-xs); font-weight: 600; color: var(--ground); font-variant-numeric: tabular-nums; }
  .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
  .uses { font-size: var(--text-s); color: var(--muted); }
</style>
