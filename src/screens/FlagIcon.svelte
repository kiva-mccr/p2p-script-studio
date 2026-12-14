<script lang="ts">
  import Icon from './Icon.svelte';
  import IcFlag from '@lucide/svelte/icons/flag';
  // A flag (AP-9): filled when the row is flagged, an outline when not. Takes the text's colour. Lucide's (UI-7).
  let { filled = true, size = 14 }: { filled?: boolean; size?: number } = $props();
</script>

<Icon of={IcFlag} {size} on={filled} />
