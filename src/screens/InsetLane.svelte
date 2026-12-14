<script lang="ts">
  import FileUp from '@lucide/svelte/icons/upload';
  import FolderOpen from '@lucide/svelte/icons/folder-open';
  import IcPlus from '@lucide/svelte/icons/plus';
  import AddMenu from './AddMenu.svelte';
  import { acts } from '../lib/acts';
  import { secs, snapTo, type InsetClip } from '../lib/timeline';

  // AS-22 (Kiva, 2026-12-14, mock-up "Inset track of clips", option A): the inset track under the voice-over, its clips
  // played in a small box over the picture. A clip is a bar from where it starts for as long as it shows; click to pick
  // it (its panel is InsetPanel.svelte), drag to move it (it goes to the row under it), drag its right end to trim it.
  // Keys on a picked clip: ← → move it a tenth of a second, Shift+← → trim it, Delete takes it off.
  // `picked`: the picked clip's key (`<row id>/<n>`). Read only (Review): only the bars.
  let { insets, pct, pxPer, small, readOnly, picked = $bindable(), snaps = [], onMove, onTrim, onDrop, onAdd, onReuse, onShow }: {
    insets: InsetClip[]; pct: (seconds: number) => number; pxPer: number; small: Record<string, string>; readOnly: boolean; picked: string; snaps?: number[];
    onMove: (clip: InsetClip, start: number) => void; onTrim: (clip: InsetClip, seconds: number) => void; onDrop: (clip: InsetClip) => void;
    onAdd: (file: File) => void; onReuse: () => void; onShow: (clip: InsetClip) => void;
  } = $props();

  const keyOf = (c: InsetClip) => `${c.id}/${c.n}`;
  const STEP = 0.1;
  const snap = (s: number) => Math.round(s / STEP) * STEP;

  // A drag: the clip, whether its end (trim) or itself (move), where the pointer started, how far it has gone, and
  // whether Alt is held (no snapping).
  let held = $state<{ key: string; end: boolean; x: number; dx: number; free: boolean } | null>(null);
  // Snapping (Kiva's pick A, 2026-12-14): a moved clip's start or end, or a trimmed end, lands on a row's start, the
  // end, the playhead (`snaps`, from the tracks) or another inset's start or end when within 8 px; Alt drags freely.
  // `land` is where the held clip would land now, and the time it snapped to (the pink line), for drawing and letting go.
  const NEAR_PX = 8;
  const land = $derived.by(() => {
    const c = held && insets.find((x) => keyOf(x) === held!.key);
    if (!held || !c || !pxPer) return null;
    const by = held.dx / pxPer, near = NEAR_PX / pxPer;
    const points = held.free ? [] : [...snaps, ...insets.filter((x) => x !== c).flatMap((x) => [x.start, x.start + x.seconds])];
    if (held.end) {
      const at = snapTo(c.start + c.seconds + by, points, near);
      return { start: c.start, seconds: Math.max(STEP, at === null ? snap(c.seconds + by) : at - c.start), at };
    }
    const a = snapTo(c.start + by, points, near), b = snapTo(c.start + c.seconds + by, points, near);
    const useA = a !== null && (b === null || Math.abs(a - c.start - by) <= Math.abs(b - c.start - c.seconds - by));
    const start = useA ? a! : b !== null ? b - c.seconds : c.start + by;
    return { start: Math.max(0, start), seconds: c.seconds, at: useA ? a : b };
  });
  const isHeld = (c: InsetClip) => held?.key === keyOf(c) && Math.abs(held.dx) >= 4;
  function press(e: PointerEvent, c: InsetClip, end: boolean) {
    if (readOnly || e.button !== 0) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    held = { key: keyOf(c), end, x: e.clientX, dx: 0, free: e.altKey };
  }
  const drag = (e: PointerEvent) => held && ((held.dx = e.clientX - held.x), (held.free = e.altKey));
  function letGo(c: InsetClip) {
    const h = held, l = land;
    held = null;
    if (!h) return;
    if (Math.abs(h.dx) < 4 || !l) return void (picked = picked === keyOf(c) ? '' : keyOf(c));
    picked = keyOf(c);
    if (h.end) onTrim(c, l.seconds);
    else onMove(c, l.start); // its row rounds it to a tenth from the row's start (lib/timeline.ts `placeInset`)
  }
  function key(e: KeyboardEvent, c: InsetClip) {
    if (readOnly) return;
    const by = e.key === 'ArrowLeft' ? -STEP : e.key === 'ArrowRight' ? STEP : 0;
    if (by) {
      e.preventDefault();
      if (e.shiftKey) onTrim(c, Math.max(STEP, snap(c.seconds + by)));
      else onMove(c, Math.max(0, c.start + by));
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onDrop(c);
      picked = '';
    }
  }

  let chooser = $state<HTMLInputElement>();
  function chosen() {
    const file = chooser?.files?.[0];
    if (chooser) chooser.value = '';
    if (file) onAdd(file);
  }
