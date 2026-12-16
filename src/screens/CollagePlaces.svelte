<script lang="ts">
  // A collage's places in the timeline panel (clip unification step 3, Kiva's go 2026-12-16, panel arrangement B):
  // three fixed columns, Where (the place picked: its spot among the layout's cells, and where it starts across and
  // down), Size (S M L Full with a marker, or a number) and Arrange (the ready-made layouts, saved ones, and the
  // pictures' line). Each place has a number and colour everywhere; pointing at one lights it in every column.
  // It keeps nothing: every change goes out through the callbacks. See CollagePlaces.md.
  import type { Snippet } from 'svelte';
  import IcX from '@lucide/svelte/icons/x';
  import Icon from './Icon.svelte';
  import { acts } from '../lib/acts';
  import { frameCell, placeColour, type Cell, type Layout } from '../lib/collage';
  import type { Saved } from '../lib/layouts';
  import { freeBox, type FreeBox } from '../lib/timeline';

  // places: each place's pictures. cells: each place's box as it is now. layouts: the ready-made ones for this many
  // places (the app's own first); saved: the folder's for this many; on: the layout in use (a ready-made one's name,
  // or a saved one's id). hand: which places are set by hand. order: the pictures' line (PlaceLine), under Arrange.
  let { places, cells, layouts, saved, on, hand, upright = false, picked = $bindable(0), lit = $bindable(-1), order, onLayout, onPlace, onSwap, onSave, onForget }: {
    places: string[][]; cells: Cell[]; layouts: Layout[]; saved: Saved[]; on: string; hand: boolean[]; upright?: boolean;
    picked?: number; lit?: number; order: Snippet;
    onLayout: (layout: Layout | Saved) => void; onPlace: (i: number, box: FreeBox) => void; onSwap: (a: number, b: number) => void;
    onSave: (name: string) => void; onForget: (layout: Saved) => void;
  } = $props();

  const at = $derived(Math.min(picked, places.length - 1));
  const box = $derived(frameCell(cells[at])); // as a box set by hand would be, so H, V and Size start where it shows
  const name = (path: string) => path.split('/').at(-1) ?? path;
  const title = $derived(places[at].map(name).join(' then '));
  // S M L Full (Kiva 15:51Z): a quarter, a third, half and the whole frame's width.
  const SIZES: [number, string][] = [[25, 'S'], [33, 'M'], [50, 'L'], [100, 'Full']];
  // The marker under them: where the size sits along the four buttons (their middles), 5 % at the start.
  function marker(w: number) {
    const stops: [number, number][] = [[5, 0], [25, 12.5], [33, 37.5], [50, 62.5], [100, 87.5]];
    const k = stops.findIndex(([v]) => w <= v);
    if (k <= 0) return 0;
    const [v0, p0] = stops[k - 1], [v1, p1] = stops[k];
    return p0 + ((w - v0) / (v1 - v0)) * (p1 - p0);
  }
  // A new width keeps the place's middle where it was.
  const sized = (w: number) => freeBox(box.x + box.w / 2 - w / 2, box.y + box.w / 2 - w / 2, w);
  const number = (e: Event) => Number((e.currentTarget as HTMLInputElement).value);

  function swap(j: number) {
    if (j === at) return;
    onSwap(at, j);
    picked = j; // the picked pictures go with the swap
  }
  let naming = $state<string | null>(null);
  function save() {
    if (naming?.trim()) onSave(naming.trim());
    naming = null;
  }
  const savedCount = $derived(saved.length);
</script>

