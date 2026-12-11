<script lang="ts">
  import type { Snippet } from 'svelte';
  import { collageBoxes } from '../lib/collage';

  // A collage's places where they will be in the frame (Kiva, 2026-12-08): four in a 2×2 grid, else side by side
  // (stacked when upright). Drag one onto another to swap them; or focus one and press an arrow key to swap it with
  // its neighbour that way. A place holds one picture, or a few that take turns there (AS-12): it shows the first,
  // and the numbers of all of them. onSwap swaps two places, by their numbers from 0 (the panel writes the Files).
  let { places, upright, picture, onSwap }: { places: string[][]; upright: boolean; picture: Snippet<[string]>; onSwap: (a: number, b: number) => void } = $props();

  const boxes = $derived(collageBoxes(places.length, upright));
  // Each place's first picture's number in the row's line of pictures, from 1.
  const firsts = $derived(places.map((_, i) => places.slice(0, i).reduce((n, p) => n + p.length, 0) + 1));
  let dragging = $state(-1), over = $state(-1);
  let from = { x: 0, y: 0 }, moved = $state({ x: 0, y: 0 });

  // The spot under the pointer, looking past the dragged tile (it is under the pointer too).
  const spotAt = (x: number, y: number) =>
    Number(document.elementsFromPoint(x, y).map((el) => (el as HTMLElement).dataset?.spot).find((s) => s && Number(s) !== dragging) ?? -1);
  function down(e: PointerEvent, i: number) {
    if (e.button !== 0) return;
    dragging = i;
    over = -1;
    from = { x: e.clientX, y: e.clientY };
    moved = { x: 0, y: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function move(e: PointerEvent) {
    if (dragging < 0) return;
    moved = { x: e.clientX - from.x, y: e.clientY - from.y };
    over = spotAt(e.clientX, e.clientY);
  }
  function up() {
    if (dragging >= 0 && over >= 0) onSwap(dragging, over);
    dragging = over = -1;
  }
  // Arrow keys: the nearest place that way, by the boxes' centres.
  function key(e: KeyboardEvent, i: number) {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!way) return;
    e.preventDefault();
    const mid = (b: { x: number; y: number; w: number; h: number }) => [b.x + b.w / 2, b.y + b.h / 2];
    const [x, y] = mid(boxes[i]);
    let best = -1, near = Infinity;
    boxes.forEach((b, j) => {
      const [bx, by] = mid(b);
      const along = (bx - x) * way[0] + (by - y) * way[1];
      if (j === i || along <= 0.001) return;
      const d = Math.hypot(bx - x, by - y);
      if (d < near) (near = d), (best = j);
    });
    if (best < 0) return;
    const path = places[i][0];
    onSwap(i, best);
    requestAnimationFrame(() => (document.querySelector(`.arrange [data-first="${CSS.escape(path)}"]`) as HTMLElement | null)?.focus());
  }
  const names = (place: string[]) => place.map((path) => path.split('/').at(-1)).join(', then ');
</script>

<div class="arrange" class:upright role="group" aria-label="Arrange the collage">
  {#each places as place, i (place[0])}
    {@const b = boxes[i]}
    <button class="spot" class:dragging={dragging === i} class:over={over === i} data-spot={i} data-first={place[0]}
      style:left="{b.x * 100}%" style:top="{b.y * 100}%" style:width="{b.w * 100}%" style:height="{b.h * 100}%"
      style:transform={dragging === i ? `translate(${moved.x}px, ${moved.y}px)` : undefined}
      title="Drag onto another place to swap them" aria-label="Place {i + 1}: {names(place)}. Arrow keys swap it with its neighbour."
      onpointerdown={(e) => down(e, i)} onpointermove={move} onpointerup={up} onpointercancel={() => (dragging = over = -1)}
      onkeydown={(e) => key(e, i)}>
      <span class="pic">{@render picture(place[0])}</span><span class="no">{firsts[i]}{place.length > 1 ? `–${firsts[i] + place.length - 1}` : ''}</span>
    </button>
  {/each}
</div>

<style>
  .arrange { position: relative; width: 192px; aspect-ratio: 16 / 9; padding: 0; border-radius: var(--radius-m); background: var(--grey-50); flex: none; }
  .arrange.upright { width: 72px; aspect-ratio: 9 / 16; }
  .spot { position: absolute; box-sizing: border-box; padding: 2px; border: 0; background: none; cursor: grab; touch-action: none; }
  .spot:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
  .spot.dragging { z-index: 2; cursor: grabbing; opacity: 0.85; }
  .spot.over .pic { outline: 2px solid var(--accent); outline-offset: -2px; }
  .pic { display: flex; width: 100%; height: 100%; overflow: hidden; border-radius: var(--radius-xs); background: var(--grey-46); pointer-events: none; }
  /* The picture comes from Timeline's snippet with its styles: only its size is set here. */
  .pic :global(img), .pic :global(.vid), .pic :global(.still), .pic :global(.gap) { width: 100%; height: 100%; object-fit: cover; max-width: none; margin: 0; }
  .pic :global(.still img) { width: 100%; }
  .pic :global(.vid) { font-size: var(--text-3xs); }
  .no { position: absolute; left: 4px; top: 4px; min-width: 14px; height: 14px; padding: 0 3px; box-sizing: border-box; border-radius: var(--radius-m-plus); background: var(--accent); color: var(--white); font-size: var(--text-3xs); font-weight: 600; display: inline-flex; align-items: center; justify-content: center; pointer-events: none; }
</style>
