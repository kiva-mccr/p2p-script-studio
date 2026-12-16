<script lang="ts">
  // Use as (Kiva 2026-12-16: "easy ways to swap stuff between being used as a collage/sequence or inset"; her picks on
  // the mock-up https://claude.ai/artifact/BjUKe7nm4uyMfsZuWmCRtB): what a clip can become, its own place in the
  // collage, joined to another place, or a clip on top, in the add dropdown's style (AddMenu). Its ways are the clip's
  // right-click list's too (lib/swap.ts `swapActs`). Nothing shows when it can't become anything. See UseAs.md.
  import IcSwap from '@lucide/svelte/icons/arrow-left-right';
  import AddMenu from './AddMenu.svelte';
  import type { SwapTo, Way } from '../lib/swap';

  // what: the clip, as a screen reader hears the button's name ("Use as river.mp4"). ways: each with the picture it is
  // for (`path`), when the menu is a row's and holds several pictures' ways.
  let { what, ways, onSwap }: { what: string; ways: (Way & { path?: string })[]; onSwap: (to: SwapTo, path?: string) => void } = $props();
  const name = (path: string) => path.split('/').at(-1) ?? path;
  // Two pictures of one name in different folders are told apart by their whole path.
  const clash = $derived(new Set([...new Set(ways.map((w) => w.path ?? ''))].map(name).filter((n, i, all) => n && all.indexOf(n) !== i)));
</script>

{#if ways.length}
  <AddMenu small label="Use as" icon={IcSwap} {what} head="What it plays as: the row’s pictures or a clip on top. Where it shows stays put."
    ways={ways.map((w) => ({ name: w.name, of: w.path && (clash.has(name(w.path)) ? w.path : name(w.path)), icon: IcSwap, run: () => onSwap(w.to, w.path) }))} />
{/if}
