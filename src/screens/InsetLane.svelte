<script lang="ts">
  import FileUp from '@lucide/svelte/icons/upload';
  import FolderOpen from '@lucide/svelte/icons/folder-open';
  import IcPlus from '@lucide/svelte/icons/plus';
  import AddMenu from './AddMenu.svelte';
  import { acts } from '../lib/acts';
  import { insetBox } from '../lib/collage';
  import { insetLines, lineUnder, type Place } from '../lib/insetlines';
  import { placeKey, secs, snapTo, type InsetClip } from '../lib/timeline';

  // AS-22 (Kiva, 2026-12-14, mock-up "Inset track of clips", option A): the inset track under the voice-over, its clips
  // played in a small box over the picture. A clip is a bar from where it starts for as long as it shows; click to pick
  // it (its panel is InsetPanel.svelte), drag to move it (it goes to the row under it), drag its right end to trim it.
  // Keys on a picked clip: ← → move it a tenth of a second, Shift+← → trim it, Delete takes it off.
  // AS-26 (Kiva, 2026-12-16, direction B): one line for each place in use (lib/insetlines.ts), top first in `placeOrder`,
  // so clips that show together never cover each other; a clip carried up or down onto another line takes its place.
  // `picked`: the picked clip's key (`<row id>/<n>`). Read only (Review): only the bars.
  let { insets, pct, pxPer, small, readOnly, upright = false, picked = $bindable(), snaps = [], onMove, onPlace, onTrim, onDrop, onAdd, onReuse, onShow }: {
    insets: InsetClip[]; pct: (seconds: number) => number; pxPer: number; small: Record<string, string>; readOnly: boolean; upright?: boolean; picked: string; snaps?: number[];
    onMove: (clip: InsetClip, start: number, place?: Place) => void; onPlace: (clip: InsetClip, place: Place) => void; onTrim: (clip: InsetClip, seconds: number) => void; onDrop: (clip: InsetClip) => void;
    onAdd: (file: File) => void; onReuse: () => void; onShow: (clip: InsetClip) => void;
  } = $props();

  const keyOf = (c: InsetClip) => `${c.id}/${c.n}`;
  const STEP = 0.1;
  const snap = (s: number) => Math.round(s / STEP) * STEP;
  const lines = $derived(insetLines(insets));

  // A drag: the clip, whether its end (trim) or itself (move), where the pointer started, how far it has gone, and
  // whether Alt is held (no snapping). A move also keeps the lines' tops and bottoms (read as it starts, in the
  // pointer's handler) and which line the pointer is over (`over`).
  type Span = { key: string; top: number; bottom: number };
  let held = $state<{ key: string; end: boolean; x: number; y: number; dx: number; dy: number; free: boolean; spans: Span[]; over: string | null } | null>(null);
  // Snapping (Kiva's pick A, 2026-12-14): a moved clip's start or end, or a trimmed end, lands on a row's start, the
  // end, the playhead (`snaps`, from the tracks) or another inset's start or end when within 8 px; Alt drags freely.
  // `land` is where the held clip would land now, and the time it snapped to (the pink line), for drawing and letting go.
  const NEAR_PX = 8;
  const land = $derived.by(() => {
    const c = held && insets.find((x) => keyOf(x) === held!.key);
    if (!held || !c || !pxPer) return null;
    if (!held.end && Math.abs(held.dx) < 4) return { start: c.start, seconds: c.seconds, at: null }; // carried only up or down: its time stays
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
  // Moved far enough to be a drag, not a click: 4 px along, or (carrying the clip, not its end) 4 px up or down.
  const moved = (h: NonNullable<typeof held>) => Math.abs(h.dx) >= 4 || (!h.end && Math.abs(h.dy) >= 4);
  const isHeld = (c: InsetClip) => held?.key === keyOf(c) && moved(held);
  const carrying = $derived(!!held && !held.end && moved(held));
  function press(e: PointerEvent, c: InsetClip, end: boolean) {
    if (readOnly || e.button !== 0) return;
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    el.setPointerCapture(e.pointerId);
    const spans = end ? [] : [...(el.closest('.insets')?.querySelectorAll<HTMLElement>('[data-place]') ?? [])]
      .map((l) => { const r = l.getBoundingClientRect(); return { key: l.dataset.place ?? '', top: r.top, bottom: r.bottom }; });
    held = { key: keyOf(c), end, x: e.clientX, y: e.clientY, dx: 0, dy: 0, free: e.altKey, spans, over: placeKey(c) };
  }
  function drag(e: PointerEvent) {
    if (!held) return;
    held.dx = e.clientX - held.x;
    held.dy = e.clientY - held.y;
    held.free = e.altKey;
    held.over = lineUnder(held.spans, e.clientY);
  }
  function letGo(c: InsetClip) {
    const h = held, l = land;
    held = null;
    if (!h) return;
    if (!moved(h) || !l) return void (picked = picked === keyOf(c) ? '' : keyOf(c));
    picked = keyOf(c);
    if (h.end) return onTrim(c, l.seconds);
    // Let go over another line: it takes that line's place; off every line it keeps its own.
    const to = h.over !== null && h.over !== placeKey(c) ? lines.find((x) => x.key === h.over)?.place : undefined;
    if (Math.abs(h.dx) >= 4) onMove(c, l.start, to); // its row rounds it to a tenth from the row's start (lib/timeline.ts `placeInset`)
    else if (to) onPlace(c, to);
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

<div class="insets" role="group" aria-label="Inset track">
  {#each lines.length ? lines : [null] as line, i (line?.key ?? '')}
    <div class="lane inset" class:aim={!!line && carrying && held?.over === line.key} data-place={line?.key ?? ''} data-aim={!!line && carrying && held?.over === line.key ? '' : undefined}
      role="group" aria-label={line ? `Inset line: ${line.words}` : 'Inset line'}>
      <span class="name">
        {#if i === 0}
          Inset
          {#if !readOnly}
            <!-- Kiva (2026-12-14): an inset can reuse a file from the asset browser too, not only a new one. -->
            <span class="add"><AddMenu small label="Add" icon={IcPlus} what="to the inset track" head="Put a clip on the inset track, at the playhead" ways={[
              { name: 'Choose a file…', icon: FileUp, run: () => chooser?.click() },
              { name: 'Reuse a file…', icon: FolderOpen, run: onReuse },
            ]} /></span>
            <input type="file" accept="image/*,.mp4,.webm,.mov,.m4v" hidden bind:this={chooser} onchange={chosen} />
          {/if}
        {/if}
        {#if line}
          {@const b = insetBox(line.place.corner, line.place.size, line.place.box)}
          <!-- The place in small: the video's frame, and a block where the clips of this line play. -->
          <span class="frame" class:upright aria-hidden="true"><span style:left="{b.x * 100}%" style:top="{b.y * 100}%" style:width="{b.w * 100}%" style:height="{b.h * 100}%"></span></span>
          <span>{line.words}</span>
        {/if}
      </span>
      {#each line?.clips ?? [] as c (keyOf(c))}
        {@const name = c.path.split('/').at(-1)}
        {@const now = isHeld(c) && land ? land : c}
        <button class="clip" class:on={picked === keyOf(c)} class:held={held?.key === keyOf(c)} data-inset={c.path}
          style:left="{pct(now.start)}%" style:width="{pct(now.seconds)}%" style:transform={isHeld(c) && carrying ? `translateY(${held!.dy}px)` : null}
          aria-label="Inset {name}, {secs(c.start)} in, for {secs(c.seconds)}{readOnly ? '' : ': drag to move, its end to trim'}" aria-pressed={picked === keyOf(c)}
          onpointerdown={(e) => press(e, c, false)} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)} onkeydown={(e) => key(e, c)}
          {@attach acts(() => [
            { name: 'Show its row', run: () => onShow(c) },
            !readOnly && !!c.for && { name: 'Back to its own length', run: () => onTrim(c, 0) },
            '-' as const,
            !readOnly && { name: 'Remove from the inset track', run: () => { onDrop(c); picked = ''; }, danger: true },
          ])}>
          {#if small[c.path]}<img src={small[c.path]} alt="" />{/if}
          <span class="label"><span data-hide>{name}</span> <small>{secs(now.seconds)}</small></span>
          {#if !readOnly}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <span class="end" title="Drag to trim" onpointerdown={(e) => press(e, c, true)} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)}></span>
          {/if}
        </button>
      {/each}
    </div>
  {/each}
  {#if land && land.at !== null && held && Math.abs(held.dx) >= 4}<span class="snapped" data-snapped style:left="{pct(land.at)}%"></span>{/if}
</div>

<style>
  /* Under the voice-over, one line for each place, each as tall as a section's lane; a dashed well so an empty line still
     reads as a place to drop. The line under a carried clip is tinted. */
  .insets { position: relative; }
  .inset { position: relative; height: 34px; margin-top: 4px; border: 1px dashed var(--line-strong); border-radius: var(--radius-m); box-sizing: border-box; }
  .inset.aim { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 10%, transparent); }
  /* The label stands on the page's ground, so a clip starting under it reads as going on behind it (clicks go through). */
  .name { position: sticky; left: 0; z-index: 1; display: inline-flex; align-items: center; gap: 6px; height: calc(100% - 4px); margin-top: 2px; padding: 0 6px; border-radius: var(--radius-m); background: color-mix(in srgb, var(--ground) 92%, transparent); font-size: var(--text-xs); color: var(--muted); white-space: nowrap; pointer-events: none; }
  /* The place in small (about 22 × 13 px, the video's shape) with a block where it plays. */
  .frame { position: relative; flex: none; width: 22px; height: 13px; border: 1px solid var(--muted); border-radius: var(--radius-s); background: var(--ground); box-sizing: border-box; overflow: hidden; }
  .frame.upright { width: 13px; height: 22px; }
  .frame span { position: absolute; min-width: 3px; min-height: 2px; background: var(--muted); }
  .add { pointer-events: auto; display: inline-flex; }
  .clip { position: absolute; top: 2px; bottom: 2px; display: flex; align-items: center; gap: 6px; padding: 0 10px 0 2px; box-sizing: border-box; border: 1.5px solid var(--ground); border-radius: var(--radius-m); background: var(--accent-tint); box-shadow: inset 0 0 0 1px var(--accent-line); color: var(--accent-dark); font-size: var(--text-xs); font-weight: 600; white-space: nowrap; overflow: hidden; text-align: left; cursor: grab; touch-action: none; }
  .clip.on { box-shadow: inset 0 0 0 2px var(--accent); }
  .clip.held { cursor: grabbing; opacity: 0.85; z-index: 2; }
  .clip img { height: 100%; aspect-ratio: 16 / 9; object-fit: cover; border-radius: var(--radius-s); }
  .snapped { position: absolute; top: 1px; bottom: -3px; width: 0; border-left: 2px solid var(--accent); pointer-events: none; z-index: 2; }
  .label { overflow: hidden; text-overflow: ellipsis; }
  .label small { font-weight: 400; color: var(--muted); }
  .end { position: absolute; right: 0; top: 0; bottom: 0; width: 8px; cursor: ew-resize; }
  .end::after { content: ''; position: absolute; right: 3px; top: 25%; bottom: 25%; width: 2px; border-radius: var(--radius-s); background: var(--accent-line); }
</style>
