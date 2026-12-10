<script lang="ts">
  import { linePath, markFrom, PEN, ringWidth, type Mark, type Point } from '../lib/drawn';

  // Feedback's picture, to point at the spot (AP-78, Kiva's pick, 2026-12-10): a click puts a ring on it, a drag
  // draws. The marks are in the picture's own pixels; Feedback puts them on the picture it copies (lib/drawn.ts).
  let { src, marks = $bindable() }: { src: string; marks: Mark[] } = $props();

  let img = $state<HTMLImageElement>();
  let size = $state({ width: 0, height: 0 });
  let drawing = $state<Point[] | null>(null);
  let scale = $state(1); // the picture's pixels per screen pixel, measured at the press

  function at(e: PointerEvent): Point {
    const r = img!.getBoundingClientRect();
    return [(e.clientX - r.left) * scale, (e.clientY - r.top) * scale];
  }

  function down(e: PointerEvent) {
    if (e.button !== 0 || !img || !size.width) return;
    e.preventDefault();
    scale = size.width / img.getBoundingClientRect().width;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    drawing = [at(e)];
  }

  function move(e: PointerEvent) {
    if (drawing) drawing = [...drawing, at(e)];
  }

  function up() {
    if (!drawing) return;
    const mark = markFrom(drawing, scale);
    drawing = null;
    if (mark) marks = [...marks, mark];
  }
</script>

<div class="marked">
  <img bind:this={img} {src} alt="The part, outlined" draggable="false"
    onload={() => (size = { width: img!.naturalWidth, height: img!.naturalHeight })} />
  {#if size.width}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <svg viewBox="0 0 {size.width} {size.height}" aria-label="Marks on the picture" role="img" data-marks={marks.length}
      onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={() => (drawing = null)}>
      {#each marks as m, i (i)}
        {#if m.kind === 'ring'}<circle cx={m.at[0]} cy={m.at[1]} r={m.size} class="ring" stroke-width={ringWidth(m.size)} />
        {:else}<path d={linePath(m.points, m.size)} />{/if}
      {/each}
      {#if drawing && drawing.length > 1}<path d={linePath(drawing, PEN * scale)} />{/if}
    </svg>
  {/if}
</div>

<style>
  .marked { position: relative; display: block; line-height: 0; }
  img { display: block; max-width: 100%; max-height: 200px; user-select: none; }
  path { fill: var(--accent); }
  .ring { fill: none; stroke: var(--accent); }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; cursor: crosshair; touch-action: none; }
</style>
