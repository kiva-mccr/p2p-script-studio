<script lang="ts">
  // The boxes over the big preview that can be grabbed (clip unification step 7, AS-23, Kiva's picks 2026-12-16
  // 15:50-16:10Z): each clip on top on show, and each place of the collage row picked. A press and drag moves a box; a
  // click without moving picks it (its panel opens) and shows its handles: four corners, each sizing from the opposite
  // corner, and a dot in the middle sizing around the middle (right or down grows it, left or up shrinks it). A click
  // on the picture away from every box lets it go. Boxes snap while dragged (lib/boxsnap.ts), a yellow line showing
  // where; Alt moves exactly. A collage place carries its number and colour ("1 · river.mp4"); pointing at it lights the
  // same place in the panel. See PreviewBoxes.md.
  import { roundAround, snapMove, snapSize, type Grab, type Guide } from '../lib/boxsnap';
  import { freeBox, type FreeBox } from '../lib/timeline';
  import { sameBox } from '../lib/spots';
  import { acts } from '../lib/acts';

  let { items, picked, live = $bindable(null), onPick, onPlace, onHover }: {
    items: Grab[]; picked: string; live?: { key: string; box: FreeBox } | null;
    onPick: (key: string) => void; onPlace: (key: string, box: FreeBox) => void; onHover?: (key: string) => void;
  } = $props();

  type Handle = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'mid';
  let held: { key: string; how: Handle; from: FreeBox; x: number; y: number; w: number; h: number; moved: boolean } | null = null;
  let guides = $state<Guide[]>([]);
  let layer = $state<HTMLElement>();

  function press(e: PointerEvent, g: Grab, how: Handle) {
    if (e.button !== 0 || !layer) return;
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const r = layer.getBoundingClientRect();
    held = { key: g.key, how, from: g.box, x: e.clientX, y: e.clientY, w: r.width, h: r.height, moved: false };
  }
  function drag(e: PointerEvent) {
    const h = held;
    if (!h) return;
    if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 3) return;
    h.moved = true;
    const dx = ((e.clientX - h.x) / h.w) * 100, dy = ((e.clientY - h.y) / h.h) * 100, f = h.from;
    const others = items.filter((g) => g.key !== h.key).map((g) => g.box);
    let next: { box: FreeBox; guides: Guide[] };
    if (h.how === 'move') next = snapMove({ ...f, x: f.x + dx, y: f.y + dy }, others, e.altKey);
    else if (h.how === 'mid') next = snapSize(Math.max(5, f.w + dx + dy), { x: f.x + f.w / 2, y: f.y + f.w / 2 }, 0, 0, others, e.altKey);
    else {
      // The corner held goes with the pointer; the opposite one stays.
      const sx = h.how.endsWith('e') ? 1 : -1, sy = h.how.startsWith('s') ? 1 : -1;
      const fixed = { x: sx > 0 ? f.x : f.x + f.w, y: sy > 0 ? f.y : f.y + f.w };
      const px = (sx > 0 ? f.x + f.w : f.x) + dx, py = (sy > 0 ? f.y + f.w : f.y) + dy;
      // Never past the frame's edge from the corner kept still, or freeBox would move that corner (fresh-eyes review).
      const room = Math.min(sx > 0 ? 100 - fixed.x : fixed.x, sy > 0 ? 100 - fixed.y : fixed.y);
      next = snapSize(Math.min(room, Math.max(5, (px - fixed.x) * sx, (py - fixed.y) * sy)), fixed, sx, sy, others, e.altKey);
      if (next.box.w > room) next = { box: { ...next.box, w: room, x: sx > 0 ? fixed.x : fixed.x - room, y: sy > 0 ? fixed.y : fixed.y - room }, guides: [] };
    }
    guides = next.guides;
    // Unrounded while dragging, so the box follows the pointer smoothly; rounded on letting go.
    live = { key: h.key, box: freeBox(next.box.x, next.box.y, next.box.w, true) };
  }
  function letGo() {
    const h = held, l = live;
    held = null;
    guides = [];
    live = null;
    if (!h) return;
    if (!h.moved) return onPick(h.key);
    if (!l) return;
    const r = h.how === 'mid' ? roundAround(l.box) : l.box, box = freeBox(r.x, r.y, r.w);
    if (!sameBox(box, h.from)) onPlace(h.key, box); // `from` may be unrounded (a third): never a change by rounding
  }
  const cancel = () => ((held = null), (guides = []), (live = null));
  // Gone mid-drag (Space plays, and the boxes go): the picture must not stay drawn at the half-dragged box.
  $effect(() => cancel);
  const CORNERS: Handle[] = ['nw', 'ne', 'sw', 'se'];
  const NAMES: Record<string, string> = { nw: 'top left', ne: 'top right', sw: 'bottom left', se: 'bottom right' };
