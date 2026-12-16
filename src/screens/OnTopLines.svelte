<script lang="ts">
  import { acts } from '../lib/acts';
  import { stripSpan, type OnTopPlace } from '../lib/ontop';
  import { secs, snapTo, type InsetClip } from '../lib/timeline';

  // AS-26 (Kiva, 2026-12-16, direction C): what plays on top of a row's picture, and when. One line for each place the
  // row's clips use (its number, as in the frame; its files, in turn), and a short time strip from the row's start to a
  // little past the latest end, with a dashed mark where the row ends. A clip is a bar: click to pick it, drag to move
  // it (snapping to the row's start and end and the other bars' starts and ends, Alt free), drag its right end to trim
  // it. Let go past the dashed mark, it moves to the row under that moment (the tracks' `placeInset`). Keys on a bar:
  // ← → move it a tenth of a second, Shift+← → trim it, Delete takes it off. It changes nothing itself.
  let { places, start, seconds, picked = $bindable(), onMove, onTrim, onDrop }: {
    places: OnTopPlace[]; start: number; seconds: number; picked: string;
    onMove: (clip: InsetClip, start: number) => void; onTrim: (clip: InsetClip, seconds: number) => void; onDrop: (clip: InsetClip) => void;
  } = $props();

  const keyOf = (c: InsetClip) => `${c.id}/${c.n}`;
  const clips = $derived(places.flatMap((p) => p.clips));
  const span = $derived(stripSpan(start, seconds, clips));
  const at = (t: number) => ((t - start) / span) * 100; // a time from the script's start, as a percent of the strip
  const STEP = 0.1;
  const round = (s: number) => Math.round(s / STEP) * STEP;
  const NEAR_PX = 8;

  // A drag: the clip, its end (trim) or itself (move), where the pointer started, how far it has gone, the strip's
  // pixels for a second (measured when it starts), and whether Alt is held.
  let held = $state<{ key: string; end: boolean; x: number; dx: number; px: number; free: boolean } | null>(null);
  // Where the held clip would land now, and the time it snapped to (the blue line): for drawing and letting go alike.
  const land = $derived.by(() => {
    const c = held && clips.find((x) => keyOf(x) === held!.key);
    if (!held || !c || !held.px) return null;
    const by = held.dx / held.px, near = NEAR_PX / held.px;
    const points = held.free ? [] : [start, start + seconds, ...clips.filter((x) => x !== c).flatMap((x) => [x.start, x.start + x.seconds])];
    if (held.end) {
      const to = snapTo(c.start + c.seconds + by, points, near);
      return { start: c.start, seconds: Math.max(STEP, to === null ? round(c.seconds + by) : to - c.start), to };
    }
    const a = snapTo(c.start + by, points, near), b = snapTo(c.start + c.seconds + by, points, near);
    const useA = a !== null && (b === null || Math.abs(a - c.start - by) <= Math.abs(b - c.start - c.seconds - by));
    const s = useA ? a! : b !== null ? b - c.seconds : c.start + by;
    return { start: Math.max(start, s), seconds: c.seconds, to: useA ? a : b };
  });
  const isHeld = (c: InsetClip) => held?.key === keyOf(c) && Math.abs(held.dx) >= 4;
  function press(e: PointerEvent, c: InsetClip, end: boolean) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const el = e.currentTarget as HTMLElement;
    const width = el.closest('.strip')?.getBoundingClientRect().width ?? 0;
    el.setPointerCapture(e.pointerId);
    held = { key: keyOf(c), end, x: e.clientX, dx: 0, px: width / span, free: e.altKey };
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
    const by = e.key === 'ArrowLeft' ? -STEP : e.key === 'ArrowRight' ? STEP : 0;
    if (by) {
      e.preventDefault();
      if (e.shiftKey) onTrim(c, Math.max(STEP, round(c.seconds + by)));
      else onMove(c, Math.max(start, c.start + by));
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onDrop(c);
      picked = '';
    }
  }
</script>

<div class="lines" role="group" aria-label="When each clip on top plays">
  {#each places as p (p.key)}
    <div class="line" class:on={p.clips.some((c) => picked === keyOf(c))} data-place-line={p.n}>
      <span class="chip">{p.n}</span>
      <span class="names" data-hide>{p.clips.map((c) => c.path.split('/').at(-1)).join(', then ')}</span>
      <span class="strip">
        <span class="mark" aria-hidden="true" data-row-end style:left="{at(start + seconds)}%"></span>
        {#each p.clips as c (keyOf(c))}
          {@const name = c.path.split('/').at(-1)}
          <button class="bar" class:on={picked === keyOf(c)} class:held={held?.key === keyOf(c)} data-inset={c.path}
            style:left="{at(isHeld(c) && land ? land.start : c.start)}%" style:width="{((isHeld(c) && land ? land.seconds : c.seconds) / span) * 100}%"
            aria-label="Inset {name}, {secs(c.start)} in, for {secs(c.seconds)}: drag to move, its end to trim" aria-pressed={picked === keyOf(c)}
            onpointerdown={(e) => press(e, c, false)} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)} onkeydown={(e) => key(e, c)}
            {@attach acts(() => [
              !!c.for && { name: 'Back to its own length', run: () => onTrim(c, 0) },
              '-' as const,
              { name: 'Remove from the picture', run: () => { onDrop(c); picked = ''; }, danger: true },
            ])}>
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <span class="end" title="Drag to trim" onpointerdown={(e) => press(e, c, true)} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)}></span>
          </button>
        {/each}
        {#if land && land.to !== null && held && Math.abs(held.dx) >= 4 && p.clips.some((c) => keyOf(c) === held!.key)}<span class="snapped" data-snapped style:left="{at(land.to)}%"></span>{/if}
      </span>
    </div>
  {/each}
  <span class="help">The dashed line is where the row ends: a bar past it runs on over the next rows. Drag a bar to move it (let go past the line, it moves to the row there), or its end to trim it.</span>
</div>

<style>
  .lines { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .line { display: flex; align-items: center; gap: 10px; padding: 5px 8px; border-radius: var(--radius-l); }
  .line.on { background: var(--accent-tint); }
  .chip { flex: none; display: grid; place-items: center; width: 18px; height: 18px; border-radius: var(--round); background: var(--ink); color: var(--on-dark); font-size: var(--text-xs); font-weight: 600; }
  .names { flex: none; width: 180px; font-size: var(--text-s); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .strip { position: relative; flex: 1; min-width: 120px; height: 20px; border-radius: var(--radius-s); background: var(--line); overflow: hidden; }
  .mark { position: absolute; top: 0; bottom: 0; width: 0; border-left: 1.5px dashed var(--faint); pointer-events: none; }
  .bar { position: absolute; top: 0; bottom: 0; min-height: 0; box-sizing: border-box; padding: 0; border: 1.5px solid var(--surface-sunken); border-radius: var(--radius-s); background: var(--accent-line); box-shadow: inset 0 0 0 1px var(--accent); cursor: grab; touch-action: none; }
  .bar.on { background: var(--accent); }
  .bar.held { cursor: grabbing; opacity: 0.85; }
  .end { position: absolute; right: 0; top: 0; bottom: 0; width: 8px; cursor: ew-resize; }
  .snapped { position: absolute; top: 0; bottom: 0; width: 0; border-left: 2px solid var(--ink); pointer-events: none; z-index: 2; }
  .help { font-size: var(--text-s); color: var(--muted); }
</style>
