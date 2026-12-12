<script lang="ts">
  // Any colour (ME-1): svelte-awesome-color-picker (the user's pick, 2026-12-12), shown in the page under the set
  // colours. Its own file, fetched when Any colour is first pressed, so the site's start never carries it.
  import ColorPicker from 'svelte-awesome-color-picker';

  let { hex, onPick }: { hex: string; onPick: (hex: string) => void } = $props();
</script>

<div class="picker">
  <ColorPicker {hex} label="" isDialog={false} isAlpha={false} textInputModes={['hex']} onInput={(c) => c.hex && onPick(c.hex.slice(0, 7).toLowerCase())} />
</div>

<style>
  /* The library's look, in the site's tokens. */
  .picker { --cp-bg-color: var(--ground); --cp-border-color: var(--line); --cp-text-color: var(--ink); --cp-input-color: var(--tray);
    --cp-button-hover-color: var(--line); --focus-color: var(--accent); margin-top: 12px; }
</style>
