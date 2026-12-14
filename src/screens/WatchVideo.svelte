<script lang="ts">
  import Icon from './Icon.svelte';
  import IcMonitor from '@lucide/svelte/icons/monitor';
  // Opens the published video (YT-1, icon C, Kiva's pick): a monitor on a stand showing a play mark, in a dark
  // rounded square in the thumbnail's top corner. No words on it and no site named; the link opens in a new tab.
  // `link` has been through `webLink` (http(s) only). The list places it (`.watch`).
  let { link, big = false }: { link: string; big?: boolean } = $props();
</script>

<a class="watch" class:big href={link} target="_blank" rel="noopener" title="Watch the video" aria-label="Watch the video">
  <Icon of={IcMonitor} size={big ? 18 : 13} />
</a>

<style>
  .watch { position: absolute; display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; border-radius: var(--radius-m);
    background: color-mix(in srgb, var(--ink) 80%, transparent); color: var(--ground); }
  .watch.big { width: 32px; height: 32px; border-radius: var(--radius-m); }
  .watch:hover, .watch:focus-visible { background: var(--ink); }
</style>
