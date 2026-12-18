<script lang="ts">
  import IcX from '@lucide/svelte/icons/x';
  import IcPencil from '@lucide/svelte/icons/pencil';
  import Icon from './Icon.svelte';
  import RunOn from './RunOn.svelte';
  import ClipTiming from './ClipTiming.svelte';
  import PlaceSize from './PlaceSize.svelte';
  import type { ComponentProps } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import type { ClipEdit } from '../lib/clipedit';
  import { boxOf, placeOf, sameBox, spotBox, spotOf, SPOTS } from '../lib/spots';
  import { freeBox, placeKey, secs, type Inset, type InsetClip } from '../lib/timeline';
  import type { SwapTo, Way } from '../lib/swap';
  import UseAs from './UseAs.svelte';
  import ClipStitches from './ClipStitches.svelte';
  import { endHeld } from '../lib/stitched';
  import type { Side } from '../lib/stitchspots';

  // AS-22: the picked clip on top's panel, under the tracks where a block's panel shows. Its cut, speed and crop are its
  // Files line's, in its own Edit window (Edit…). Its delay (`from`) is typed here, and by default it waits for a clip
  // running on under its row (the tick box sets `over`). Unification step 1: a clip lasting past its row runs on or
  // stops (`onStops`). Step 7 (Kiva's go 2026-12-16, panel arrangement B): three fixed columns, Where (a spot of nine,
  // or Custom, and H, V), Size (PlaceSize) and Timing (step 4's ClipTiming); its box is dragged on the big preview.
  // See InsetPanel.md.
  let { clip, number, edit = null, raw, onTiming, onPlace, onFree, onEdit, onDelay, onOver, onStops, onShow, onDrop, ways = [], onSwap = () => {}, numbers, picking = $bindable(null), onLetGo, onFits, onGap }: {
    clip: InsetClip; number: number; edit?: ClipEdit | null; raw?: number; onTiming: ComponentProps<typeof ClipTiming>['onTiming'];
    onPlace: (place: Pick<Inset, 'corner' | 'size' | 'box'>) => void; onFree: () => void; onEdit: () => void;
    onDelay: (from: number) => void; onOver: (over: boolean) => void; onStops: (stops: boolean) => void; onShow: () => void; onDrop: () => void;
    ways?: Way[]; onSwap?: (to: SwapTo) => void; // Use as (lib/swap.ts): into its row's pictures
    // Stitches (SW-1b, ClipStitches.svelte): a stitched start greys the delay, a stitched end the timing and run-on.
    numbers: Map<string, number>; picking?: { key: string; side: Side } | null; onLetGo: (side: Side) => void; onFits: (fits: boolean) => void; onGap: (side: Side, by: number) => void;
  } = $props();
  const startHeld = $derived(!!clip.stitch?.from && !!clip.held && !clip.held.lost.includes('start') && !clip.held.looped.includes('start'));

  const box = $derived(boxOf(clip));
  const spot = $derived(spotOf(clip));
  // A spot is an anchor (Kiva 16:03Z): remembered by place while the panel is open, so S M L Full keep it even where
  // the box fills the frame (Full sits in every spot).
  const anchors = new SvelteMap<string, number>(); // reactive: at Full every spot is the same box, so nothing else changes
  const anchor = $derived(anchors.get(placeKey(clip)) ?? (spot >= 0 ? spot : -1));
  function put(b: { x: number; y: number; w: number }, s = -1) {
    const to = placeOf(freeBox(b.x, b.y, b.w));
    if (s >= 0) anchors.set(placeKey({ ...clip, ...to }), s);
    onPlace(to);
  }
  // A new size: in its spot (the anchor), else keeping its middle.
  const sized = (w: number) => (anchor >= 0 ? put(spotBox(anchor, w), anchor) : put({ x: box.x + box.w / 2 - w / 2, y: box.y + box.w / 2 - w / 2, w }));
  const typed = (e: Event) => Number((e.currentTarget as HTMLInputElement).value);
  const word = $derived(anchor >= 0 && sameBox(spotBox(anchor, box.w), box) ? SPOTS[anchor] : spot >= 0 ? SPOTS[spot] : 'Custom');
</script>

