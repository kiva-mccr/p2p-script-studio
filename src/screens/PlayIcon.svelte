<script lang="ts">
  import Icon from './Icon.svelte';
  import IcPlay from '@lucide/svelte/icons/play';
  import IcPause from '@lucide/svelte/icons/pause';
  // ▶ or ❚❚ (AU-13): the one drawing of play and pause everywhere, showing what a click will do. Takes the text's colour.
  // Lucide's, filled (UI-7).
  let { pause = false, size = 10 }: { pause?: boolean; size?: number } = $props();
</script>

<Icon of={pause ? IcPause : IcPlay} {size} on class="play-icon" />
