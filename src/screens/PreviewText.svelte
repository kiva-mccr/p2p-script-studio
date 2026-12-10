<script lang="ts">
  import type { Caption } from '../lib/caption';
  import { lock } from '../lib/lock.svelte';

  // Text over the timeline's preview (SB-23): Dialogue and On screen, each on or off, so both can show (SB-26); kept in
  // the script for everyone.
  let { caption, onCaption }: { caption: Caption; onCaption: (caption: Caption) => void } = $props();
  const choices: [keyof Caption, string][] = [['dialogue', 'Dialogue'], ['onScreen', 'On screen']];
</script>

<span class="segs" role="group" aria-label="Text on the preview" title="Text over the preview, the same for everyone in the script: the dialogue as subtitles, the on-screen text at the top">
  <span class="lab">Text</span>
  {#each choices as [key, label] (key)}
    <button disabled={lock.on} aria-pressed={caption[key]} class:on={caption[key]} onclick={() => onCaption({ ...caption, [key]: !caption[key] })}><span class="tick" aria-hidden="true">✓</span>{label}</button>
  {/each}
</span>

<style>
  .segs { display: inline-flex; gap: 2px; padding: 3px; border-radius: 10px; background: #e8e8e8; }
  .segs button { min-height: 28px; padding: 0 10px; border: 0; border-radius: 8px; background: none; font-size: 12px; font-weight: 500; }
  .segs button.on { background: #fff; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08); }
  .tick { display: none; margin-right: 4px; }
  .on .tick { display: inline; }
  .lab { align-self: center; padding: 0 4px 0 6px; font-size: 12px; color: var(--muted); }
</style>
