<script lang="ts" module>
  // The zone under the pointer (-1: none): the carriers (a strip in InsetStack, a picture in TimelinePanel) hold the
  // pointer, so the zone is looked up by the point.
  export const zoneAt = (x: number, y: number) => {
    const z = document.elementsFromPoint(x, y).find((el) => el.hasAttribute('data-swap-zone'));
    return z ? Number(z.getAttribute('data-swap-zone')) : -1;
  };
</script>

<script lang="ts">
  // Drag between (AS-31b, Kiva's pick 2026-12-16: Use as and drag): while a clip is carried (a clip on top's strip, or
  // a picture from the row's panel), its row's block shows a zone for each thing it can become, the same ways as its
  // Use as menu (lib/swap.ts). Both are carried by the pointer, like every drag on the timeline, and let go over one
  // (`zoneAt`). See SwapZones.md.
  import type { Way } from '../lib/swap';

  // left, width: the block's, in % of the tracks. at: the zone under the pointer (-1: none).
  let { ways, left, width, at = -1 }: { ways: Way[]; left: number; width: number; at?: number } = $props();
</script>

<div class="zones" style:left="{left}%" style:width="{width}%" role="group" aria-label="Drop to use it as">
  {#each ways as w, i (i)}
    <div class="zone" class:on={at === i} data-swap-zone={i} role="region" aria-label={w.name}>{w.name}</div>
  {/each}
</div>

<style>
  .zones { position: absolute; top: 2px; bottom: 2px; z-index: 6; display: flex; gap: 4px; padding: 0 2px; box-sizing: border-box; }
  .zone { flex: 1 1 0; min-width: 0; display: flex; align-items: center; justify-content: center; padding: 0 6px; box-sizing: border-box; border: 2px dashed var(--accent);
    border-radius: var(--radius-m); background: var(--ground); color: var(--accent-dark); font-size: var(--text-xs); font-weight: 600; text-align: center; overflow: hidden; }
  .zone.on { background: var(--accent-tint-strong); border-style: solid; }
</style>
