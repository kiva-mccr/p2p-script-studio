<script lang="ts">
  import type { Caption } from '../lib/caption';

  // Text over the timeline's preview (SB-23): Off / Dialogue / On screen, kept in the script for everyone.
  let { caption, onCaption }: { caption: Caption; onCaption: (caption: Caption) => void } = $props();
  const choices: [Caption, string][] = [['off', 'Off'], ['dialogue', 'Dialogue'], ['onscreen', 'On screen']];
</script>

<span class="segs" role="group" aria-label="Text on the preview" title="Text over the preview while playing, the same for everyone in the script">
  <span class="lab">Text</span>
  {#each choices as [value, label] (value)}
    <button aria-pressed={caption === value} class:on={caption === value} onclick={() => caption !== value && onCaption(value)}>{label}</button>
  {/each}
</span>

<style>
  .segs { display: inline-flex; gap: 2px; padding: 3px; border-radius: 10px; background: #e8e8e8; }
  .segs button { min-height: 28px; padding: 0 10px; border: 0; border-radius: 8px; background: none; font-size: 12px; font-weight: 500; }
  .segs button.on { background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
  .lab { align-self: center; padding: 0 4px 0 6px; font-size: 12px; color: var(--muted); }
</style>
