<script lang="ts">
  // A collage's pictures as a numbered line with a link between neighbours (AS-12, Kiva's pick A on the mock-up
  // https://claude.ai/artifact/Lf5eQmQPAMzJHcQxeWjFFj): the chain between two is open or closed (Kiva's pick B,
  // 2026-12-14, https://claude.ai/artifact/EV5iatAkXchdV5q5zAzzX1). A click on an open one makes the second picture
  // play after the first in the same place; on a closed one, gives each its own place again. A picture carried onto
  // another moves there, which is the order they play in. See PlaceLine.md.
  import type { Snippet } from 'svelte';
  import Link from '@lucide/svelte/icons/link';
  import LinkBroken from '@lucide/svelte/icons/link-broken';
  import type { Carrier } from '../lib/lift.svelte';
  import IconButton from './IconButton.svelte';
  import Lift from './Lift.svelte';
  import { placeColour } from '../lib/collage';
  import { acts, type Act } from '../lib/acts';

  // places: the collage's places, each with its pictures' paths. onLink: this picture joins, or leaves, the place of
  // the one before it. onMove: this picture goes where that one is in the line.
  // lit (step 3): the place pointed at here or in the panel's other columns, lit in both.
  let { places, picture, lit = $bindable(-1), actsOf = () => [], onLink, onMove }: {
    places: string[][]; picture: Snippet<[string]>; lit?: number; actsOf?: (path: string) => Act[]; onLink: (path: string) => void; onMove: (path: string, to: string) => void;
  } = $props();

  // The line: every picture, with its place, and whether it shares the place of the one before it, and of the one after.
  const line = $derived(places.flatMap((p, at) => p.map((path, k) => ({ path, at, joined: k > 0, joins: k < p.length - 1 }))));
  let over = $state('');

  // A chip is carried, and takes one carried onto it (Lift.md: the library's own classes, as a file in FilesCell).
  // Made once the library is here (AR-7e).
  const chip = (carrier: Carrier | null, path: string) => (node: HTMLElement) => {
    if (!carrier) return;
    const { lib, manager } = carrier;
    const carried = new lib.Draggable({ id: `picture ${path}`, element: node, type: 'picture', data: { path } }, manager);
    const takes = new lib.Droppable({ id: path, element: node, accept: 'picture', collisionDetector: lib.pointerIntersection }, manager);
    return () => (carried.destroy(), takes.destroy());
  };
  // Arrow keys move a focused picture one along; the focus goes with it.
  function key(e: KeyboardEvent, i: number) {
    const to = line[i + (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0)];
    if (!to || to === line[i]) return;
    e.preventDefault();
    const path = line[i].path;
    onMove(path, to.path);
    requestAnimationFrame(() => (document.querySelector(`.places [data-picture="${CSS.escape(path)}"]`) as HTMLElement | null)?.focus());
  }
  const name = (path: string) => path.split('/').at(-1);
</script>

<Lift scrolls={false} onAt={(target) => (over = target ? String(target.id) : '')}
  onEnd={(source, target, dropped) => { over = ''; if (dropped && target) onMove((source.data as { path: string }).path, String(target.id)); }}>
  {#snippet children(carrier)}
    <span class="places" role="group" aria-label="Pictures that share a place">
      {#each line as p, i (p.path)}
        <button class="chip grip" class:joined={p.joined} class:joins={p.joins} class:over={over === p.path} class:lit={places.length > 1 && lit === p.at} data-picture={p.path}
          style:--place={placeColour(p.at)} onpointerenter={() => (lit = p.at)} onpointerleave={() => (lit = -1)}
          title="Drag onto another picture to move it there" aria-label="Picture {i + 1}: {name(p.path)}. Arrow keys move it along the line."
          onkeydown={(e) => key(e, i)} {@attach chip(carrier, p.path)} {@attach acts(() => actsOf(p.path))}>
          <span class="pic">{@render picture(p.path)}</span>{i + 1}{#if places.length > 1}<span class="badge" title="Place {p.at + 1}">{p.at + 1}</span>{/if}
        </button>
        {#if i < line.length - 1}
          {@const on = line[i + 1].joined}
          <IconButton class={on ? 'chain on' : 'chain'} icon={on ? Link : LinkBroken} side="top" aria-pressed={on} onclick={() => onLink(line[i + 1].path)}
            label={on ? `Pictures ${i + 1} and ${i + 2} share a place: give each its own` : `Play picture ${i + 2} after picture ${i + 1}, in the same place`} />
        {/if}
      {/each}
    </span>
  {/snippet}
</Lift>

<style>
  .places { display: inline-flex; align-items: center; flex-wrap: wrap; row-gap: 6px; }
  .chip { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 3px 9px 3px 3px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--ground);
    font: inherit; font-size: var(--text-m); color: var(--ink); cursor: grab; touch-action: none; }
  .chip.joins, .chip.joined { border-color: var(--accent-line); background: var(--accent-tint); }
  .chip.joins { border-top-right-radius: 0; border-bottom-right-radius: 0; }
  .chip.joined { border-top-left-radius: 0; border-bottom-left-radius: 0; }
  /* Step 3: the place's number in its colour, and its colour under the chip; lit with the place elsewhere. */
  .chip { box-shadow: inset 0 -2px 0 var(--place); }
  .chip.lit { outline: 2px solid var(--place); outline-offset: 1px; }
  .badge { min-width: 14px; height: 14px; padding: 0 3px; box-sizing: border-box; border-radius: var(--radius-s); background: var(--place); color: var(--on-dark); font-size: var(--text-xs); font-weight: 700;
    line-height: 14px; text-align: center; }
  .chip.over { outline: 2px solid var(--accent); outline-offset: 1px; }
  .chip:focus-visible, .places :global(.chain:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .pic { display: flex; width: 34px; height: 24px; overflow: hidden; border-radius: var(--radius-s); background: var(--line); pointer-events: none; }
  /* The picture comes from Timeline's snippet with its styles: only its size is set here. */
  .pic :global(img), .pic :global(.vid), .pic :global(.still), .pic :global(.gap) { width: 100%; height: 100%; object-fit: cover; max-width: none; margin: 0; }
  .pic :global(.still img) { width: 100%; }
  .pic :global(.vid) { font-size: 0; }
  /* The chain is IconButton's button (its base look is tip.css), so it is styled through :global. Its box is held
     square: never the class `link`, whose min-height in app.css made the old round button an ellipse. */
  .places :global(.chain) { flex: none; box-sizing: border-box; width: 28px; min-width: 28px; height: 28px; min-height: 28px; margin: 0 2px; border: 0; border-radius: var(--radius-m);
    background: none; color: var(--faint); }
  .places :global(.chain:hover) { background: var(--tray); color: var(--ink); }
  /* Closed, it fills the gap between the two chips it joins, as tall as they are. */
  .places :global(.chain.on) { align-self: stretch; height: auto; margin: 0; border: 1px solid var(--accent-line); border-left: 0; border-right: 0; border-radius: 0;
    background: var(--accent-tint-strong); color: var(--accent-dark); }
  .places :global(.chain.on:hover) { background: var(--accent-line); color: var(--accent-dark); }
</style>