</script>

<div class="lane inset" role="group" aria-label="Inset track">
  <span class="name">Inset
    {#if !readOnly}
      <!-- Kiva (2026-12-14): an inset can reuse a file from the asset browser too, not only a new one. -->
      <span class="add"><AddMenu small label="Add" icon={IcPlus} what="to the inset track" head="Put a clip on the inset track, at the playhead" ways={[
        { name: 'Choose a file…', icon: FileUp, run: () => chooser?.click() },
        { name: 'Reuse a file…', icon: FolderOpen, run: onReuse },
      ]} /></span>
      <input type="file" accept="image/*,.mp4,.webm,.mov,.m4v" hidden bind:this={chooser} onchange={chosen} />
    {/if}
  </span>
  {#each insets as c (keyOf(c))}
    {@const name = c.path.split('/').at(-1)}
    <button class="clip" class:on={picked === keyOf(c)} class:held={held?.key === keyOf(c)} data-inset={c.path}
      style:left="{pct(isHeld(c) && land ? land.start : c.start)}%" style:width="{pct(isHeld(c) && land ? land.seconds : c.seconds)}%"
      aria-label="Inset {name}, {secs(c.start)} in, for {secs(c.seconds)}{readOnly ? '' : ': drag to move, its end to trim'}" aria-pressed={picked === keyOf(c)}
      onpointerdown={(e) => press(e, c, false)} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)} onkeydown={(e) => key(e, c)}
      {@attach acts(() => [
        { name: 'Show its row', run: () => onShow(c) },
        !readOnly && !!c.for && { name: 'Back to its own length', run: () => onTrim(c, 0) },
        '-' as const,
        !readOnly && { name: 'Remove from the inset track', run: () => { onDrop(c); picked = ''; }, danger: true },
      ])}>
      {#if small[c.path]}<img src={small[c.path]} alt="" />{/if}
      <span class="label"><span data-hide>{name}</span> <small>{secs(isHeld(c) && land ? land.seconds : c.seconds)}</small></span>
      {#if !readOnly}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <span class="end" title="Drag to trim" onpointerdown={(e) => press(e, c, true)} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)}></span>
      {/if}
    </button>
  {/each}
  {#if land && land.at !== null && held && Math.abs(held.dx) >= 4}<span class="snapped" data-snapped style:left="{pct(land.at)}%"></span>{/if}
</div>

<style>
  /* Under the voice-over, as tall as a section's lane; a dashed well so an empty track still reads as a place to drop. */
  .inset { position: relative; height: 34px; margin-top: 4px; border: 1px dashed var(--line-strong); border-radius: var(--radius-m); box-sizing: border-box; }
  .name { position: sticky; left: 0; z-index: 1; display: inline-flex; align-items: center; gap: 6px; height: 100%; padding: 0 6px; font-size: var(--text-xs); color: var(--muted); pointer-events: none; }
  .add { pointer-events: auto; display: inline-flex; }
  .clip { position: absolute; top: 2px; bottom: 2px; display: flex; align-items: center; gap: 6px; padding: 0 10px 0 2px; box-sizing: border-box; border: 1.5px solid var(--ground); border-radius: var(--radius-m); background: var(--accent-tint); box-shadow: inset 0 0 0 1px var(--accent-line); color: var(--accent-dark); font-size: var(--text-xs); font-weight: 600; white-space: nowrap; overflow: hidden; text-align: left; cursor: grab; touch-action: none; }
  .clip.on { box-shadow: inset 0 0 0 2px var(--accent); }
  .clip.held { cursor: grabbing; opacity: 0.85; }
  .clip img { height: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: var(--radius-s); }
  .snapped { position: absolute; top: -3px; bottom: -3px; width: 0; border-left: 2px solid var(--accent); pointer-events: none; z-index: 2; }
  .label { overflow: hidden; text-overflow: ellipsis; }
  .label small { font-weight: 400; color: var(--muted); }
  .end { position: absolute; right: 0; top: 0; bottom: 0; width: 8px; cursor: ew-resize; }
  .end::after { content: ''; position: absolute; right: 3px; top: 25%; bottom: 25%; width: 2px; border-radius: var(--radius-s); background: var(--accent-line); }
</style>
