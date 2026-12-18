<script module lang="ts">
  import type { Clip } from '../lib/timeline';
  // The words for what a clip longer than its row does, one set for every place (unification step 1, Kiva's go
  // 2026-12-16): a row's clip (its panel and ClipBar's menu) and a clip on top (InsetPanel) say it alike.
  export const CLIP_NAME: Record<Clip, string> = { runs: 'Run on under the next row', waits: 'The row waits for it', stops: 'Stop at the row’s end' };
</script>

<script lang="ts">
  // The choice itself, as ready-made stitches in a row (SW-2: chips as a clip on top's end line); `ways`: the ones this
  // place offers, in its order (a clip on top can't make its row wait).
  let { value, ways, onChoose }: { value: Clip; ways: Clip[]; onChoose: (clip: Clip) => void } = $props();
</script>

<span class="segs" role="group" aria-label="When it is longer than its row">
  {#each ways as w (w)}
    <button aria-pressed={value === w} class:on={value === w} onclick={() => onChoose(w)}>{CLIP_NAME[w]}</button>
  {/each}
</span>

<style>
  .segs { display: inline-flex; flex-wrap: wrap; gap: 6px; }
  .segs button { flex: none; height: 28px; padding: 0 11px; border: 1px solid var(--line-strong); border-radius: var(--pill); background: var(--white); font-size: var(--text-s); }
  .segs button.on { border-color: var(--stitch); background: var(--stitch); color: var(--on-dark); font-weight: 600; }
</style>
