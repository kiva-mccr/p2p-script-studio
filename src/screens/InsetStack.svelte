<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import InsetAdd from './InsetAdd.svelte';
  import { acts } from '../lib/acts';
  import { stackOf } from '../lib/insetstack';
  import { placeKey, secs, snapTo, type InsetClip } from '../lib/timeline';

  // AS-26 (Kiva's drawing, 2026-12-16: "a main clip and then lil clips that can lie on top depending on the inset place
  // … if you hover over it [it] expands upwards so you can select and drag and edit"). The inset clips lie on the
  // Pictures track (`children`, the tracks' blocks lane) as thin strips: along the top of the tile for a place high in
  // the picture, along the bottom for one low (lib/insetstack.ts). Pointing at a strip (or focusing one, or picking one)
  // opens the stack upward: a line above the track for each place, each clip a full bar there, handled as on AS-22's
  // inset track: click to pick it (its panel is InsetPanel.svelte), drag to move it, drag its right end to trim it; on a
  // picked clip ← → move it a tenth of a second, Shift+← → trim it, Delete takes it off. `picked`: the picked clip's key
  // (`<row id>/<n>`); `open`: whether the stack is open (the tracks hide a tile's hover text meanwhile). Read only
  // (Review): the strips and the opening, nothing changes.
  let { insets, pct, pxPer, small, readOnly, picked = $bindable(), open = $bindable(false), snaps = [], children, onMove, onTrim, onDrop, onAdd, onReuse, onShow }: {
    insets: InsetClip[]; pct: (seconds: number) => number; pxPer: number; small: Record<string, string>; readOnly: boolean; picked: string; open?: boolean; snaps?: number[];
    children: Snippet; onMove: (clip: InsetClip, start: number) => void; onTrim: (clip: InsetClip, seconds: number) => void; onDrop: (clip: InsetClip) => void;
    onAdd: (file: File) => void; onReuse: () => void; onShow: (clip: InsetClip) => void;
  } = $props();

  const keyOf = (c: InsetClip) => `${c.id}/${c.n}`;
  const STEP = 0.1;
  const snap = (s: number) => Math.round(s / STEP) * STEP;

  // Where the strips lie, in pixels from the Pictures track's top (92 px tall, TimelineTracks' `.lane.blocks`). Closed:
  // 16 px strips, the top band under the row number's badge, the bottom band 4 px above the tile's foot, each further
  // place in a band 9 px further in. Open: a 26 px line for each place above the track (the bottom line 4 px above it).
  const LANE = 92, THIN = 16, HIGH = 24, LOW = LANE - 4 - THIN, STEP_PX = 9, LINE = 26, GAP = 4;
  const stack = $derived(stackOf(insets));
  const room = $derived(stack.lines.length * LINE + GAP + 2);
  const lineTop = (line: number) => -GAP - (line + 1) * LINE; // from the track's top
  function topOf(c: InsetClip) {
    const p = stack.places.get(placeKey(c));
    if (!p) return 0;
    if (isOpen) return lineTop(p.line) + 1;
    return p.high ? HIGH + p.step * STEP_PX : LOW - p.step * STEP_PX;
  }

  // A drag: the clip, whether its end (trim) or itself (move), where the pointer started, how far it has gone, and
  // whether Alt is held (no snapping).
  let held = $state<{ key: string; end: boolean; x: number; dx: number; free: boolean } | null>(null);
  // Snapping (Kiva's pick A, 2026-12-14): a moved clip's start or end, or a trimmed end, lands on a row's start, the
  // end, the playhead (`snaps`, from the tracks) or another inset's start or end when within 8 px; Alt drags freely.
  // `land` is where the held clip would land now, and the time it snapped to (the blue line), for drawing and letting go.
  const NEAR_PX = 8;
  const land = $derived.by(() => {
    const c = held && insets.find((x) => keyOf(x) === held!.key);
    if (!held || !c || !pxPer) return null;
    const by = held.dx / pxPer, near = NEAR_PX / pxPer;
    const points = held.free ? [] : [...snaps, ...insets.filter((x) => x !== c).flatMap((x) => [x.start, x.start + x.seconds])];
    if (held.end) {
      const at = snapTo(c.start + c.seconds + by, points, near);
      return { start: c.start, seconds: Math.max(STEP, at === null ? snap(c.seconds + by) : at - c.start), at, line: stack.places.get(placeKey(c))?.line ?? 0 };
    }
    const a = snapTo(c.start + by, points, near), b = snapTo(c.start + c.seconds + by, points, near);
    const useA = a !== null && (b === null || Math.abs(a - c.start - by) <= Math.abs(b - c.start - c.seconds - by));
    const start = useA ? a! : b !== null ? b - c.seconds : c.start + by;
    return { start: Math.max(0, start), seconds: c.seconds, at: useA ? a : b, line: stack.places.get(placeKey(c))?.line ?? 0 };
  });
  const isHeld = (c: InsetClip) => held?.key === keyOf(c) && Math.abs(held.dx) >= 4;
  function press(e: PointerEvent, c: InsetClip, end: boolean) {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (readOnly) return void (shown = true); // a tap on a closed strip opens the stack in Review too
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

  // Open while: the pointer came onto a strip and has not left the stack (the lines and the Pictures track) for a
  // quarter of a second; a strip has the keyboard's focus; a clip is held or picked. Leaving only starts the timer, so
  // the way up from a strip's rest place to its line never closes it.
  let shown = $state(false), focused = $state(false), adding = $state(false);
  let leaving: ReturnType<typeof setTimeout> | undefined;
  const CLOSE_MS = 250;
  const isOpen = $derived(insets.length > 0 && (shown || focused || adding || !!held || insets.some((c) => keyOf(c) === picked)));
  $effect(() => { open = isOpen; });
  $effect(() => () => clearTimeout(leaving));
  const enter = () => clearTimeout(leaving);
  function leave() {
    clearTimeout(leaving);
    leaving = setTimeout(() => (shown = false), CLOSE_MS);
  }
  // Keyboard focus anywhere in the stack (a strip, or Add reached with Shift+Tab) keeps it open; a mouse click's focus
  // doesn't count. A strip taken off or moved to another row leaves the page without a focusout, so after every change
  // the focus is looked for again.
  let box = $state<HTMLElement>();
  const focusIn = (e: FocusEvent) => (focused = (e.target as HTMLElement).matches(':focus-visible'));
  const focusOut = (e: FocusEvent) => { if (!box?.contains(e.relatedTarget as Node | null)) focused = false; };
  $effect(() => {
    void insets;
    if (untrack(() => focused) && !box?.contains(document.activeElement)) focused = false;
  });

  // The room grows above the track, so the tiles must not move under the pointer: where the drawer is at its full
  // height (it scrolls) or rests at the page's end, the scroll is moved by as much as the room grows or shrinks, a
  // frame at a time while it animates. Measured from the moment `open` changes (a pointer's or a key's doing), never
  // while the tracks are being made.
  let pics = $state<HTMLElement>();
  let was = false;
  $effect.pre(() => {
    if (isOpen === was) return;
    was = isOpen;
    const el = pics;
    if (!el) return;
    const base = el.getBoundingClientRect().top, until = performance.now() + 400;
    let frame = requestAnimationFrame(function hold() {
      const off = el.getBoundingClientRect().top - base;
      if (Math.abs(off) >= 0.5) scrollBy(el, off);
      if (performance.now() < until) frame = requestAnimationFrame(hold);
    });
    return () => cancelAnimationFrame(frame);
  });
  function scrollBy(el: HTMLElement, by: number) {
    for (let box = el.parentElement; box; box = box.parentElement) {
      if (box.scrollHeight <= box.clientHeight || !/auto|scroll/.test(getComputedStyle(box).overflowY)) continue;
      const before = box.scrollTop;
      box.scrollTop += by;
      by -= box.scrollTop - before;
      if (Math.abs(by) < 0.5) return;
    }
    window.scrollBy(0, by);
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="stack" bind:this={box} class:open={isOpen} data-open={isOpen} onpointerenter={enter} onpointerleave={leave} onfocusin={focusIn} onfocusout={focusOut}>
  <div class="room" style:height="{isOpen ? room : 0}px" role="group" aria-label="Clips on top">
    {#if isOpen}
      {#each stack.lines as l, i (l.key)}
        <div class="line" style:top="{room + lineTop(i)}px"><span class="place">{l.words}</span></div>
      {/each}
    {/if}
    <!-- Add stays on the page while the stack is closed (hidden): its menu is drawn on <body>, and the file it asks for
         comes back to its hidden input after the stack may have closed. -->
    {#if !readOnly && insets.length}
      <div class="line addline" class:hidden={!isOpen} style:top="{room + lineTop(Math.max(0, stack.lines.length - 1))}px">
        <span class="add"><InsetAdd what="a clip on top" {onAdd} {onReuse} bind:busy={adding} /></span>
      </div>
    {/if}
  </div>
  <div class="pics" bind:this={pics}>
    {@render children()}
    <div class="layer">
      {#each insets as c (keyOf(c))}
        {@const name = c.path.split('/').at(-1)}
        <button class="clip" class:on={picked === keyOf(c)} class:held={held?.key === keyOf(c)} data-inset={c.path}
          style:left="{pct(isHeld(c) && land ? land.start : c.start)}%" style:width="{pct(isHeld(c) && land ? land.seconds : c.seconds)}%" style:top="{topOf(c)}px"
          aria-label="Inset {name}, {secs(c.start)} in, for {secs(c.seconds)}{readOnly ? '' : ': drag to move, its end to trim'}" aria-pressed={picked === keyOf(c)}
          onpointerenter={() => (shown = true)} onpointerdown={(e) => press(e, c, false)} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)} onkeydown={(e) => key(e, c)}
          {@attach acts(() => [
            { name: 'Show its row', run: () => onShow(c) },
            !readOnly && !!c.for && { name: 'Back to its own length', run: () => onTrim(c, 0) },
            '-' as const,
            !readOnly && { name: 'Remove', run: () => { onDrop(c); picked = ''; }, danger: true },
          ])}>
          {#if small[c.path]}<img src={small[c.path]} alt="" />{:else}<span class="dot"></span>{/if}
          <span class="label"><span data-hide>{name}</span> <small>{secs(isHeld(c) && land ? land.seconds : c.seconds)}</small></span>
          {#if !readOnly}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <span class="end" title="Drag to trim" onpointerdown={(e) => press(e, c, true)} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)}></span>
          {/if}
        </button>
      {/each}
      {#if land && land.at !== null && held && Math.abs(held.dx) >= 4}<span class="snapped" data-snapped style:left="{pct(land.at)}%" style:top="{lineTop(land.line) - 3}px"></span>{/if}
    </div>
  </div>
</div>

<style>
  .stack { position: relative; }
  /* The room for the open lines: a spacer that grows from nothing above the Pictures track. The drawer is anchored to
     the screen's foot, so it grows upward and the tiles hold still. */
  .room { position: relative; overflow: hidden; transition: height 0.18s ease; }
  .line { position: absolute; left: 0; right: 0; height: 24px; display: flex; align-items: center; border-radius: var(--radius-m); background: var(--surface); }
  .place { position: sticky; left: 0; padding: 0 8px; font-size: var(--text-xs); color: var(--muted); white-space: nowrap; }
  .addline { background: none; pointer-events: none; }
  .addline.hidden { visibility: hidden; }
  .add { pointer-events: auto; position: sticky; right: 0; margin-left: auto; z-index: 6; display: inline-flex; padding: 0 2px; background: var(--surface); }
  .pics { position: relative; }
  /* The strips' layer: no box of its own, so a click on a tile still picks its row; only the strips take clicks. */
  .layer { position: absolute; left: 0; right: 0; top: 0; height: 0; z-index: 5; }
  .clip { position: absolute; height: 16px; display: flex; align-items: center; gap: 6px; padding: 0 10px 0 1px; box-sizing: border-box; border: 1.5px solid var(--ground); border-radius: var(--radius-m); background: var(--accent-tint); box-shadow: inset 0 0 0 1px var(--accent-line); color: var(--accent-dark); font-size: var(--text-xs); font-weight: 600; white-space: nowrap; overflow: hidden; text-align: left; cursor: pointer; touch-action: none; transition: top 0.18s ease, height 0.18s ease; }
  .open .clip { height: 24px; cursor: grab; }
  .clip.on { box-shadow: inset 0 0 0 2px var(--accent); }
  .clip.held { cursor: grabbing; opacity: 0.85; }
  .clip img, .dot { height: calc(100% - 2px); aspect-ratio: 16 / 9; object-fit: cover; border-radius: var(--radius-s); flex: none; }
  .dot { background: var(--accent-line); }
  /* Closed, a strip is its still only; its name and length show once the stack is open. */
  .label, .end { display: none; }
  .open .label { display: inline; overflow: hidden; text-overflow: ellipsis; }
  .open .end { display: block; }
  .label small { font-weight: 400; color: var(--muted); }
  .end { position: absolute; right: 0; top: 0; bottom: 0; width: 8px; cursor: ew-resize; }
  .end::after { content: ''; position: absolute; right: 3px; top: 25%; bottom: 25%; width: 2px; border-radius: var(--radius-s); background: var(--accent-line); }
  .snapped { position: absolute; height: 32px; width: 0; border-left: 2px solid var(--accent); pointer-events: none; z-index: 2; }
  @media (prefers-reduced-motion: reduce) {
    .room, .clip { transition: none; }
  }
</style>
