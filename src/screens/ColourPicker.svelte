<script lang="ts">
  // Any colour (ME-1): svelte-awesome-color-picker (the user's pick, 2026-12-12), shown in the page under the set
  // colours. Its own file, fetched when Any colour is first pressed, so the site's start never carries it.
  import ColorPicker from 'svelte-awesome-color-picker';

  let { hex, onPick }: { hex: string; onPick: (hex: string) => void } = $props();

  // Only a whole colour is passed on ("#ffee00"; the library also takes one typed without its #, and tells the
  // colour it was given as it opens: that one is nobody's pick).
  function pick(told: string | null) {
    const colour = (told ?? '').toLowerCase().replace(/^(?!#)/, '#').slice(0, 7);
    if (/^#[0-9a-f]{6}$/.test(colour) && colour !== hex) onPick(colour);
  }
</script>

<div class="picker">
  <ColorPicker {hex} label="" isDialog={false} isAlpha={false} textInputModes={['hex']} onInput={(c) => pick(c.hex)} />
</div>

<style>
  /* The library's look, in the site's tokens. */
  .picker { --cp-bg-color: var(--ground); --cp-border-color: var(--line); --cp-text-color: var(--ink); --cp-input-color: var(--tray);
    --cp-button-hover-color: var(--line); --focus-color: var(--accent); margin-top: 12px; }
</style>
