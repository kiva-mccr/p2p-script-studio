<script lang="ts">
  import type { Lane, TimeBlock } from '../lib/timeline';
  import type { Playhead } from '../lib/playhead.svelte';
  import { rowOf } from '../lib/playhead.svelte';
  import type { TracksScroll } from '../lib/timelinescroll.svelte';
  import { clock } from '../lib/time';

  // The thin strip of the whole script (RL-3, out of Timeline.svelte): in the bar when folded; open, it is the tracks'
  // scroll bar, under them (#336), with the sections above the blocks and a box around the part in view (#245). A
  // picked block lights up in it, except while playing (#335); the playhead only while playing. `pct` places seconds
  // in % of the whole; `tracksId` is the tracks' box it scrolls.
  let { open, blocks, lanes, pct, selected, playing, head, scroll, numbers, tracksId = '' }: {
    open: boolean; blocks: TimeBlock[]; lanes: Lane[]; pct: (seconds: number) => number; selected: string; playing: boolean;
    head: Playhead; scroll: TracksScroll; numbers: Map<string, number>; tracksId?: string;
  } = $props();
  const view = $derived(scroll.view);
</script>

{#snippet marks()}
  {#each blocks as b (b.id)}<span class="mark-b" class:on={selected === b.id && !playing} class:now={head.now?.id === b.id} style:left="{pct(b.start)}%" style:width="{pct(b.seconds)}%"></span>{/each}
  {#if head.now}<span class="head" style:left="{pct(head.headTime)}%"></span>{/if}
{/snippet}

{#if open}
  <span class="strip open" role="scrollbar" tabindex="0" aria-label="Scroll the timeline" aria-controls={tracksId} aria-orientation="horizontal"
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(view.width >= 100 ? 0 : (view.left / (100 - view.width)) * 100)}
    onpointerdown={scroll.press} onpointermove={scroll.slideMove} onpointerup={scroll.letGo} onpointercancel={scroll.letGo} onkeydown={scroll.stripKey}>
    {#each lanes as lane (lane.start + lane.title)}<span class="mark-s" style:left="{pct(lane.start)}%" style:width="{pct(lane.seconds)}%"></span>{/each}
    {@render marks()}
    <span class="view" style:left="{view.left}%" style:width="{view.width}%"></span>
  </span>
{:else}
  <!-- Folded (SB-28): a drag along it moves the playhead; a click is the bar's, and opens the drawer. -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <span class="reach" onpointerdown={head.reachDown} onpointermove={head.reachMove} onpointerup={head.reachUp} onpointercancel={head.reachUp}
    onpointerleave={head.reachLeave}>
    <span class="strip" aria-hidden="true">{@render marks()}</span>
    {#if head.peek !== null}{@const b = head.at(head.drag ?? head.peek)}<span class="at" style:left="{pct(head.drag ?? head.peek)}%">{clock(head.drag ?? head.peek)}{b ? ` · row ${numbers.get(rowOf(b))}` : ''}</span>{/if}
  </span>
{/if}

<style>
  .strip { position: relative; flex: 1; min-width: 60px; height: 8px; }
  /* Folded (SB-28): the strip is reached over the bar's whole height, and a label says where the pointer is. */
  .reach { position: relative; flex: 1; min-width: 60px; align-self: stretch; display: flex; align-items: center; cursor: ew-resize; touch-action: none; }
  .at { position: absolute; bottom: calc(100% - 6px); z-index: 6; transform: translateX(-50%); padding: 3px 8px; border-radius: var(--radius-m); background: var(--ink); color: var(--ground); font-size: var(--text-s); white-space: nowrap; font-variant-numeric: tabular-nums; pointer-events: none; }
  .strip span { position: absolute; top: 0; bottom: 0; box-sizing: border-box; border-right: 2px solid var(--ground); border-radius: var(--radius-s); background: var(--accent-line); }
  .strip .mark-b.on { background: var(--accent); }
  .strip .mark-b.now { background: var(--flag-line); }
  .strip .head { top: -4px; bottom: -4px; border: 0; border-radius: 0; background: var(--flag-mark); }
  /* Open, the strip is the tracks' scroll bar (#336, board 92): grey section boxes above the blue line boxes, a box
     round the part in view, ◀ ▶ at its ends. The browser's own bar is hidden; Shift + wheel and trackpads still scroll. */
  .strip.open { height: 24px; cursor: pointer; touch-action: none; border-radius: var(--radius-s); }
  .strip.open:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .strip.open span { pointer-events: none; }
  .strip.open .mark-s { top: 3px; bottom: auto; height: 6px; background: var(--line-strong); }
  .strip.open .mark-b { top: 12px; bottom: auto; height: 8px; }
  .strip.open .head { top: 0; bottom: 0; }
  .strip .view { top: 0; bottom: 0; border: 1.5px solid var(--accent-dark); border-radius: var(--radius-s); background: color-mix(in srgb, var(--accent) 8%, transparent); }
  /* The playhead's line: its colour is in `.strip .head`. */
  .head { position: absolute; top: 7px; bottom: 0; width: 2px; margin-left: -1px; pointer-events: none; z-index: 2; }
</style>
