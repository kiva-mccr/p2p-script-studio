<script lang="ts">
  // A person's dot (ME-1): their picture ringed by their colour, or the first letter of their name on it, beside
  // their name wherever it shows. `name` is as a record has it; the look is the person's today (lib/who.svelte.md).
  import { nowNamed } from '../lib/renamed';
  import { drawn, who } from '../lib/who.svelte';

  // `colour`: a colour being tried in Settings › You, before it is kept.
  let { name, size = 'm', colour }: { name: string; size?: 's' | 'm' | 'l'; colour?: string } = $props();
  const look = $derived(drawn(colour ?? who.colour(name)));
  const letter = $derived([...nowNamed(name).trim()][0]?.toUpperCase() ?? '?');
  const picture = $derived(who.picture(name));
  let broken = $state(''); // a picture the browser couldn't draw (a file changed by hand): the letter instead
</script>

<span class="person-dot {size}" style:--fill={look.fill} style:--letter={look.ink} data-hide aria-hidden="true">
  {#if picture && picture !== broken}<img src={picture} alt="" draggable="false" onerror={() => (broken = picture)} />{:else}{letter}{/if}
</span>

<style>
  .person-dot { display: inline-grid; place-items: center; flex: none; width: 22px; height: 22px; border-radius: var(--round);
    background: var(--fill); color: var(--letter); font-size: var(--text-s); font-weight: 600; line-height: 1; vertical-align: middle; user-select: none; }
  .s { width: 18px; height: 18px; font-size: var(--text-xs); }
  .l { width: 56px; height: 56px; font-size: var(--text-7xl); }
  /* The picture, with the colour showing round it as a ring. */
  img { display: block; width: calc(100% - 4px); height: calc(100% - 4px); border-radius: var(--round); object-fit: cover; }
  .l img { width: calc(100% - 6px); height: calc(100% - 6px); }
</style>
