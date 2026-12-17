<script lang="ts" module>
  // The three ways the timeline is shown (TL-1, Kiva's picks 2026-12-17): the drawer at the foot of the script, the
  // whole window with the preview beside the tracks, and the whole window with a big preview above them.
  export type Layout = 'drawer' | 'full' | 'big';
  export const LAYOUTS: [Layout, string][] = [['drawer', 'Drawer'], ['full', 'Full'], ['big', 'Big preview']];
  /** The next layout, for the ` key: Drawer → Full → Big preview → Drawer. */
  export const nextLayout = (now: Layout): Layout => LAYOUTS[(LAYOUTS.findIndex(([l]) => l === now) + 1) % LAYOUTS.length][0];
</script>

<script lang="ts">
  // The switch in the timeline's bar, left of View (Kiva's pick A, "Three-way switch in bar"): one click to any layout,
  // and the one in use always shows. Plain buttons with aria-pressed, as KindChips (Bits UI loads only with a menu).
  let { value, onPick }: { value: Layout; onPick: (to: Layout) => void } = $props();
</script>

<span class="layouts" role="group" aria-label="Timeline layout" title="Timeline layout · ` steps through them · Esc back to the drawer">
  {#each LAYOUTS as [l, label] (l)}
    <button aria-pressed={value === l} onclick={() => onPick(l)}>{label}</button>
  {/each}
</span>

<style>
  .layouts { flex: none; display: inline-flex; border: 1px solid var(--line-strong); border-radius: var(--radius-m); overflow: hidden; }
  button { flex: none; min-height: 32px; padding: 0 10px; border: 0; border-left: 1px solid var(--line-strong); background: var(--white); font: inherit; font-size: var(--text-m); color: var(--ink); white-space: nowrap; cursor: pointer; }
  button:first-child { border-left: 0; }
  button:hover { background: var(--ground); }
  button[aria-pressed='true'] { background: color-mix(in srgb, var(--accent) 12%, var(--white)); color: var(--accent); font-weight: 600; }
</style>
