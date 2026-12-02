<script lang="ts">
  // ▶ or ❚❚ (AU-13): the one drawing of play and pause everywhere, showing what a click will do. Takes the text's colour.
  let { pause = false, size = 10 }: { pause?: boolean; size?: number } = $props();
</script>

<svg class="play-icon" viewBox="0 0 14 14" width={size} height={size} aria-hidden="true" fill="currentColor">
  {#if pause}<rect x="2" y="1" width="3.5" height="12" /><rect x="8.5" y="1" width="3.5" height="12" />
  {:else}<path d="M3 1 L12.5 7 L3 13 Z" />{/if}
</svg>

<style>
  .play-icon { flex: none; }
</style>
