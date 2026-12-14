<script lang="ts">
  // The pointer that shows where a helper's gesture starts (HP-8's intro, HP-9's tour cards): it glides to the middle
  // of the sign, taps twice and is gone after a moment. `onDone`: it has gone.
  let { x, y, onDone = () => {} }: { x: number; y: number; onDone?: () => void } = $props();
  let gone = $state(false);

  function glideIn(node: HTMLElement) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm) node.animate([{ transform: 'translate(120px, 90px)' }, { transform: 'none' }], { duration: 900, easing: 'ease-out' });
    const timer = setTimeout(() => ((gone = true), onDone()), 2400);
    return () => clearTimeout(timer);
  }
</script>

{#if !gone}
  <div class="pointer" aria-hidden="true" style:left="{x}px" style:top="{y}px" {@attach glideIn}>
    <svg viewBox="0 0 20 20" width="20" height="20"><path d="M3 2l12 7-5 1.5L8 16z" /></svg>
  </div>
{/if}

<style>
  .pointer { position: fixed; z-index: var(--z-helper); width: 20px; height: 20px; pointer-events: none; }
  .pointer path { fill: var(--ink); stroke: var(--ground); stroke-width: 1.2; }
  .pointer::after { content: ''; position: absolute; left: -9px; top: -9px; width: 22px; height: 22px; box-sizing: border-box; border: 2px solid var(--accent); border-radius: var(--round);
    opacity: 0; animation: tap 0.5s ease-out 0.9s 2; }
  @keyframes tap { from { opacity: 1; transform: scale(0.4); } to { opacity: 0; transform: scale(1.5); } }
  @media (prefers-reduced-motion: reduce) { .pointer::after { animation-delay: 0s; } }
</style>