{#snippet frame(list: Cell[], small: boolean, pick?: (j: number) => void)}
  <span class="frame" class:small class:upright>
    {#each list as c, j (j)}
      {#if pick}
        <button class="cell" class:at={j === at} class:lit={lit === j} style:--place={placeColour(j)} style:left="{c.x}%" style:top="{c.y}%" style:width="{c.w}%" style:height="{c.h ?? c.w}%"
          data-spot aria-label="Place {j + 1}: {places[j].map(name).join(', then ')}. {hand[j] ? 'By hand' : c.name}{j === at ? ', picked' : ''}" title={j === at ? c.name : `Swap with place ${j + 1}`} onpointerenter={() => (lit = j)} onpointerleave={() => (lit = -1)}
          onclick={() => swap(j)}>{j + 1}</button>
      {:else}
        <span class="cell" class:lit={lit === j} style:--place={placeColour(j)} style:left="{c.x}%" style:top="{c.y}%" style:width="{c.w}%" style:height="{c.h ?? c.w}%"></span>
      {/if}
    {/each}
  </span>
{/snippet}

<div class="cols" role="group" aria-label="The collage’s places">
  <div class="col">
    <span class="head">Where</span>
    <span class="title">
      <span class="tabs" role="group" aria-label="Place">
        {#each places as _, j (j)}
          <button class="tab" class:on={j === at} class:lit={lit === j} style:--place={placeColour(j)} aria-pressed={j === at} aria-label="Place {j + 1}"
            onpointerenter={() => (lit = j)} onpointerleave={() => (lit = -1)} onclick={() => (picked = j)}>{j + 1}</button>
        {/each}
      </span>
      <span class="name" {title} data-hide>{title}</span>
    </span>
    <span class="row">
      <span class="label">Spot</span>
      {@render frame(cells, false, swap)}
      <span class="word" class:hand={hand[at]} title={box.name}>{hand[at] ? 'By hand' : box.name}</span>
    </span>
    <span class="row">
      <span class="label">Position</span>
      <label title="Horizontal: % across the frame">H<input type="number" min="0" max="100" value={Math.round(box.x)} aria-label="Across, % of the frame" onchange={(e) => onPlace(at, freeBox(number(e), box.y, box.w))} />%</label>
      <label title="Vertical: % down the frame">V<input type="number" min="0" max="100" value={Math.round(box.y)} aria-label="Down, % of the frame" onchange={(e) => onPlace(at, freeBox(box.x, number(e), box.w))} />%</label>
    </span>
  </div>
  <div class="col">
    <span class="head">Size</span>
    <span class="row">
      <span class="sizes">
        <span class="segs" role="group" aria-label="Size">
          {#each SIZES as [w, word] (word)}
            <button class:on={Math.abs(box.w - w) < 0.5} aria-pressed={Math.abs(box.w - w) < 0.5} title="{w}% of the frame's width" onclick={() => onPlace(at, sized(w))}>{word}</button>
          {/each}
        </span>
        <span class="track"><span class="mark" style:left="{marker(box.w)}%" title="{Math.round(box.w)}%"></span></span>
      </span>
      <label><input type="number" min="5" max="100" value={Math.round(box.w)} aria-label="Size, % of the frame's width" onchange={(e) => onPlace(at, sized(number(e)))} />%</label>
    </span>
  </div>
  <div class="col">
    <span class="head">Arrange</span>
    <span class="layouts" role="group" aria-label="Layouts">
      {#each layouts as l (l.name)}
        <button class="layout" class:on={on === l.name} aria-pressed={on === l.name} title={l.name} aria-label={l.name} onclick={() => onLayout(l)}>{@render frame(l.cells, true)}</button>
      {/each}
      {#each saved as l (l.id)}
        <span class="kept">
          <button class="layout saved" class:on={on === l.id} aria-pressed={on === l.id} title="{l.name} (saved; right-click to delete)" aria-label="{l.name}, saved"
            onclick={() => onLayout(l)} {@attach acts(() => [{ name: 'Use this layout', run: () => onLayout(l) }, { name: 'Delete', run: () => onForget(l), danger: true }])}>{@render frame(l.cells, true)}</button>
          <button class="forget" aria-label="Delete {l.name}" title="Delete {l.name}" onclick={() => onForget(l)}><Icon of={IcX} size={10} /></button>
        </span>
      {/each}
      {#if naming === null}
        <button class="save" disabled={!hand.some(Boolean)} title={hand.some(Boolean) ? 'Save these places as a layout for everyone in the folder' : 'Place one by hand first'}
          onclick={() => (naming = `My layout ${savedCount + 1}`)}>+ Save layout</button>
      {:else}
        <!-- svelte-ignore a11y_autofocus -->
        <input class="naming" bind:value={naming} aria-label="The layout’s name" autofocus onkeydown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { e.stopPropagation(); naming = null; } }} />
        <button class="save" onclick={save}>Save</button>
      {/if}
    </span>
    {@render order()}
  </div>
</div>

<style>
  /* Arrangement B (Kiva's pick, 16:40Z): fixed columns, so Where and Size never move. */
  .cols { display: grid; grid-template-columns: 330px 250px minmax(0, 1fr); align-items: start; }
  .col { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 0 14px; }
  .col:first-child { padding-left: 0; }
  .col + .col { border-left: 1px solid var(--line); }
  .head { font-size: var(--text-xs); font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.05em; }
  .row { display: flex; align-items: center; gap: 6px; font-size: var(--text-s); }
  .label { font-size: var(--text-xs); color: var(--muted); }
  .title { display: flex; align-items: center; gap: 8px; }
  .tabs { display: inline-flex; gap: 3px; }
  .tab { width: 24px; height: 24px; padding: 0; border: 1px solid var(--place); border-radius: var(--radius-s); background: var(--white); color: var(--place); font-size: var(--text-xs); font-weight: 700; }
  .tab.on, .tab.lit { background: var(--place); color: var(--on-dark); }
  .name { flex: none; width: 200px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: var(--text-s); font-weight: 600; }
  .word { flex: none; width: 96px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-weight: 600; }
  .word.hand { color: var(--flag); }
  label { display: inline-flex; align-items: center; gap: 2px; }
  input[type='number'] { width: 48px; height: 24px; padding: 0 4px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; }
  /* The frame in small: each place's box, numbered and in its colour; the picked one yellow (`--spot`). */
  .frame { position: relative; flex: none; width: 50px; height: 32px; overflow: hidden; border-radius: var(--radius-s); background: var(--ink-2); }
  .frame.upright { width: 24px; height: 40px; }
  .frame.small { width: 40px; height: 24px; }
  .frame.small.upright { width: 18px; height: 30px; }
  .cell { position: absolute; box-sizing: border-box; display: flex; align-items: center; justify-content: center; padding: 0; border: 1px solid var(--ink-2); border-radius: var(--radius-s);
    background: color-mix(in srgb, var(--place) 75%, transparent); color: var(--on-dark); font-size: var(--text-xs); font-weight: 700; line-height: 1; }
  .cell.at { background: var(--spot); color: var(--ink); }
  .cell.lit { outline: 2px solid var(--white); outline-offset: -2px; }
  .sizes { position: relative; padding-bottom: 8px; }
  .segs { display: flex; overflow: hidden; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); }
  .segs button { width: 36px; height: 24px; padding: 0; border: 0; background: none; font-size: var(--text-xs); font-weight: 600; }
  .segs button.on { background: var(--accent); color: var(--on-dark); }
  .track { position: absolute; left: 0; right: 0; bottom: 2px; height: 2px; border-radius: var(--radius-s); background: var(--line); }
  .mark { position: absolute; top: -3px; width: 8px; height: 8px; margin-left: -4px; border-radius: var(--round); background: var(--accent); }
  .layouts { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .layout { display: inline-flex; padding: 3px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); }
  .layout.on { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
  .layout.saved { border-style: dashed; }
  .kept { position: relative; display: inline-flex; }
  .forget { position: absolute; top: -6px; right: -6px; display: flex; align-items: center; justify-content: center; width: 16px; height: 16px; padding: 0; border: 1px solid var(--line-strong);
    border-radius: var(--round); background: var(--white); color: var(--muted); }
  .forget:hover { color: var(--danger); }
  .save { height: 32px; padding: 0 10px; border: 1px dashed var(--line-strong); border-radius: var(--radius-m); background: none; font-size: var(--text-s); }
  .save:disabled { opacity: 0.5; cursor: default; }
  .naming { width: 140px; height: 28px; padding: 0 6px; border: 1px solid var(--accent); border-radius: var(--radius-m); font: inherit; font-size: var(--text-s); }
</style>
