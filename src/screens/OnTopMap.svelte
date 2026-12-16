<script lang="ts">
  import { insetBox } from '../lib/collage';
  import type { OnTopPlace } from '../lib/ontop';

  // AS-26 (Kiva, 2026-12-16, direction C): the small map at a row's tile's top right: the frame in tiny, with a block for
  // each place its clips on top use. It sits inside the tile's button, so a click on it picks the row as the tile does.
  // It sits under the tile's "Sequence · n" or "Collage" label, and under the ⋯ that shows on hover (ActMenu.svelte).
  let { places, upright }: { places: OnTopPlace[]; upright: boolean } = $props();
</script>

<span class="map" class:upright aria-hidden="true" data-map>
  {#each places as p (p.key)}
    {@const c = p.clips[0]}
    {@const b = insetBox(c.corner, c.size, c.box)}
    <span class="pip" data-pip style:left="{b.x * 100}%" style:top="{b.y * 100}%" style:width="{b.w * 100}%" style:height="{b.h * 100}%"></span>
  {/each}
</span>

<style>
  .map { position: absolute; right: 4px; top: 30px; z-index: 4; width: 44px; height: 25px; box-sizing: border-box; border: 1.5px solid var(--white); border-radius: var(--radius-s); background: var(--ink-a55); overflow: hidden; }
  .map.upright { width: 16px; height: 28px; }
  .pip { position: absolute; box-sizing: border-box; background: var(--accent-line); box-shadow: 0 0 0 1px var(--accent); }
</style>
