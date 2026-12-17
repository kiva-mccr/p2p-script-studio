<script lang="ts">
  // A row's pictures as one line in the timeline panel (AS-31b, Kiva's go 2026-12-16 22:50Z, look B on the mock-up
  // https://claude.ai/artifact/CEYc4XzQaMAtni8PCqsqf4): it replaces the panel's file chips and the collage's order line.
  // The places are boxes in their colour ("Place 2 · 3 in turn"); a chip is a picture (its small picture, its number,
  // its name, its place's colour under it). A chain inside a box splits it there; the grey join between two boxes plays
  // the next place in turn after this one. A chip carried onto another goes where that one is in the line (the order
  // they play in), into a box joins that place, onto "Drop here: own place" gets a place of its own. See PictureLine.md.
  import type { Snippet } from 'svelte';
  import IcWrap from '@lucide/svelte/icons/corner-down-right';
  import IcLayers from '@lucide/svelte/icons/layers';
  import Link from '@lucide/svelte/icons/link';
  import LinkBroken from '@lucide/svelte/icons/link-broken';
  import type { Carrier } from '../lib/lift.svelte';
  import Icon from './Icon.svelte';
  import IconButton from './IconButton.svelte';
  import Lift from './Lift.svelte';
  import { placeColour } from '../lib/collage';
  import { acts, type Act } from '../lib/acts';
  import { wrapMarks } from '../lib/linewrap';

  // places: the shown pictures by place (a sequence is one place). out: the pictures left out of the timeline, faded at
  // the end. many: the places are a collage's (named Place N), else the row's sequence. pick: the picture picked.
  // onSplit: this picture starts a place of its own (and the ones after it in its place go with it). onJoin: this
  // place's first picture joins the place before. onMove: this picture goes where that one is. onInto: this picture
  // joins place `i`, last. onOwn: this picture gets its own place. add: the Add menu (Choose a file… or Reuse a file…, #846).
  // onPlace (AS-36, #849): place `from` dragged by its name onto place `to` (its box or a picture in it) moves there.
  // AS-31c: tops, the row's clips on top (in their order in the row's line), in the Clips on top box at the end.
  // onTop: this picture goes on top (`whole`: its whole place, each in its turn). onBack: clip on top `n` comes back,
  // joined to place `place` (null: a place of its own). onPickTop: clip on top `n` picked (its own panel opens).
  let { places, out, many, picture, tops = [], pick = $bindable(''), lit = $bindable(-1), actsOf = () => [], topActs = () => [], onSplit, onJoin, onMove, onInto, onOwn, add,
    onTop = () => {}, onBack = () => {}, onPickTop = () => {}, onPlace = () => {} }: {
    places: string[][]; out: string[]; many: boolean; picture: Snippet<[string]>; tops?: Top[]; pick?: string; lit?: number; actsOf?: (path: string) => Act[];
    topActs?: (n: number) => Act[];
    onSplit: (path: string) => void; onJoin: (path: string) => void; onMove: (path: string, to: string) => void; onInto: (path: string, place: number) => void;
    onOwn: (path: string) => void; add: Snippet; onTop?: (path: string, whole: boolean) => void; onBack?: (n: number, place: number | null) => void;
    onPickTop?: (n: number) => void; onPlace?: (from: number, to: number) => void;
  } = $props();
  type Top = { path: string; n: number; from: number; for?: number };
  // What is carried: a picture of a place, a clip on top (`top`), or a whole place by its name (`place`).
  type Carried = { path: string } | { top: number } | { place: number };

  const order = $derived(places.flat());
  const name = (path: string) => path.split('/').at(-1) ?? path;
  const label = (g: string[], at: number) => `${many ? `Place ${at + 1}` : 'In turn'}${g.length > 1 ? ` · ${g.length} in turn` : ''}`;
  let over = $state('');
  let marks = $state<number[]>([]); // the tops of the lines after the first, where a ↳ shows (lib/linewrap.ts)
  const secs = (s: number) => `${Math.round(s * 10) / 10} s`;

  // A chip is carried and takes one carried onto it; a place's box and the own-place zone take one too, below a chip
  // (Lift.md: the library's own classes). Made once the library is here (AR-7e).
  const chip = (carrier: Carrier | null, path: string) => (node: HTMLElement) => {
    if (!carrier) return;
    const { lib, manager } = carrier;
    const carried = new lib.Draggable({ id: `picture ${path}`, element: node, type: 'picture', data: { path } }, manager);
    const takes = new lib.Droppable({ id: path, element: node, accept: 'picture', collisionDetector: lib.pointerIntersection }, manager);
    return () => (carried.destroy(), takes.destroy());
  };
  // A clip on top, or a place's name, is carried only (AS-31c).
  const carries = (carrier: Carrier | null, id: string, data: Carried) => (node: HTMLElement) => {
    if (!carrier) return;
    const carried = new carrier.lib.Draggable({ id, element: node, type: 'picture', data }, carrier.manager);
    return () => carried.destroy();
  };
  const zone = (carrier: Carrier | null, id: string) => (node: HTMLElement) => {
    if (!carrier) return;
    const takes = new carrier.lib.Droppable({ id, element: node, accept: 'picture', collisionDetector: carrier.lib.pointerIntersection, collisionPriority: 1 }, carrier.manager);
    return () => takes.destroy();
  };
  // The place a drop target is in: a place's box (`place:N`) or a picture of it; -1 for anything else.
  const placeAt = (target: string) => (target.startsWith('place:') ? Number(target.slice(6)) : places.findIndex((g) => g.includes(target)));
  // AS-36: the place carried by its name, so the place it would land on shows a line on the side it goes in at.
  let moving = $state(-1);
  const landing = $derived(moving < 0 || !over ? -1 : placeAt(over));
  function put(what: Carried, target: string) {
    if ('place' in what) {
      const g = places[what.place];
      if (target === 'top') return void (g && onTop(g[0], g.length > 1));
      const to = placeAt(target);
      return void (many && to >= 0 && to !== what.place && onPlace(what.place, to));
    }
    if ('top' in what) {
      if (target === 'top') return;
      const at = target === 'own' ? null : target.startsWith('place:') ? Number(target.slice(6)) : places.findIndex((g) => g.includes(target));
      return void (at !== -1 && onBack(what.top, at));
    }
    const path = what.path;
    pick = path;
    if (target === 'top') return onTop(path, false);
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

<Lift scrolls={false} onAt={(target) => (over = target ? String(target.id) : '')} onStart={(source) => (moving = 'place' in (source.data as Carried) ? (source.data as { place: number }).place : -1)}
  onEnd={(source, target, dropped) => { over = ''; moving = -1; if (dropped && target) put(source.data as Carried, String(target.id)); }}>
  {#snippet children(carrier)}
    <div class="pictures" class:wrapped={marks.length > 0} role="group" aria-label="The row’s pictures" {@attach wrapMarks((tops) => (marks = tops))}>
      {#each marks as top (top)}<span class="wrap" style:top="{top}px" title="Carries on from the line above"><Icon of={IcWrap} /></span>{/each}
      {#each places as g, at (g[0])}
        <span class="unit" data-unit>
          <span class="box" role="group" aria-label={label(g, at)} class:over={over === `place:${at}`} class:before={landing === at && at < moving} class:after={landing === at && at > moving} class:lit={many && lit === at} style:--place={placeColour(at)} {@attach zone(carrier, `place:${at}`)}
            onpointerenter={() => (lit = at)} onpointerleave={() => (lit = -1)}>
            <span class="tag grip" title={many ? 'Drag the name onto another place to move it there, or into Clips on top' : 'Drag the name into Clips on top to put the whole place on top'} {@attach carries(carrier, `place ${at}`, { place: at })}>{label(g, at)}</span>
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
        <button data-unit class="chip off" class:picked={pick === path} aria-pressed={pick === path} title="Left out of the timeline: pick it to put it back" aria-label="{name(path)}, left out of the timeline"
          onclick={() => (pick = path)}>
          <span class="pic">{@render picture(path)}</span><span class="name" data-hide>{name(path)}</span>
        </button>
      {/each}
      {#if order.length + tops.length > 1}
        <span data-unit class="own" class:over={over === 'own'} {@attach zone(carrier, 'own')}>Drop here: own place</span>
      {/if}
      <span data-unit class="add">{@render add()}</span>
      {#if order.length || tops.length}
        <!-- AS-31c: the clips on top, one more box at the end, after a divider with the layers mark (Kiva 21:39Z). -->
        <span data-unit class="unit ontop">
          <span class="divider" title="On top of the row’s pictures"><Icon of={IcLayers} /></span>
          <span class="box tops" class:over={over === 'top'} role="group" aria-label="Clips on top" {@attach zone(carrier, 'top')}>
            <span class="tag">Clips on top</span>
            <span class="chips">
              {#each tops as c (c.n)}
                <button class="chip top grip" aria-label="{name(c.path)}, a clip on top from {secs(c.from)} for {c.for === undefined ? 'its length' : secs(c.for)}: drag it into a place to put it back"
                  title="Click for its panel · drag into a place to put it back" onclick={() => onPickTop(c.n)} {@attach carries(carrier, `top ${c.n}`, { top: c.n })} {@attach acts(() => topActs(c.n))}>
                  <span class="pic">{@render picture(c.path)}</span><span class="when"><span class="name" data-hide>{name(c.path)}</span><span class="muted">from {secs(c.from)}{c.for === undefined ? '' : ` for ${secs(c.for)}`}</span></span>
                </button>
              {:else}
                <span class="empty help">Drop a picture or a place’s name here</span>
              {/each}
            </span>
          </span>
        </span>
      {/if}
    </div>
  {/snippet}
</Lift>

<style>
  .pictures { position: relative; display: flex; flex-wrap: wrap; align-items: stretch; gap: 8px 6px; }
  /* A wrapped line: a gutter for the ↳ at the start of each line after the first (measured, lib/linewrap.ts). */
  .pictures.wrapped { padding-left: 24px; }
  .wrap { position: absolute; left: 0; display: flex; align-items: center; height: 40px; margin-top: 12px; color: var(--faint); pointer-events: none; }
  .tag.grip { cursor: grab; touch-action: none; }
  /* The clips on top: a divider (a line with the layers mark), then a dashed box in ink, not a place's colour. */
  .ontop { gap: 8px; }
  .divider { display: flex; flex-direction: column; align-items: center; align-self: stretch; justify-content: center; gap: 3px; color: var(--ink-2); }
  .divider::before, .divider::after { content: ''; flex: 1; width: 2px; border-radius: var(--radius-s); background: var(--ink-2); }
  .box.tops { --place: var(--ink-2); border-style: dashed; min-width: 150px; }
  .chip.top { box-shadow: none; border-color: var(--ink-2); }
  .when { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.2; text-align: left; }
  .when .muted { color: var(--muted); font-size: var(--text-xs); }
  .empty { display: flex; align-items: center; min-height: 40px; padding: 0 4px; color: var(--muted); font-size: var(--text-s); }
  /* A place never splits across lines: its chips wrap inside its own box, and the join after it goes with it. */
  .unit { display: flex; align-items: center; max-width: 100%; min-width: 0; }
  .box { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 4px 6px 6px; border: 1.5px solid var(--place); border-radius: var(--radius-xl); background: var(--white); }
  .box.lit { box-shadow: 0 0 0 2px color-mix(in srgb, var(--place) 35%, transparent); }
  .box.over { outline: 2px dashed var(--place); outline-offset: 2px; }
  /* AS-36: a place carried by its name lands before or after the one under it: a line on that side (Kiva's pick). */
  .box.before, .box.after { outline: none; }
  .box.before { box-shadow: -5px 0 0 -1px var(--accent); }
  .box.after { box-shadow: 5px 0 0 -1px var(--accent); }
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
  .own { display: flex; align-items: center; min-height: 52px; padding: 0 10px; border: 1px dashed var(--line-strong); border-radius: var(--radius-l); background: none;
    color: var(--muted); font-size: var(--text-s); white-space: nowrap; }
  .add { display: flex; align-items: center; min-height: 52px; }
  .own.over { border-color: var(--accent); color: var(--accent); background: var(--accent-tint); }
</style>
