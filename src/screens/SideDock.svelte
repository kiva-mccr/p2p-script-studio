<script lang="ts" module>
  import { tourStep } from '../lib/tour';

  // This part's own cards in the guided tour (TR-1, lib/tour.md): the tour is made of what the screens declare.
  tourStep('write', 50, { target: 'side', title: 'Planning and comments', text: 'Planning holds the goals and an outline with tick boxes; Comments lists what reviewers asked for, to sort or put On hold. Drag a tab to the left side to see two at once.' });
  tourStep('write', 60, { target: 'side', title: 'The team\'s wiki', text: 'Pages, sources and small calculators the whole team shares. Cite, on a box\'s toolbar, adds a source or a page to a line, like the [3] in row 5; a "Needs a source" flag clears once its row has one.', wiki: true });
</script>

<script lang="ts">
  import IcMaximize2 from '@lucide/svelte/icons/maximize-2';
  import IcMinimize2 from '@lucide/svelte/icons/minimize-2';
  import Icon from './Icon.svelte';
  import IcChevronLeft from '@lucide/svelte/icons/chevron-left';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  // One side of the script (DK-1, SideDock.md): the panel with its tabs when open, or the tabs on the window's edge
  // when folded. A tab can be carried to the other side (Lift, in Planning.svelte) or sent there from its menu.
  import type { Snippet } from 'svelte';
  import type { Carrier } from '../lib/lift.svelte';
  import { acts } from '../lib/acts';
  import type { Docks, Side, SideTab } from '../lib/docks.svelte';
  import Spin from './Spin.svelte';

  // count: the open comments (null while they are still being read: a spinner, AP-75). tour: the tour's ring goes
  // round this side. body: what a tab shows under the tabs.
  let { side, docks, count, tour, carrier, body }: {
    side: Side; docks: Docks; count: number | null; tour: boolean; carrier: Carrier | null; body: Snippet<[SideTab]>;
  } = $props();

  const tabs = $derived(docks.tabs(side));
  const showing = $derived(docks.showing(side));
  const wide = $derived(docks.wide[side]);
  const other = $derived<Side>(side === 'left' ? 'right' : 'left');
  const NAME = { planning: 'Planning', comments: 'Comments', wiki: 'Wiki', plugins: 'Plugins' };
  const OPEN = { planning: 'Open planning', comments: 'Open comments', wiki: 'Open the wiki', plugins: 'Open plugins' };
  const WIDE = { planning: ['Open planning wide', 'Narrow planning'], comments: ['Open comments wide', 'Narrow comments'], wiki: ['Open the wiki wide', 'Narrow the wiki'], plugins: ['Open plugins wide', 'Narrow plugins'] };

  // The panel fills the window below the top bar, which stays up (UX-4), and below the example's banner while that shows.
  let panel = $state<HTMLElement>();
  let height = $state(0);
  const fit = () => panel && (height = innerHeight - Math.max(0, panel.getBoundingClientRect().top));
  $effect(() => {
    if (panel) fit();
  });

  // A tab is a thing that can be carried (Lift.md), once the library is here (AR-7e), and lists its one action for
  // the right-click menu (lib/acts.md).
  const carry = (tab: SideTab) => (node: HTMLElement) => {
    if (!carrier) return;
    const thing = new carrier.lib.Draggable({ id: `tab ${tab}`, element: node, type: 'tab', data: { tab } }, carrier.manager);
    return () => thing.destroy();
  };
  const moves = (tab: SideTab) => acts(() => [{ name: `Move to the ${other} side`, run: () => docks.move(tab, other) }]);
</script>

<svelte:window onscroll={fit} onresize={fit} />

