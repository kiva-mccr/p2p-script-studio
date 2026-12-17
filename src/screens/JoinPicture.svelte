<script lang="ts">
  // The working picture of the `join` helper in Settings › Help and helpers (AR-7d, mock-up
  // https://claude.ai/artifact/6Y2RReU2NkQMrcwL9pF9i5): four made-up versions on a line, the filled one (the base) to
  // carry onto another, with the helper's signs (`on`) or without. The filled dot lands where it is dropped, so it can
  // go back and forth. Nothing here touches a script. See HelperSettings.md and HistoryTree.md.
  let { on }: { on: boolean } = $props();

  const DOTS = [10, 36, 62, 88]; // % across
  const START = $derived(on
    ? 'Rest on the filled dot: it grows to show you can pick it up. Then drag it onto another.'
    : 'Press on the filled dot and drag it onto another. A yellow ring follows; nothing says so first.');
  let base = $state(2);
  let drag = $state<{ x: number; y: number; over: number } | null>(null);
  let said = $state('');
  let box = $state<HTMLElement>();

  function press(e: PointerEvent, k: number) {
    if (k !== base || e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    move(e);
  }
  function move(e: PointerEvent) {
    if (!box || (!drag && e.type === 'pointermove')) return;
    const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const over = DOTS.findIndex((p, k) => k !== base && Math.abs(x - (p / 100) * r.width) < 14 && Math.abs(y - CY) < 18);
    drag = { x, y, over };
  }
  function drop() {
    if (!drag) return;
    const to = drag.over;
    drag = null;
    if (to < 0) return void (said = 'Let go on another dot to join.');
    base = to;
    said = `Joined at v${to + 1}. The filled dot is there now: drag it again, to any dot.`;
  }
  const CY = 46; // the line's height in the picture
</script>

<div class="hist" class:signs={on} class:dragging={drag} bind:this={box} role="presentation">
  <span class="ln"></span>
  {#if drag && on}
    <svg aria-hidden="true"><line x1="{DOTS[base]}%" y1={CY} x2={drag.x} y2={drag.y} stroke="currentColor" stroke-width="2" stroke-dasharray="4 4" /></svg>
  {/if}
  {#each DOTS as p, k (k)}
    <button class="dot" class:base={k === base} class:over={drag?.over === k} class:target={on && drag && k !== base} style:left="{p}%"
      aria-label="v{k + 1}{k === base ? ', the filled dot' : ''}" tabindex="-1"
      onpointerdown={(e) => press(e, k)} onpointermove={move} onpointerup={drop} onpointercancel={() => (drag = null)}></button>
    {#if k === base && on && !drag}<span class="note" style:left="{p}%">Drag the ring to go to a save</span>{/if}
    <span class="lbl" style:left="{p}%">v{k + 1}</span>
  {/each}
  {#if drag}<span class="carried" style:left="{drag.x}px" style:top="{drag.y}px"></span>{/if}
</div>
<span class="say help" aria-live="polite">{said || START}</span>

<style>
  /* The look is History's timeline (HistoryTree.svelte), a size down. */
  .hist { position: relative; align-self: stretch; height: 84px; touch-action: none; color: var(--accent); }
  .ln { position: absolute; left: 10px; right: 10px; top: 45px; height: 2px; background: var(--line); }
  svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
  .dot { position: absolute; top: 37px; width: 18px; height: 18px; min-height: 0; margin-left: -9px; padding: 0; border: 2px solid currentColor; border-radius: var(--round);
    background: var(--ground); color: inherit; touch-action: none; }
  .dot.base { background: currentColor; }
  .signs .dot.base { cursor: grab; transition: transform 0.12s, box-shadow 0.12s; box-shadow: 0 0 0 3px color-mix(in srgb, currentColor 22%, transparent); }
  .signs:not(.dragging) .dot.base:hover { transform: scale(1.45); box-shadow: 0 0 0 4px color-mix(in srgb, currentColor 30%, transparent), 0 3px 8px color-mix(in srgb, var(--ink) 25%, transparent); }
  @media (prefers-reduced-motion: reduce) { .signs .dot.base { transition: none; } }
  .dot.target { box-shadow: 0 0 0 5px color-mix(in srgb, currentColor 30%, transparent); }
  .dot.over { box-shadow: 0 0 0 3px var(--ground), 0 0 0 5px currentColor, 0 0 0 10px var(--lit); }
  .dragging, .dragging .dot { cursor: grabbing; }
  .note { position: absolute; top: 6px; transform: translateX(-50%); white-space: nowrap; font-size: var(--text-s); color: var(--flag-mark); pointer-events: none; }
  .lbl { position: absolute; top: 62px; transform: translateX(-50%); font-size: var(--text-s); color: var(--muted); pointer-events: none; }
  .carried { position: absolute; width: 34px; height: 34px; margin: -17px 0 0 -17px; box-sizing: border-box; border: 5px solid var(--lit); border-radius: var(--round); pointer-events: none; }
  .say { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
</style>
