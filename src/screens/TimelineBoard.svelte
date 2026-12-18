<script lang="ts">
  // The timeline's Storyboard layout (BD-2, Kiva's picks 2026-12-18, mock-up https://claude.ai/artifact/7hEfv6aX7sdz2h6e2cUJDn):
  // Export / Share's storyboard filling the window, with its settings in a bar above it. The frame under the playhead
  // is outlined; a click on a frame moves the playhead there, a double click goes to it (back to the drawer, on its row).
  import { onMount } from 'svelte';
  import { clipSeconds } from '../lib/cliplength.svelte';
  import { glide } from '../lib/glide';
  import { opens } from '../lib/opening.svelte';
  import type { Player } from '../lib/play.svelte';
  import { rows, type Row, type Script } from '../lib/script';
  import { storyFrames, type StoryFrame } from '../lib/storyboard';
  import { boardHow, DETAILS, perOf, showOf, SIZES } from '../lib/storyhow.svelte';
  import type { Lane, TimeBlock, Words } from '../lib/timeline';
  import Storyboard, { type Show } from './Storyboard.svelte';

  // onGo: once the playhead is at the frame, with the frame's row (a hold's or placeholder's, the row before).
  let { script, dir, laid, lengths, player, canPlay, time, onGo, onPrint }: {
    script: Script; dir: FileSystemDirectoryHandle; laid: { blocks: TimeBlock[]; lanes: Lane[]; total: number };
    lengths: (row: Row) => { seconds: number; words?: Words | null }; player: Player; canPlay: boolean; time: number;
    onGo: (row: string | undefined) => void; onPrint?: (board: { frames: StoryFrame[]; show: Show; per: number }) => void;
  } = $props();
  opens('timeline: Storyboard');

  const how = boardHow();
  const per = $derived(perOf(how));
  const show = $derived<Show>(showOf(how));
  // Files missing from the folder show their names (the Editor's check is Export's alone); "to find" notes show.
  const frames = $derived(storyFrames(script, laid, lengths, clipSeconds));
  // A click: the playhead to the frame, as a click on the ruler (playing plays on from there).
  const pick = (f: StoryFrame) => (canPlay ? player.cue(f.start) : undefined);
  const go = async (f: StoryFrame) => (await pick(f), onGo(rows(script)[f.row - 1]?.id));
  const now = $derived(frames.findLast((f) => f.start <= time + 0.01)?.n ?? 0);

  // Opened on the playhead's frame.
  let page = $state<HTMLElement>();
  onMount(() => requestAnimationFrame(() => page?.querySelector('.frame.now')?.scrollIntoView({ block: 'center' })));
</script>

<div class="boardview">
  <div class="bar">
    <span class="count">{frames.length} {frames.length === 1 ? 'frame' : 'frames'}</span>
    <span class="help">Click a frame to move the playhead there, double-click to go to its row</span>
    <span class="grow"></span>
    <span class="ticks" role="group" aria-label="Under each frame">
      {#each DETAILS as d (d.id)}
        <label><input type="checkbox" bind:checked={how[d.id]} /> {d.name}</label>
      {/each}
    </span>
    <span class="sizes" role="group" aria-label="Frame size">
      {#each SIZES as s (s.id)}
        <button aria-pressed={how.size === s.id} title="{s.per} frames to a line" onclick={() => (how.size = s.id)}>{s.name}</button>
      {/each}
    </span>
    {#if onPrint}<button class="outline print" disabled={!frames.length} onclick={() => onPrint({ frames, show: $state.snapshot(show), per })}>Print…</button>{/if}
  </div>
  <div class="page" bind:this={page} {@attach glide}>
    {#if !frames.length}
      <p class="message">Nothing is on the timeline yet: a row shows once it has words or a picture.</p>
    {:else}
      <!-- A new key draws the pictures again for the new frames. The title is the page's own. -->
      {#key frames}<Storyboard {frames} {dir} title="" version="" {show} {per} {now} onPick={pick} onGo={go} onScreen />{/key}
    {/if}
  </div>
</div>

<style>
  .boardview { flex: 1; display: flex; flex-direction: column; min-height: 0; }
  .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 16px; padding: 4px 0 8px; font-size: var(--text-m); }
  .count { font-weight: 600; }
  .help { color: var(--muted); }
  .grow { flex: 1; }
  .ticks { display: inline-flex; flex-wrap: wrap; gap: 4px 12px; }
  .ticks label { display: inline-flex; align-items: center; gap: 4px; white-space: nowrap; cursor: pointer; }
  .sizes { flex: none; display: inline-flex; border: 1px solid var(--line-strong); border-radius: var(--radius-m); overflow: hidden; }
  .sizes button { flex: none; min-width: 32px; min-height: 32px; padding: 0 10px; border: 0; border-left: 1px solid var(--line-strong); background: var(--white); font: inherit; color: var(--ink); cursor: pointer; }
  .sizes button:first-child { border-left: 0; }
  .sizes button[aria-pressed='true'] { background: color-mix(in srgb, var(--accent) 12%, var(--white)); color: var(--accent); font-weight: 600; }
  .print { flex: none; }
  .page { flex: 1; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 16px; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--white); }
  /* The board's own title line is for the printed page; the bar above says what this is. */
  .page :global(.board > header) { display: none; }
  .page :global(.board) { max-width: 1240px; margin: 0 auto; }
  .message { margin: 0; color: var(--muted); }
</style>
