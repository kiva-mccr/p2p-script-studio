<script lang="ts">
  import Icon from './Icon.svelte';
  import IcCheck from '@lucide/svelte/icons/check';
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
    <button disabled={lock.on} aria-pressed={caption[key]} class:on={caption[key]} onclick={() => onCaption({ ...caption, [key]: !caption[key] })}><span class="tick"><Icon of={IcCheck} /></span>{label}</button>
  {/each}
</span>

<style>
  .segs { display: inline-flex; gap: 2px; padding: 3px; border-radius: var(--radius-xl); background: var(--line); }
  .segs button { min-height: 28px; padding: 0 10px; border: 0; border-radius: var(--radius-l); background: none; font-size: var(--text-s); font-weight: 500; }
  .segs button.on { background: var(--white); box-shadow: var(--shadow-1); }
  .tick { display: none; margin-right: 4px; }
  .on .tick { display: inline; }
  .lab { align-self: center; padding: 0 4px 0 6px; font-size: var(--text-s); color: var(--muted); }
</style>
