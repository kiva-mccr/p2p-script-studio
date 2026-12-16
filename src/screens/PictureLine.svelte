<script lang="ts">
  // A row's pictures as one line in the timeline panel (AS-31b, Kiva's go 2026-12-16 22:50Z, look B on the mock-up
  // https://claude.ai/artifact/CEYc4XzQaMAtni8PCqsqf4): it replaces the panel's file chips and the collage's order line.
  // The places are boxes in their colour ("Place 2 · 3 in turn"); a chip is a picture (its small picture, its number,
  // its name, its place's colour under it). A chain inside a box splits it there; the grey join between two boxes plays
  // the next place in turn after this one. A chip carried onto another goes where that one is in the line (the order
  // they play in), into a box joins that place, onto "Drop here: own place" gets a place of its own. See PictureLine.md.
  import type { Snippet } from 'svelte';
  import Link from '@lucide/svelte/icons/link';
  import LinkBroken from '@lucide/svelte/icons/link-broken';
  import type { Carrier } from '../lib/lift.svelte';
  import IconButton from './IconButton.svelte';
  import Lift from './Lift.svelte';
  import { placeColour } from '../lib/collage';
  import { acts, type Act } from '../lib/acts';

  // places: the shown pictures by place (a sequence is one place). out: the pictures left out of the timeline, faded at
  // the end. many: the places are a collage's (named Place N), else the row's sequence. pick: the picture picked.
  // onSplit: this picture starts a place of its own (and the ones after it in its place go with it). onJoin: this
  // place's first picture joins the place before. onMove: this picture goes where that one is. onInto: this picture
  // joins place `i`, last. onOwn: this picture gets its own place. onAdd: + Add.
  let { places, out, many, picture, pick = $bindable(''), lit = $bindable(-1), actsOf = () => [], onSplit, onJoin, onMove, onInto, onOwn, onAdd }: {
    places: string[][]; out: string[]; many: boolean; picture: Snippet<[string]>; pick?: string; lit?: number; actsOf?: (path: string) => Act[];
    onSplit: (path: string) => void; onJoin: (path: string) => void; onMove: (path: string, to: string) => void; onInto: (path: string, place: number) => void;
    onOwn: (path: string) => void; onAdd: () => void;
  } = $props();

  const order = $derived(places.flat());
  const name = (path: string) => path.split('/').at(-1) ?? path;
  const label = (g: string[], at: number) => `${many ? `Place ${at + 1}` : 'In turn'}${g.length > 1 ? ` · ${g.length} in turn` : ''}`;
  let over = $state('');

  // A chip is carried and takes one carried onto it; a place's box and the own-place zone take one too, below a chip
  // (Lift.md: the library's own classes). Made once the library is here (AR-7e).
  const chip = (carrier: Carrier | null, path: string) => (node: HTMLElement) => {
    if (!carrier) return;
    const { lib, manager } = carrier;
    const carried = new lib.Draggable({ id: `picture ${path}`, element: node, type: 'picture', data: { path } }, manager);
    const takes = new lib.Droppable({ id: path, element: node, accept: 'picture', collisionDetector: lib.pointerIntersection }, manager);
    return () => (carried.destroy(), takes.destroy());
  };
  const zone = (carrier: Carrier | null, id: string) => (node: HTMLElement) => {
    if (!carrier) return;
    const takes = new carrier.lib.Droppable({ id, element: node, accept: 'picture', collisionDetector: carrier.lib.pointerIntersection, collisionPriority: 1 }, carrier.manager);
    return () => takes.destroy();
  };
  function put(path: string, target: string) {
    pick = path;
    // Already alone in its place: nothing to split out (a swap would leave an empty place and lose its box).
    if (target === 'own') return void (places.find((g) => g.includes(path))?.length !== 1 && onOwn(path));
    if (target.startsWith('place:')) {
      const i = Number(target.slice(6));
      return void (!places[i]?.includes(path) && onInto(path, i));
    }
    onMove(path, target);
  }
  // Arrow keys move a focused picture one along; the focus goes with it.
  function key(e: KeyboardEvent, i: number) {
    const to = order[i + (e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0)];
    if (!to || to === order[i]) return;
    e.preventDefault();
    const path = order[i];
    onMove(path, to);
    requestAnimationFrame(() => (document.querySelector(`.pictures [data-picture="${CSS.escape(path)}"]`) as HTMLElement | null)?.focus());
  }
</script>

