<script lang="ts">
  // The picked picture in the row panel's bar under its picture line (AS-31b, Kiva's go 2026-12-16 22:50Z): its place's
  // colour, its name and what it is now, In the timeline (the old per-chip tick) and Use as with only its own ways.
  // It keeps nothing: the toggle and the swap go out. See PickedPicture.md.
  import IcCheck from '@lucide/svelte/icons/check';
  import IcCircle from '@lucide/svelte/icons/circle';
  import Icon from './Icon.svelte';
  import UseAs from './UseAs.svelte';
  import { placeColour } from '../lib/collage';
  import type { SwapTo, Way } from '../lib/swap';

  // path: the picture. places: the row's places as the line shows them (a sequence is one). collage: they are a
  // collage's. ways: its Use as ways (none when it is left out).
  let { path, places, collage, timelineOnly = false, ways, onToggle, onSwap }: {
    path: string; places: string[][]; collage: boolean; timelineOnly?: boolean; ways: Way[]; onToggle: () => void; onSwap: (to: SwapTo) => void;
  } = $props();

  const k = $derived(places.findIndex((p) => p.includes(path)));
  const name = $derived(path.split('/').at(-1) ?? path);
  const what = $derived.by(() => {
    if (k < 0) return 'left out of the timeline';
    const g = places[k], turn = g.length > 1 ? `plays ${g.indexOf(path) + 1} of ${g.length} in turn` : '';
    return collage && places.length > 1 ? `Place ${k + 1}, ${turn || 'its own place'}` : turn || 'fills the row';
  });
</script>

<span class="dot" style:--place={k < 0 ? 'var(--line-strong)' : placeColour(k)}></span>
<span><span class="named" data-hide>{name}</span> <span class="muted">· {what}{timelineOnly ? ' · timeline only' : ''}</span></span>
<button class="shown" aria-pressed={k >= 0} onclick={onToggle}><Icon of={k >= 0 ? IcCheck : IcCircle} /> In the timeline</button>
<UseAs what={name} ways={k >= 0 ? ways : []} {onSwap} />

<style>
  .named { font-weight: 600; }
  .muted { color: var(--muted); }
  .dot { flex: none; width: 10px; height: 10px; border-radius: var(--round); background: var(--place); }
  .shown { display: inline-flex; align-items: center; gap: 6px; min-height: 28px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); font-size: var(--text-s); }
</style>
