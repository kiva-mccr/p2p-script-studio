<script lang="ts">
  // A place's size (clip unification, Kiva's picks 2026-12-16 15:51-16:13Z): S M L Full (a quarter, a third, half, the
  // whole frame's width) with a marker that always shows where the size sits along them, and the size as a number.
  // The same for a collage place (CollagePlaces) and a clip on top (InsetPanel). It keeps nothing: `onSize` says the
  // width asked for, in % of the frame. See PlaceSize.md.
  import { SIZES } from '../lib/spots';
  let { w, onSize }: { w: number; onSize: (w: number) => void } = $props();

  // The marker: where the size sits along the four buttons (their middles), 5 % at the start.
  function marker(w: number) {
    const stops: [number, number][] = [[5, 0], [25, 12.5], [33, 37.5], [50, 62.5], [100, 87.5]];
    const k = stops.findIndex(([v]) => w <= v);
    if (k <= 0) return 0;
    const [v0, p0] = stops[k - 1], [v1, p1] = stops[k];
    return p0 + ((w - v0) / (v1 - v0)) * (p1 - p0);
  }
  const number = (e: Event) => Number((e.currentTarget as HTMLInputElement).value);
</script>

<span class="row">
  <span class="sizes">
    <span class="segs" role="group" aria-label="Size">
      {#each SIZES as [size, word] (word)}
        <button class:on={Math.abs(w - size) < 0.5} aria-pressed={Math.abs(w - size) < 0.5} title="{size}% of the frame's width" onclick={() => onSize(size)}>{word}</button>
      {/each}
    </span>
    <span class="track"><span class="mark" style:left="{marker(w)}%" title="{Math.round(w)}%"></span></span>
  </span>
  <label><input type="number" min="5" max="100" value={Math.round(w)} aria-label="Size, % of the frame's width" onchange={(e) => onSize(number(e))} />%</label>
</span>

<style>
  .row { display: flex; align-items: center; gap: 6px; font-size: var(--text-s); }
  label { display: inline-flex; align-items: center; gap: 2px; }
  input { width: 48px; height: 24px; padding: 0 4px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; }
  .sizes { position: relative; padding-bottom: 8px; }
  .segs { display: flex; overflow: hidden; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); }
  .segs button { width: 36px; height: 24px; padding: 0; border: 0; background: none; font-size: var(--text-xs); font-weight: 600; }
  .segs button.on { background: var(--accent); color: var(--on-dark); }
  .track { position: absolute; left: 0; right: 0; bottom: 2px; height: 2px; border-radius: var(--radius-s); background: var(--line); }
  .mark { position: absolute; top: -3px; width: 8px; height: 8px; margin-left: -4px; border-radius: var(--round); background: var(--accent); }
</style>
