<script lang="ts">
  import FileUp from '@lucide/svelte/icons/upload';
  import FolderOpen from '@lucide/svelte/icons/folder-open';
  import IcPlus from '@lucide/svelte/icons/plus';
  import AddMenu from './AddMenu.svelte';
  import InsetPanel from './InsetPanel.svelte';
  import OnTopLines from './OnTopLines.svelte';
  import PlaceFrame from './PlaceFrame.svelte';
  import { insetBox } from '../lib/collage';
  import { onTopOf } from '../lib/ontop';
  import type { InsetClip, TimeBlock } from '../lib/timeline';

  // AS-26 (Kiva, 2026-12-16, direction C: "arrange the row's picture in its panel"): under a picked row's panel, what
  // lies on top of its picture. Left, the frame: the picked clip's box to drag and size, the row's other places as
  // numbered outlines to pick. Right, a line for each place with its clips on a short time strip (OnTopLines). Under
  // them, the picked clip's controls (InsetPanel). With no clip on top, only a quiet Add. It changes nothing itself:
  // every change is the tracks' (TimelineTracks.svelte), as the inset lane's was.
  let { block, number, insets, small, upright, picked = $bindable(), onMove, onTrim, onSet, onDrop, onEdit, onAdd, onReuse }: {
    block: TimeBlock & { kind: 'row' }; number: number; insets: InsetClip[]; small: Record<string, string>; upright: boolean; picked: string;
    onMove: (clip: InsetClip, start: number) => void; onTrim: (clip: InsetClip, seconds: number) => void; onSet: (clip: InsetClip, change: Partial<InsetClip>) => void;
    onDrop: (clip: InsetClip) => void; onEdit: (clip: InsetClip) => void; onAdd: (file: File) => void; onReuse: () => void;
  } = $props();

  const keyOf = (c: InsetClip) => `${c.id}/${c.n}`;
  const places = $derived(onTopOf(insets, block.id));
  const clip = $derived(places.flatMap((p) => p.clips).find((c) => keyOf(c) === picked));
  const placeOf = $derived(clip && places.find((p) => p.clips.includes(clip)));
  // The other places, as outlines in the frame: a click picks the first clip in it.
  const others = $derived(places.filter((p) => p !== placeOf).map((p) => {
    const c = p.clips[0], b = insetBox(c.corner, c.size, c.box);
    return { key: keyOf(c), n: p.n, box: { x: b.x * 100, y: b.y * 100, w: b.w * 100 }, label: c.path.split('/').at(-1) ?? '' };
  }));

  let chooser = $state<HTMLInputElement>();
  function chosen() {
    const file = chooser?.files?.[0];
    if (chooser) chooser.value = '';
    if (file) onAdd(file);
  }
</script>

<section class="ontop" class:empty={!places.length} aria-label="On top of the picture">
  <div class="head">
    {#if places.length}<strong>On top of the picture</strong><span class="muted">row {number}: where each clip plays, and when</span>{/if}
    <span class="grow"></span>
    <AddMenu small={!places.length} label="Add a clip on top" icon={IcPlus} what="" head="Put a clip on top of this row's picture, at its start (or at the playhead, inside the row)" ways={[
      { name: 'Choose a file…', icon: FileUp, run: () => chooser?.click() },
      { name: 'Reuse a file…', icon: FolderOpen, run: onReuse },
    ]} />
    <input type="file" accept="image/*,.mp4,.webm,.mov,.m4v" hidden bind:this={chooser} onchange={chosen} />
  </div>
  {#if places.length}
    <div class="body">
      <PlaceFrame big {upright} {others} back={block.picks[0] ? small[block.picks[0]] : undefined} onPick={(key) => (picked = key)}
        corner={clip?.corner ?? 'bottom right'} size={clip?.size ?? 'medium'} box={clip?.box} still={clip && small[clip.path]} number={placeOf?.n} hidden={!clip}
        onBox={(box) => clip && onSet(clip, { box })} />
      <OnTopLines {places} start={block.start} seconds={block.seconds} bind:picked {onMove} {onTrim} {onDrop} />
    </div>
    {#if clip && placeOf}
      <InsetPanel {clip} number={placeOf.n} onSet={(corner, size) => onSet(clip, { corner, size, box: undefined })} onFree={() => onSet(clip, { for: null })}
        onEdit={() => onEdit(clip)} onDelay={(from) => onSet(clip, { from })} onOver={(over) => onSet(clip, { over })} onDrop={() => { onDrop(clip); picked = ''; }} />
    {/if}
  {/if}
</section>

<style>
  .ontop { margin-top: 10px; padding: 12px 14px; border-radius: var(--radius-xl); background: var(--surface-sunken); display: flex; flex-direction: column; gap: 10px; }
  .ontop.empty { padding: 6px 14px; background: none; }
  .head { display: flex; align-items: center; gap: 10px; font-size: var(--text-m); }
  .muted { color: var(--muted); font-size: var(--text-s); }
  .grow { flex: 1; }
  .body { display: flex; gap: 18px; align-items: flex-start; }
</style>