<div class="panel">
  <div class="line">
    <strong>Inset <span data-hide>{clip.path.split('/').at(-1)}</span> · {secs(clip.seconds)}</strong>
    <span class="muted">from row {number}, starts</span>
    <input class="delay" type="number" min="0" step="0.1" aria-label="Delay in seconds" value={clip.from} disabled={startHeld} title={startHeld ? 'Its start is stitched' : undefined}
      onchange={(e) => { const v = Number(e.currentTarget.value); if (Number.isFinite(v) && v >= 0) onDelay(Math.round(v * 10) / 10); }} />
    <span class="muted">s after</span>
    <label class="muted wait"><input type="checkbox" checked={!clip.over} onchange={(e) => onOver(!e.currentTarget.checked)} /> a clip running on ends</label>
    {#if clip.for && !edit?.fit && !endHeld(clip)}<button class="link small-text" onclick={onFree}>Back to its own length</button>{/if}
    <span class="grow"></span>
    <UseAs what={clip.path.split('/').at(-1) ?? ''} {ways} {onSwap} />
    <button class="plain" onclick={onEdit}><Icon of={IcPencil} size={14} /> Edit…</button>
    <button class="plain" onclick={onShow}>Show its row</button>
    <button class="plain" title="Remove" aria-label="Remove" onclick={onDrop}><Icon of={IcX} size={14} /></button>
  </div>
  <div class="cols">
    <div class="col">
      <span class="head">Where</span>
      <span class="row">
        <span class="label">Spot</span>
        <span class="spots" role="group" aria-label="Spot">
          {#each SPOTS as name, s (name)}
            <button class:on={word === name} aria-pressed={word === name} aria-label={name} title={name} onclick={() => put(spotBox(s, box.w), s)}></button>
          {/each}
          {#if word === 'Custom'}<span class="custom" style:left="{box.x}%" style:top="{box.y}%" style:width="{box.w}%" style:height="{box.w}%"></span>{/if}
        </span>
        <span class="word" class:hand={word === 'Custom'} data-place-free={word === 'Custom' ? '' : undefined}>{word}</span>
      </span>
      <span class="row">
        <span class="label">Position</span>
        <label title="Horizontal: % across the frame">H<input type="number" min="0" max="100" value={Math.round(box.x)} aria-label="Across, % of the frame" onchange={(e) => put({ ...box, x: typed(e) })} />%</label>
        <label title="Vertical: % down the frame">V<input type="number" min="0" max="100" value={Math.round(box.y)} aria-label="Down, % of the frame" onchange={(e) => put({ ...box, y: typed(e) })} />%</label>
      </span>
    </div>
    <div class="col">
      <span class="head">Size</span>
      <PlaceSize w={box.w} onSize={sized} />
    </div>
    <div class="col">
      <span class="head">Timing</span>
      <ClipTiming {clip} {edit} {raw} {number} {onTiming} held={endHeld(clip)} />
    </div>
  </div>
  <ClipStitches {clip} {numbers} bind:picking {onLetGo} {onFits} {onGap} />
  {#if !endHeld(clip) && (clip.past > 0.05 || (clip.turnBy === 'row' && clip.stops))}
    <div class="line">
      <span class="muted">{clip.turnEnd !== undefined ? `Fitting its turn, past row ${number}’s end it:` : `It lasts ${secs(clip.past)} past row ${number}’s end:`}</span>
      <RunOn value={clip.stops ? 'stops' : 'runs'} ways={['runs', 'stops']} onChoose={(w) => onStops(w === 'stops')} />
      <span class="help">{clip.stops ? 'The rest of the clip isn’t shown.' : 'It carries on over the next rows’ pictures.'}</span>
    </div>
  {/if}
  <span class="help">Plays in a box over the picture, without its sound. Pick a spot and size, or drag its box on the big preview. Clips in different places show together.</span>
</div>

<style>
  .panel { margin-top: 14px; padding: 12px 14px; border-radius: var(--radius-xl); background: var(--surface-sunken); display: flex; flex-direction: column; gap: 10px; }
  .line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; font-size: var(--text-m); }
  .muted { color: var(--muted); }
  .grow { flex: 1; }
  .small-text { font-size: var(--text-s); }
  .plain { display: inline-flex; align-items: center; gap: 4px; min-height: 40px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); background: var(--white); font-size: var(--text-m); font-weight: 500; }
  .delay { width: 64px; min-height: 32px; padding: 0 6px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; }
  .wait { display: inline-flex; align-items: center; gap: 4px; }
  .help { flex-basis: 100%; font-size: var(--text-s); color: var(--muted); }
  /* Arrangement B (Kiva's pick, 16:40Z): the row panel's columns, so Where and Size sit in the same place for both. */
  .cols { display: grid; grid-template-columns: 330px 250px minmax(0, 1fr); align-items: start; padding-top: 8px; border-top: 1px solid var(--line); }
  .col { display: flex; flex-direction: column; gap: 8px; min-width: 0; padding: 0 14px; }
  .col:first-child { padding-left: 0; }
  .col + .col { border-left: 1px solid var(--line); }
  .head { font-size: var(--text-xs); font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.05em; }
  .row { display: flex; align-items: center; gap: 6px; font-size: var(--text-s); }
  .label { font-size: var(--text-xs); color: var(--muted); }
  .row label { display: inline-flex; align-items: center; gap: 2px; }
  .row input[type='number'] { width: 48px; height: 24px; padding: 0 4px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; }
  /* The nine spots, in the frame's shape; Custom outlines the real box between them. */
  .spots { position: relative; flex: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; width: 50px; height: 32px; padding: 2px; box-sizing: border-box; border-radius: var(--radius-s); background: var(--ink-2); }
  .spots button { padding: 0; border: 0; border-radius: var(--radius-s); background: var(--muted); }
  .spots button.on { background: var(--spot); }
  .custom { position: absolute; box-sizing: border-box; border: 1px solid var(--flag); pointer-events: none; }
  .word { flex: none; width: 96px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-weight: 600; }
  .word.hand { color: var(--flag); }
</style>
