<script module lang="ts">
  import type { Clip } from '../lib/timeline';
  // The words for what a clip longer than its row does, one set for every place (unification step 1, Kiva's go
  // 2026-12-16): a row's clip (its panel and ClipBar's menu) and a clip on top (InsetPanel) say it alike.
  export const CLIP_NAME: Record<Clip, string> = { runs: 'Run on under the next row', waits: 'The row waits for it', stops: 'Stop at the row’s end' };
</script>

<script lang="ts">
  // The choice itself, as buttons in a row; `ways`: the ones this place offers (a clip on top can't make its row wait).
  let { value, ways, onChoose }: { value: Clip; ways: Clip[]; onChoose: (clip: Clip) => void } = $props();
</script>

<span class="segs" role="group" aria-label="When it is longer than its row">
  {#each ways as w (w)}
    <button aria-pressed={value === w} class:on={value === w} onclick={() => onChoose(w)}>{CLIP_NAME[w]}</button>
  {/each}
</span>

<style>
  .segs { display: inline-flex; flex-wrap: wrap; gap: 2px; padding: 3px; border-radius: var(--radius-xl); background: var(--line); }
  .segs button { min-height: 34px; padding: 0 12px; border: 0; border-radius: var(--radius-l); background: none; font-size: var(--text-m); font-weight: 500; }
  .segs button.on { background: var(--white); box-shadow: var(--shadow-1); }
</style>
