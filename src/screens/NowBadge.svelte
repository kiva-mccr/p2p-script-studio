<script lang="ts">
  import type { InsetClip } from '../lib/timeline';

  // The "Now at the playhead" badge (AS-29, Kiva's pick): while the stack of clips on top is closed, on the ruler beside
  // the playhead's red dot (`at`, in % of the tracks), a chip for each clip on show there, front first (TimelineTracks).
  let { now, at, small, onPick, onPoint }: {
    now: InsetClip[]; at: number; small: Record<string, string>; onPick: (c: InsetClip) => void; onPoint: (c: InsetClip | null) => void;
  } = $props();
  const left = $derived(at > 80); // near the end: on the dot's left
</script>

<span class="now" style:left={left ? null : `calc(${at}% + 12px)`} style:right={left ? `calc(${100 - at}% + 12px)` : null} role="group" aria-label="Clips on top now">
  <span class="word">Now</span>
  {#each now as c (`${c.id}/${c.n}`)}
    {@const name = c.path.split('/').at(-1)}
    <button class="chip" aria-label="Pick {name}" title={name} onclick={() => onPick(c)} onpointerenter={() => onPoint(c)} onpointerleave={() => onPoint(null)}>
      {#if small[c.path]}<img src={small[c.path]} alt="" />{/if}
    </button>
  {/each}
</span>

<style>
  .now { position: absolute; top: -2px; z-index: 3; display: flex; align-items: center; gap: 3px; padding: 2px 4px; border-radius: var(--radius-m); background: color-mix(in srgb, var(--white) 92%, transparent); box-shadow: var(--mark-shadow); }
  .word { font-size: var(--text-xs); color: var(--muted); }
  .chip { flex: none; width: 24px; height: 14px; padding: 0; border: 1px solid var(--white); border-radius: var(--radius-s); background: var(--accent-line); overflow: hidden; }
  .chip img { width: 100%; height: 100%; object-fit: cover; display: block; }
</style>