{#snippet face(path: string, n: number, colour: string)}
  <span class="pic">{@render picture(path)}</span><span class="num" style:--place={colour}>{n}</span><span class="name" data-hide>{name(path)}</span>
{/snippet}

<Lift scrolls={false} onAt={(target) => (over = target ? String(target.id) : '')}
  onEnd={(source, target, dropped) => { over = ''; if (dropped && target) put((source.data as { path: string }).path, String(target.id)); }}>
  {#snippet children(carrier)}
    <div class="pictures" role="group" aria-label="The row’s pictures">
      {#each places as g, at (g[0])}
        <span class="unit">
          <span class="box" role="group" aria-label={label(g, at)} class:over={over === `place:${at}`} class:lit={many && lit === at} style:--place={placeColour(at)} {@attach zone(carrier, `place:${at}`)}
            onpointerenter={() => (lit = at)} onpointerleave={() => (lit = -1)}>
            <span class="tag">{label(g, at)}</span>
            <span class="chips">
              {#each g as path, k (path)}
                {@const i = order.indexOf(path)}
                <span class="pair">
                  <button class="chip grip" class:picked={pick === path} class:over={over === path} data-picture={path} aria-pressed={pick === path}
                    title="Click to pick · drag onto another picture to move it there, into a place to join it" aria-label="Picture {i + 1}: {name(path)}{many ? `, place ${at + 1}` : ''}. Arrow keys move it along the line."
                    onclick={() => (pick = path)} onkeydown={(e) => key(e, i)} {@attach chip(carrier, path)} {@attach acts(() => actsOf(path))}>
                    {@render face(path, i + 1, placeColour(at))}
                  </button>
                  {#if k < g.length - 1}
                    <IconButton class="chain on" icon={Link} side="top" aria-pressed={true} onclick={() => onSplit(g[k + 1])}
                      label="Pictures {i + 1} and {i + 2} share a place: give each its own" />
                  {/if}
                </span>
              {/each}
            </span>
          </span>
          {#if at < places.length - 1}
            <IconButton class="chain" icon={LinkBroken} side="top" aria-pressed={false} onclick={() => onJoin(places[at + 1][0])}
              label="Play picture {order.indexOf(places[at + 1][0]) + 1} after picture {order.indexOf(g.at(-1)!) + 1}, in the same place" />
          {/if}
        </span>
      {/each}
      {#each out as path (path)}
        <button class="chip off" class:picked={pick === path} aria-pressed={pick === path} title="Left out of the timeline: pick it to put it back" aria-label="{name(path)}, left out of the timeline"
          onclick={() => (pick = path)}>
          <span class="pic">{@render picture(path)}</span><span class="name" data-hide>{name(path)}</span>
        </button>
      {/each}
      {#if order.length > 1}
        <span class="own" class:over={over === 'own'} {@attach zone(carrier, 'own')}>Drop here: own place</span>
      {/if}
      <button class="add" onclick={onAdd}>+ Add</button>
    </div>
  {/snippet}
</Lift>

<style>
  .pictures { display: flex; flex-wrap: wrap; align-items: stretch; gap: 8px 6px; }
  /* A place never splits across lines: its chips wrap inside its own box, and the join after it goes with it. */
  .unit { display: flex; align-items: center; max-width: 100%; min-width: 0; }
  .box { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 4px 6px 6px; border: 1.5px solid var(--place); border-radius: var(--radius-xl); background: var(--white); }
  .box.lit { box-shadow: 0 0 0 2px color-mix(in srgb, var(--place) 35%, transparent); }
  .box.over { outline: 2px dashed var(--place); outline-offset: 2px; }
  .tag { padding: 0 2px; font-size: var(--text-xs); font-weight: 600; color: var(--place); }
  .chips { display: flex; flex-wrap: wrap; align-items: center; row-gap: 4px; }
  .pair { display: inline-flex; align-items: center; }
  .chip { display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 10px 0 4px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white);
    box-shadow: inset 0 -3px 0 var(--place, var(--line-strong)); font: inherit; font-size: var(--text-s); color: var(--ink); cursor: grab; touch-action: none; }
  .chip.picked { border: 2px solid var(--ink); }
  .chip.over { outline: 2px solid var(--accent); outline-offset: 1px; }
  .chip.off { opacity: 0.5; cursor: pointer; box-shadow: none; border-style: dashed; }
  .chip.off.picked { opacity: 0.8; }
  .chip:focus-visible, .pictures :global(.chain:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
  .num { display: inline-flex; align-items: center; justify-content: center; min-width: 18px; height: 18px; padding: 0 4px; box-sizing: border-box; border-radius: var(--pill);
    background: var(--place); color: var(--on-dark); font-size: var(--text-xs); font-weight: 600; }
  .name { white-space: nowrap; max-width: 160px; overflow: hidden; text-overflow: ellipsis; }
  .pic { display: flex; flex: none; width: 34px; height: 24px; overflow: hidden; border-radius: var(--radius-s); background: var(--line); pointer-events: none; }
  /* The picture comes from Timeline's snippet with its styles: only its size is set here. */
  .pic :global(img), .pic :global(.vid), .pic :global(.still), .pic :global(.gap) { width: 100%; height: 100%; object-fit: cover; max-width: none; margin: 0; }
  .pic :global(.still img) { width: 100%; }
  .pic :global(.still .badge) { display: none; }
  .pic :global(.vid) { font-size: 0; }
  /* The chain is IconButton's button (its base look is tip.css), so it is styled through :global. Its box is held
     square: never the class `link` on the button itself, whose min-height in app.css made the old round button an
     ellipse (AS-12b). Inside a box it splits (the place's colour); between boxes it joins (grey). */
  .pictures :global(.chain) { flex: none; box-sizing: border-box; width: 28px; min-width: 28px; height: 28px; min-height: 28px; margin: 0 2px; padding: 0; border: 0; border-radius: var(--radius-m);
    background: none; color: var(--faint); }
  .pictures :global(.chain:hover) { background: var(--tray); color: var(--ink); }
  .pictures :global(.chain.on) { color: var(--place); }
  .own, .add { display: flex; align-items: center; min-height: 52px; padding: 0 10px; border: 1px dashed var(--line-strong); border-radius: var(--radius-l); background: none;
    color: var(--muted); font-size: var(--text-s); white-space: nowrap; }
  .own.over { border-color: var(--accent); color: var(--accent); background: var(--accent-tint); }
  .add { color: var(--ink-2); }
</style>
