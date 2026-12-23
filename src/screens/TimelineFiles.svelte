<script lang="ts">
  // A row's files only for the timeline in Write's Images & files (TL-4, Kiva's pick B 2026-12-21): small thumbnails
  // in one fixed line, as many as fit, then "+3". A click opens the timeline in Full on one; × takes it off the row.
  import IcX from '@lucide/svelte/icons/x';
  import type { Attachment } from 'svelte/attachments';
  import Icon from './Icon.svelte';
  import { iconOf } from './FileTile.svelte';
  import type { FileRef } from '../lib/script';

  // items: the row's Files lines only for the timeline, read (`ref`), with their place in Files (`i`). picture: a path's small
  // picture ('' for none); waiting: its picture is still to come. carry and menu: the file's drag and right-click menu,
  // as on its own tile in the cell.
  let { items, row, locked, picture, waiting, carry, menu, onOpen, onRemove }: {
    items: { line: string; i: number; ref: FileRef }[]; row: number; locked: boolean;
    picture: (path: string) => string; waiting: (path: string) => boolean;
    carry: (line: string, i: number) => Attachment<HTMLElement>; menu: (i: number) => Attachment<HTMLElement>;
    onOpen: (path: string) => void; onRemove: (i: number, label: string) => void;
  } = $props();

  // `room`: the line's width for thumbnails, measured (0 until then); each takes 30 px and a 4 px gap.
  let room = $state(0);
  const THUMB = 34;
  const fit = $derived(room >= items.length * THUMB ? items.length : Math.max(0, Math.floor((room - 30) / THUMB)));
  const rest = $derived(items.slice(fit));
</script>

<!-- data-dots off: a ⋯ beside a 30 px thumbnail would cover the next one; right-click still gives its menu. -->
<div class="strip" role="list" aria-label="Only on the timeline, row {row}" data-dots="off">
  <span class="said">Timeline</span>
  <span class="thumbs" bind:clientWidth={room}>
    {#each items.slice(0, fit) as { line, i, ref } (i + line)}
      {@const shot = ref.kind === 'path' ? picture(ref.target) : ''}
      {@const Kind = iconOf(ref.target)}
      <span class="thumb" role="listitem" data-file-i={i} {@attach carry(line, i)} {@attach menu(i)}>
        <button class="see" title={ref.target} aria-label="Show {ref.label} on the timeline" onclick={() => onOpen(ref.target)}>
          {#if shot}<img src={shot} alt="" draggable="false" />
          {:else if ref.kind === 'path' && waiting(ref.target)}<span class="stand-in" aria-hidden="true"></span>
          {:else}<Kind size={14} strokeWidth={1.6} aria-hidden="true" />{/if}
        </button>
        {#if !locked}<button class="remove" aria-label="Remove {ref.label}" onclick={() => onRemove(i, ref.label)}><Icon of={IcX} /></button>{/if}
      </span>
    {/each}
    {#if rest.length}
      <button class="more" title={rest.map(({ ref }) => ref.label).join(', ')} aria-label="{rest.length} more only on the timeline"
        onclick={() => onOpen(rest[0].ref.target)}>+{rest.length}</button>
    {/if}
  </span>
</div>

<style>
  /* One fixed line, so the row's height never changes; × shows on hover or focus. */
  .strip { display: flex; align-items: center; gap: 6px; align-self: stretch; height: 22px; min-width: 0; }
  .said { font-size: var(--text-xs); color: var(--muted); }
  .thumbs { display: flex; align-items: center; gap: 4px; flex: 1; min-width: 0; height: 22px; }
  .thumb { position: relative; flex: none; width: 30px; height: 22px; }
  .see { display: grid; place-items: center; width: 30px; height: 22px; padding: 0; border: 1px solid var(--line); border-radius: var(--radius-s); background: var(--tray); color: var(--muted); overflow: hidden; cursor: pointer; }
  .see:hover, .see:focus-visible { border-color: var(--accent); }
  img { width: 100%; height: 100%; object-fit: cover; }
  .stand-in { width: 100%; height: 100%; background: var(--line); }
  .remove { position: absolute; top: -6px; right: -6px; display: grid; place-items: center; width: 16px; height: 16px; padding: 0; border: 0; border-radius: var(--round); background: var(--ground); color: var(--muted); font-size: var(--text-s); opacity: 0; }
  .thumb:hover .remove, .thumb:focus-within .remove { opacity: 1; }
  .remove:hover { color: var(--danger); }
  .more { flex: none; height: 22px; padding: 0 6px; border: 0; border-radius: var(--radius-xl); background: var(--tray); font-size: var(--text-xs); color: var(--muted); }
  .more:hover { background: var(--line); color: var(--ink); }
</style>