{#snippet word(tab: SideTab)}{#if tab === 'comments'}Comments · {#if count === null}<Spin after={500} />{:else}{count}{/if}{:else}{NAME[tab]}{/if}{/snippet}

{#if showing && docks.open[side]}
  <aside class="panel {side}" class:wide data-tour={tour ? 'side' : null} aria-label={NAME[showing]} bind:this={panel} style:height={height ? `${height}px` : null}>
    <div class="top">
      <div class="tabs" class:many={tabs.length > 3} role="group" aria-label="Panel">
        {#each tabs as tab (tab)}
          <button data-dots="off" aria-pressed={tab === showing} onclick={() => docks.show(tab)} {@attach carry(tab)} {@attach moves(tab)}>{@render word(tab)}</button>
        {/each}
      </div>
      <span class="right">
        <button class="close" aria-label={WIDE[showing][wide ? 1 : 0]} title={wide ? 'Narrow' : 'Open wide'} aria-pressed={wide} onclick={() => docks.grow(side)}><Icon of={wide ? IcMinimize2 : IcMaximize2} /></button>
        <button class="close" aria-label="Close {showing}" title="Close" onclick={() => docks.fold(side)}><Icon of={side === 'left' ? IcChevronLeft : IcChevronRight} /></button>
      </span>
    </div>
    {@render body(showing)}
  </aside>
{:else if showing}
  <aside class="edge {side}" data-tour={tour ? 'side' : null}>
    {#each tabs as tab (tab)}
      <button class="tab" class:talk={tab === 'comments'} data-dots="off" aria-label={tab === 'comments' ? (count === null ? 'Open comments, still reading them' : `Open comments, ${count} open`) : OPEN[tab]} title={OPEN[tab]}
        onclick={() => docks.show(tab)} {@attach carry(tab)} {@attach moves(tab)}>
        <Icon of={side === 'left' ? IcChevronRight : IcChevronLeft} /><span class="word">{@render word(tab)}</span>
      </button>
    {/each}
  </aside>
{/if}

<style>
  aside { position: sticky; top: var(--bar-h, 0px); flex: 0 0 auto; align-self: flex-start; }
  /* A window opened from inside the panel (the wiki's Reuse a file…, Build a calculator…): a sticky box is a layer of
     its own, so without this Write's sticky column heads (z-index 2) were drawn over the window's top. */
  aside:has(:global(dialog)) { z-index: 20; }
  /* The left side comes before the script in the row, though it is drawn after it. */
  aside.left { order: -1; }
  .edge { display: flex; flex-direction: column; gap: 8px; padding-top: 72px; }
  .tab { display: flex; flex-direction: column; align-items: center; gap: 8px; width: 34px; min-height: 120px; padding: 12px 0;
    border: 1px solid var(--line-strong); background: var(--surface); color: var(--ink-2); font-size: var(--text-m); font-weight: 500; }
  .right .tab { border-right: 0; border-radius: var(--radius-l) 0 0 var(--radius-l); }
  .left .tab { border-left: 0; border-radius: 0 var(--radius-l) var(--radius-l) 0; }
  .tab:hover { background: var(--accent-tint); color: var(--accent); }
  .tab.talk { border-color: var(--accent-line); background: var(--accent-tint); color: var(--accent); }
  .tab span:first-child { font-size: var(--text-2xl); line-height: 1; }
  .word { writing-mode: vertical-rl; transform: rotate(180deg); letter-spacing: 0.02em; }
  .right { display: flex; }
  .panel { width: 380px; box-sizing: border-box; height: 100vh; display: flex; flex-direction: column; border-left: 1px solid var(--line); background: var(--surface); }
  .panel.left { border-left: 0; border-right: 1px solid var(--line); }
  /* Grown, it reaches the middle of the window from its 380 px place and lies over the script, which can't get any
     narrower: one grown on each side meet in the middle. */
  .panel.wide { width: 50%; z-index: 5; /* over the timeline's drawer (4) too */ --to: -8px; box-shadow: var(--to) 0 24px var(--black-a08); }
  .panel.right.wide { margin-left: calc(380px - 50%); }
  .panel.left.wide { --to: 8px; margin-right: calc(380px - 50%); }
  .top { display: flex; align-items: center; justify-content: space-between; padding: 8px 8px 8px 12px; border-bottom: 1px solid var(--tray); }
  /* On the left the tabs sit by the script and the buttons by the window's edge, as on the right. */
  .left .top { flex-direction: row-reverse; padding: 8px 12px 8px 8px; }
  .left .right { flex-direction: row-reverse; }
  .tabs { display: flex; gap: 2px; padding: 3px; border-radius: var(--radius-l); background: var(--tray); }
  .tabs button { min-height: 34px; padding: 0 12px; border: 0; border-radius: var(--radius-m); background: none; color: var(--muted); font-size: var(--text-m); font-weight: 500; white-space: nowrap; }
  .tabs.many button { padding: 0 7px; } /* four tabs (with Plugins, PL-1a) and the two buttons still fit 380 px */
  .tabs button[aria-pressed='true'] { background: var(--white); color: var(--ink); box-shadow: var(--shadow-1); }
  /* In the air, a tab is a chip of its own. */
  .tabs button:global([data-dnd-dragging]), .tab:global([data-dnd-dragging]) { border: 1px solid var(--accent); border-radius: var(--radius-l); background: var(--ground); color: var(--ink); box-shadow: var(--lift-shadow); }
  .close { min-width: 44px; min-height: 44px; border: 0; border-radius: var(--radius-l); background: none; color: var(--ink-2); font-size: var(--text-4xl); }
  .close:hover { background: var(--tray); }
</style>