</script>

<!-- A click on the picture away from the boxes lets the picked one go (only while one is picked, so otherwise the
     picture is left alone). -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="boxes" class:holding={!!picked} bind:this={layer} data-stack-keeps onclick={(e) => e.target === layer && onPick('')}>
  {#each items as g (g.key)}
    {@const b = live?.key === g.key ? live.box : g.box}
    {@const on = picked === g.key}
    <span class="grab" class:on class:lit={g.lit} class:place={!!g.colour} style:--place={g.colour} data-grab={g.key}
      style:left="{b.x}%" style:top="{b.y}%" style:width="{b.w}%" style:height="{b.w}%" title="{g.label}: drag to move, click to pick (Alt: no snapping)"
      onpointerdown={(e) => press(e, g, 'move')} onpointermove={drag} onpointerup={letGo} onpointercancel={cancel} onlostpointercapture={() => held && cancel()}
      onpointerenter={() => onHover?.(g.key)} onpointerleave={() => onHover?.('')} {@attach acts(() => g.acts?.() ?? [])}>
      {#if g.colour}<span class="label" data-hide>{g.label}</span>{/if}
      {#if on}
        {#each CORNERS as c (c)}
          <span class="handle {c}" title="Drag to size from the {NAMES[c]} corner" data-handle={c}
            onpointerdown={(e) => press(e, g, c)} onpointermove={drag} onpointerup={letGo} onpointercancel={cancel} onlostpointercapture={() => held && cancel()}></span>
        {/each}
        <span class="handle mid" title="Drag to size around the middle: right or down grows it" data-handle="mid"
          onpointerdown={(e) => press(e, g, 'mid')} onpointermove={drag} onpointerup={letGo} onpointercancel={cancel} onlostpointercapture={() => held && cancel()}></span>
      {/if}
    </span>
  {/each}
  {#each guides as l, i (i)}
    <span class="guide {l.axis}" style:left={l.axis === 'x' ? `${l.at}%` : null} style:top={l.axis === 'y' ? `${l.at}%` : null}></span>
  {/each}
</div>

<style>
  .boxes { position: absolute; inset: 0; pointer-events: none; }
  .boxes.holding { pointer-events: auto; }
  .grab { position: absolute; box-sizing: border-box; border: 1px dashed var(--white-a92); pointer-events: auto; cursor: move; touch-action: none; }
  .grab.place { border: 2px solid var(--place); }
  .grab.lit { box-shadow: inset 0 0 0 3px var(--place, var(--white)); }
  .grab.on { border: 2px solid var(--spot); }
  .label { position: absolute; left: 0; top: 0; max-width: 100%; overflow: hidden; padding: 1px 5px; border-radius: 0 0 var(--radius-s) 0; background: var(--place); color: var(--on-dark);
    font-size: var(--text-xs); font-weight: 600; white-space: nowrap; text-overflow: ellipsis; pointer-events: none; }
  .handle { position: absolute; width: 10px; height: 10px; box-sizing: border-box; border: 2px solid var(--ink); border-radius: var(--radius-s); background: var(--spot); }
  .nw { left: -6px; top: -6px; cursor: nwse-resize; }
  .se { right: -6px; bottom: -6px; cursor: nwse-resize; }
  .ne { right: -6px; top: -6px; cursor: nesw-resize; }
  .sw { left: -6px; bottom: -6px; cursor: nesw-resize; }
  .mid { left: calc(50% - 6px); top: calc(50% - 6px); width: 12px; height: 12px; border-radius: var(--round); cursor: se-resize; }
  .guide { position: absolute; background: var(--spot); pointer-events: none; }
  .guide.x { top: 0; bottom: 0; width: 1px; }
  .guide.y { left: 0; right: 0; height: 1px; }
</style>
