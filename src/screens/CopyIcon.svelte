<script lang="ts">
  import Icon from './Icon.svelte';
  import IcCopy from '@lucide/svelte/icons/copy';
  import IcCheck from '@lucide/svelte/icons/check';
  // The small copy icon, or a tick once copied (AP-41's look): drawn by CopyDetails and in Contact's boxes. Lucide's (UI-7).
  let { done = false }: { done?: boolean } = $props();
</script>

<Icon of={done ? IcCheck : IcCopy} size={14} />
