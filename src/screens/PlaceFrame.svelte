<script lang="ts">
  import { insetBox } from '../lib/collage';
  import { freeBox, type Corner, type FreeBox, type InsetSize } from '../lib/timeline';

  // AS-25 (Kiva, 2026-12-16: "common patterns but also custom placement"): the video's frame in small, with the picked
  // inset clip's box in it. Drag the box to put it anywhere, its corner to size it; it keeps the frame's shape. A drag
  // snaps to the frame's edges (the corners' margin) and its middle; Alt drags freely. Arrow keys move it one percent,
  // with Shift they size it. It changes nothing itself: `onBox` gets the new place on letting go.
  // AS-26 (direction C): in a row's "On top of the picture" section it is bigger (`big`), shows the row's own picture
  // behind (`back`), the picked clip's number, and the row's other places as quiet numbered outlines (`others`): a click
  // on one picks its clip (`onPick`). `hidden`: no clip picked, so no box to drag.
  let { corner, size, box, upright, still, number, big = false, back, others = [], hidden = false, onBox, onPick }: {
    corner: Corner; size: InsetSize; box?: FreeBox; upright: boolean; still?: string; number?: number; big?: boolean; back?: string; hidden?: boolean;
    others?: { key: string; n: number; box: FreeBox; label: string }[]; onBox: (box: FreeBox) => void; onPick?: (key: string) => void;
  } = $props();

  const EDGE = 4; // the corners' margin, in percent (lib/collage.ts `INSET_EDGE`)
  const NEAR = 2;
  const rest = $derived.by(() => { const b = insetBox(corner, size, box); return { x: b.x * 100, y: b.y * 100, w: b.w * 100 }; });
  // A drag: of the box or its corner (`sizing`), how far the pointer has gone in percents of the frame, Alt held.
  let held = $state<{ sizing: boolean; x: number; y: number; w: number; h: number; dx: number; dy: number; free: boolean } | null>(null);
  const snap = (n: number, w: number, free: boolean) => (free ? n : [EDGE, 50 - w / 2, 100 - EDGE - w].find((p) => Math.abs(p - n) <= NEAR) ?? n);
  const now = $derived.by(() => {
    if (!held) return freeBox(rest.x, rest.y, rest.w);
    if (held.sizing) return freeBox(rest.x, rest.y, Math.min(rest.w + held.dx, 100 - rest.x, 100 - rest.y));
    return freeBox(snap(rest.x + held.dx, rest.w, held.free), snap(rest.y + held.dy, rest.w, held.free), rest.w);
  });
  function press(e: PointerEvent, sizing: boolean) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const frame = (e.currentTarget as HTMLElement).closest('.frame')!.getBoundingClientRect();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    held = { sizing, x: e.clientX, y: e.clientY, w: frame.width, h: frame.height, dx: 0, dy: 0, free: e.altKey };
  }
  const drag = (e: PointerEvent) => held && ((held.dx = ((e.clientX - held.x) / held.w) * 100), (held.dy = ((e.clientY - held.y) / held.h) * 100), (held.free = e.altKey));
  function letGo() {
    const to = now, moved = held && (Math.abs(held.dx) >= 1 || Math.abs(held.dy) >= 1);
    held = null;
    if (moved) onBox(to);
  }
  function key(e: KeyboardEvent) {
    const by = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[e.key];
    if (!by) return;
    e.preventDefault();
    onBox(e.shiftKey ? freeBox(now.x, now.y, now.w + by[0] - by[1]) : freeBox(now.x + by[0], now.y + by[1], now.w));
  }
</script>

<div class="frame" class:upright class:big role="group" aria-label="Where it plays in the picture">
  {#if back}<img class="back" src={back} alt="" />{/if}
  {#each others as o (o.key)}
    <button class="other" data-place-other={o.n} style:left="{o.box.x}%" style:top="{o.box.y}%" style:width="{o.box.w}%" style:height="{o.box.w}%"
      aria-label="Pick {o.label}" onclick={() => onPick?.(o.key)}><span class="num">{o.n}</span></button>
  {/each}
  {#if !hidden}
    <button class="box" class:held={!!held} data-place-box style:left="{now.x}%" style:top="{now.y}%" style:width="{now.w}%" style:height="{now.w}%"
      aria-label="Its place: {now.x}% across, {now.y}% down, {now.w}% wide. Drag to move it, its corner to size it"
      onpointerdown={(e) => press(e, false)} onpointermove={drag} onpointerup={letGo} onpointercancel={() => (held = null)} onkeydown={key}>
      {#if still}<img src={still} alt="" />{/if}
      {#if number}<span class="num">{number}</span>{/if}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <span class="size" title="Drag to size" onpointerdown={(e) => press(e, true)} onpointermove={drag} onpointerup={letGo} onpointercancel={() => (held = null)}></span>
    </button>
  {/if}
</div>

<style>
  .frame { position: relative; flex: none; width: 160px; aspect-ratio: 16 / 9; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--line); overflow: hidden; touch-action: none; }
  .frame.upright { width: 72px; aspect-ratio: 9 / 16; }
  .frame.big { width: 288px; }
  .frame.big.upright { width: 108px; }
  .back { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
  .other { position: absolute; box-sizing: border-box; min-height: 0; padding: 0; border: 1.5px dashed var(--white); border-radius: var(--radius-s); background: var(--black-a30); cursor: pointer; }
  .other:hover { border-style: solid; }
  .num { position: absolute; left: 2px; top: 2px; padding: 0 4px; border-radius: var(--radius-s); background: var(--ink); color: var(--on-dark); font-size: var(--text-xs); font-weight: 600; line-height: 1.4; pointer-events: none; }
  .box { position: absolute; box-sizing: border-box; min-height: 0; padding: 0; border: 2px solid var(--accent); border-radius: var(--radius-s); background: var(--accent-tint); overflow: hidden; cursor: grab; touch-action: none; z-index: 1; }
  .box.held { cursor: grabbing; }
  .box img { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
  .size { position: absolute; right: 0; bottom: 0; width: 12px; height: 12px; border-top-left-radius: var(--radius-s); background: var(--accent); cursor: nwse-resize; }
</style>
