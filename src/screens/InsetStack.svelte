<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import IcPin from '@lucide/svelte/icons/pin';
  import IcX from '@lucide/svelte/icons/x';
  import Icon from './Icon.svelte';
  import InsetAdd from './InsetAdd.svelte';
  import { acts } from '../lib/acts';
  import { fileDrag } from '../lib/filedrag.svelte';
  import { keys } from '../lib/keys';
  import { keep, recall } from '../lib/remember';
  import { fitIn, showingAt, stackOf, trimRoom } from '../lib/insetstack';
  import { placeKey, secs, snapTo, STILL, type Inset, type InsetClip } from '../lib/timeline';

  // AS-26 (Kiva's drawing, 2026-12-16: "a main clip and then lil clips that can lie on top depending on the inset
  // place"), AS-29 (Kiva's picks the same day). The inset clips lie on the Pictures track (`children`, the tracks'
  // blocks lane) as thin strips: along the top of the tile for a place high in the picture, along the bottom for one low
  // (lib/insetstack.ts). A click on a strip picks it and opens the stack upward: a header (Pin, Add, × Close), then a
  // line above the track for each place, each clip a full bar there: click to pick it (its panel is InsetPanel.svelte),
  // drag it along its line or onto another (its place changes), drag either end to trim it; on a picked clip ← → move it
  // a tenth of a second, Shift+← → trim it, Delete takes it off. No two clips overlap in one line. Files dragged in from
  // the computer drop onto a line at the pointer. Closed, a "Now" badge by the playhead picks a clip on show.
  // `picked`: the picked clip's key (`<row id>/<n>`); `open`: whether the stack is open (the tracks hide a tile's hover
  // text meanwhile); `pointed`: the clip under the pointer (the preview outlines its box). Read only (Review): the strips
  // and the opening, nothing changes.
  type Place = Pick<Inset, 'corner' | 'size' | 'box'>;
  let { insets, pct, pxPer, small, readOnly, picked = $bindable(), open = $bindable(false), pointed = $bindable(null), snaps = [], at = null, end, children,
    onPlace, onTrim, onDrop, onAdd, onReuse, onShow, onDropFile }: {
    insets: InsetClip[]; pct: (seconds: number) => number; pxPer: number; small: Record<string, string>; readOnly: boolean; picked: string; open?: boolean;
    pointed?: InsetClip | null; snaps?: number[]; at?: number | null; end: number; children: Snippet;
    onPlace: (clip: InsetClip, start: number, change: Partial<Inset>) => void; onTrim: (clip: InsetClip, seconds: number) => void; onDrop: (clip: InsetClip) => void;
    onAdd: (file: File) => void; onReuse: () => void; onShow: (clip: InsetClip) => void; onDropFile: (file: File, start: number, place: Place | null) => void;
  } = $props();

  const keyOf = (c: InsetClip) => `${c.id}/${c.n}`;
  // The clip under the pointer, by key: every change makes the clips again, and one taken off never sends a
  // pointerleave, so `pointed` is looked up afresh (and goes when its clip does).
  let pointing = $state('');
  $effect(() => { pointed = (pointing && insets.find((c) => keyOf(c) === pointing)) || null; });
  const point = (c: InsetClip) => (pointing = keyOf(c));
  const unpoint = (c: InsetClip) => pointing === keyOf(c) && (pointing = '');
  const STEP = 0.1;
  const snap = (s: number) => Math.round(s / STEP) * STEP;

  // Where the strips lie, in pixels from the Pictures track's top (92 px tall, TimelineTracks' `.lane.blocks`). Closed:
  // 16 px strips, the top band under the row number's badge, the bottom band 4 px above the tile's foot, each further
  // place in a band 9 px further in. Open: a 26 px line for each place above the track (the bottom line 4 px above it),
  // under a 28 px header.
  const LANE = 92, THIN = 16, HIGH = 24, LOW = LANE - 4 - THIN, STEP_PX = 9, LINE = 26, GAP = 4, HEAD = 28;
  const stack = $derived(stackOf(insets));
  const room = $derived(HEAD + stack.lines.length * LINE + GAP + 2);
  const lineTop = (line: number) => -GAP - (line + 1) * LINE; // from the track's top
  const lineOf = (c: InsetClip) => stack.places.get(placeKey(c))?.line ?? 0;
  function topOf(c: InsetClip) {
    const p = stack.places.get(placeKey(c));
    if (!p) return 0;
    if (isOpen) return lineTop(p.line) + 1;
    return p.high ? HIGH + p.step * STEP_PX : LOW - p.step * STEP_PX;
  }
  // The line under a point `y` px below the track's top: the nearest one (below the lines, the bottom one).
  const lineAtY = (y: number) => Math.min(stack.lines.length - 1, Math.max(0, Math.floor((-GAP - y) / LINE)));
  const inLine = (line: number, but?: InsetClip) => insets.filter((x) => x !== but && placeKey(x) === stack.lines[line]?.key);

  // A drag: the clip, what is held (the clip itself, or its left or right end), where the pointer started, how far it
  // has gone, and whether Alt is held (no snapping).
  type Held = { key: string; kind: 'move' | 'left' | 'right'; x: number; y: number; dx: number; dy: number; top: number; free: boolean; open: boolean };
  let held = $state<Held | null>(null);
  // Snapping (Kiva's pick A, 2026-12-14): a moved clip's start or end, or a trimmed end, lands on a row's start, the
  // end, the playhead (`snaps`, from the tracks) or another inset's start or end when within 8 px; Alt drags freely.
  // Then (AS-29) no overlaps in a line: a moved clip slides to the nearest free gap of the line under the pointer (no
  // gap long enough: `start` null, nothing changes), a trimmed end stops at the next clip in its line.
  // `land` is where the held clip would land now, its line, and the time it snapped to (the blue line).
  const NEAR_PX = 8;
  // The latest a clip may start: the tracks keep it half a second before the script's end (TimelineTracks `moveInset`).
  const latest = $derived(Math.max(0, end - 0.5));
  const pointsBut = (c: InsetClip | null) => [...snaps, ...insets.filter((x) => x !== c).flatMap((x) => [x.start, x.start + x.seconds])];
  type Land = { start: number | null; seconds: number; at: number | null; line: number };
  const land = $derived.by((): Land | null => {
    const c = held && insets.find((x) => keyOf(x) === held!.key);
    if (!held || !c || !pxPer) return null;
    const by = held.dx / pxPer, near = NEAR_PX / pxPer, points = held.free ? [] : pointsBut(c), stop = c.start + c.seconds;
    if (held.kind !== 'move') {
      const line = lineOf(c), r = trimRoom(inLine(line, c), c, end);
      if (held.kind === 'right') {
        const at = snapTo(stop + by, points, near);
        const to = Math.min(r.max, Math.max(c.start + STEP, at ?? c.start + snap(c.seconds + by)));
        return { start: c.start, seconds: to - c.start, at: at !== null && Math.abs(at - to) < 1e-6 ? at : null, line };
      }
      const at = snapTo(c.start + by, points, near);
      const from = Math.min(stop - STEP, Math.max(r.min, at ?? c.start + by));
      return { start: from, seconds: stop - from, at: at !== null && Math.abs(at - from) < 1e-6 ? at : null, line };
    }
    const line = lineAtY(held.top + held.dy + LINE / 2);
    const a = snapTo(c.start + by, points, near), b = snapTo(stop + by, points, near);
    const useA = a !== null && (b === null || Math.abs(a - c.start - by) <= Math.abs(b - stop - by));
    const want = Math.max(0, useA ? a! : b !== null ? b - c.seconds : c.start + by);
    const start = fitIn(inLine(line, c), want, c.seconds, latest);
    const slid = start === null || Math.abs(start - want) > 1e-6;
    return { start, seconds: c.seconds, at: slid ? null : useA ? a : b, line };
  });
  const moved = (h: Held | null) => !!h && Math.hypot(h.dx, h.dy) >= 4;
  const isHeld = (c: InsetClip) => held?.key === keyOf(c) && moved(held);
  function press(e: PointerEvent, c: InsetClip, kind: Held['kind']) {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (readOnly) return void (shown = true); // a tap on a closed strip opens the stack in Review too
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    held = { key: keyOf(c), kind, x: e.clientX, y: e.clientY, dx: 0, dy: 0, top: topOf(c), free: e.altKey, open: isOpen };
  }
  // Closed, a strip only picks (and opens): it moves once it is on its line (`open` when pressed: holding a clip keeps
  // the stack open, so `isOpen` can't tell).
  const drag = (e: PointerEvent) => held?.open && ((held.dx = e.clientX - held.x), (held.dy = held.kind === 'move' ? e.clientY - held.y : 0), (held.free = e.altKey));
  function letGo(c: InsetClip) {
    const h = held, l = land;
    held = null;
    if (!h) return;
    if (!moved(h) || !l) {
      shown = true;
      picked = picked === keyOf(c) ? '' : keyOf(c);
      return;
    }
    if (l.start === null) return; // no room in that line: nothing changes
    picked = keyOf(c);
    if (h.kind === 'right') return onTrim(c, l.seconds);
    if (h.kind === 'left') return onPlace(c, l.start, { for: l.seconds, stops: false });
    const to = stack.lines[l.line];
    onPlace(c, l.start, to && to.key !== placeKey(c) ? { corner: to.place.corner, size: to.place.size, box: to.place.box } : {});
  }
  function key(e: KeyboardEvent, c: InsetClip) {
    if (readOnly) return;
    const by = e.key === 'ArrowLeft' ? -STEP : e.key === 'ArrowRight' ? STEP : 0;
    if (by) {
      e.preventDefault();
      // No overlaps in a line here either: a trim stops at the next clip, a move into another clip does nothing.
      const others = inLine(lineOf(c), c);
      if (e.shiftKey) return onTrim(c, Math.max(STEP, Math.min(trimRoom(others, c, end).max - c.start, snap(c.seconds + by))));
      const to = Math.max(0, c.start + by);
      if (fitIn(others, to, c.seconds, latest) === to) onPlace(c, to, {});
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onDrop(c);
      picked = '';
    }
  }

  // Open (AS-29, Kiva's pick B: on a click only, never on pointing): after a click on a strip or a Now chip, until Esc,
  // × Close or a press outside, or the pointer leaving it for a quarter of a second unless pinned or a clip is picked;
  // while a strip has the keyboard's focus; while a clip is held or files are dragged over it.
  let shown = $state(false), focused = $state(false), adding = $state(false), dropping = $state<{ start: number | null; line: number } | null>(null);
  const PIN = 'inset-stack-pinned';
  let pinned = $state(recall(PIN) === '1');
  function pin() {
    pinned = !pinned;
    keep(PIN, pinned ? '1' : '');
  }
  let leaving: ReturnType<typeof setTimeout> | undefined;
  const CLOSE_MS = 250;
  const pickedHere = $derived(insets.some((c) => keyOf(c) === picked));
  const isOpen = $derived(insets.length > 0 && (shown || pickedHere || focused || adding || !!held || !!dropping));
  $effect(() => { open = isOpen; });
  $effect(() => () => clearTimeout(leaving));
  const enter = () => clearTimeout(leaving);
  function leave() {
    clearTimeout(leaving);
    leaving = setTimeout(() => { if (!pinned && !pickedHere) shown = false; }, CLOSE_MS);
  }
  function close() {
    clearTimeout(leaving);
    shown = false;
    held = null;
    if (pickedHere) picked = '';
    pointing = '';
    dropping = null;
  }
  // Esc: a drag is called off first, then the stack closes (keys go through lib/keys, AR-6).
  $effect(() => {
    if (!isOpen) return;
    return keys.on({ Escape: () => (held ? ((held = null), true) : (close(), true)) });
  });
  // A press anywhere outside the stack closes it: not on a menu drawn on <body> (Add's, a right-click list), a window
  // (Reuse a file), nor the picked clip's panel (`data-stack-keeps`). Not lib/outside.ts: those are found by kind, not
  // by one box.
  $effect(() => {
    if (!isOpen) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t?.closest || box?.querySelector('.room')?.contains(t) || t.closest('.clip, [data-stack-keeps], [role="menu"], dialog, [role="dialog"]')) return;
      close();
    };
    window.addEventListener('pointerdown', away);
    return () => window.removeEventListener('pointerdown', away);
  });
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

  // Files dragged in from the computer (AS-29): over the stack it opens, a dashed box shows where the file lands (on
  // the line under the pointer, at the pointer, snapped and slid as a moved clip is), and the drop adds it there.
  // Only a picture or a video (as Add's file chooser), and only onto lines there are: a script with no clips on top
  // yet adds its first with Add.
  const CLIP_FILE = /^(image|video)\//;
  const carries = (e: DragEvent) => !readOnly && !!stack.lines.length && !!e.dataTransfer?.types.includes('Files')
    && [...e.dataTransfer.items].every((i) => i.kind !== 'file' || CLIP_FILE.test(i.type));
  function over(e: DragEvent) {
    if (!carries(e) || !pics || !pxPer) return;
    e.preventDefault();
    e.dataTransfer!.dropEffect = 'copy';
    clearTimeout(leaving);
    const r = pics.getBoundingClientRect(), t = Math.max(0, (e.clientX - r.left) / pxPer);
    const line = lineAtY(e.clientY - r.top), near = NEAR_PX / pxPer;
    const a = e.altKey ? null : snapTo(t, pointsBut(null), near);
    dropping = { start: fitIn(inLine(line), a ?? t, STILL, latest), line };
  }
  // A drag that ends elsewhere (dropped on a row, Esc, out of the window) may never send this box a dragleave.
  $effect(() => { if (!fileDrag.on) dropping = null; });
  function out(e: DragEvent) {
    if (!box?.contains(e.relatedTarget as Node | null)) dropping = null;
  }
  function drop(e: DragEvent) {
    if (!carries(e)) return;
    e.preventDefault();
    const d = dropping, file = e.dataTransfer?.files[0];
    dropping = null;
    if (!d || d.start === null || !file || !CLIP_FILE.test(file.type)) return;
    shown = true;
    onDropFile(file, d.start, stack.lines[d.line]?.place ?? null);
  }

  // The "Now at the playhead" badge (AS-29, Kiva's pick): while closed, beside the playhead, a chip for each clip on
  // show there, front first; a click picks it (and opens the stack).
  const now = $derived(at === null || isOpen ? [] : showingAt(insets, at));
  const nowLeft = $derived(at !== null && pct(at) > 80);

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
<div class="stack" bind:this={box} class:open={isOpen} data-open={isOpen} onpointerenter={enter} onpointerleave={leave} onfocusin={focusIn} onfocusout={focusOut}
  ondragenter={over} ondragover={over} ondragleave={out} ondrop={drop}>
  <div class="room" style:height="{isOpen ? room : 0}px" role="group" aria-label="Clips on top">
    {#if isOpen}
      {#each stack.lines as l, i (l.key)}
        <div class="line" class:target={(held?.kind === 'move' && moved(held) && land?.line === i) || dropping?.line === i} class:full={(held?.kind === 'move' && land?.line === i && land.start === null) || (dropping?.line === i && dropping.start === null)}
          style:top="{room + lineTop(i)}px"><span class="place">{l.words}</span></div>
      {/each}
    {/if}
    <!-- The header: Pin, Add and × Close. Add stays on the page while the stack is closed (hidden): its menu is drawn on
         <body>, and the file it asks for comes back to its hidden input after the stack may have closed. -->
    {#if insets.length}
      <div class="head" class:hidden={!isOpen}>
        {#if !readOnly}
          <button class="tool" class:pinned aria-pressed={pinned} title={pinned ? 'Pinned: stays open while you work' : 'Keep it open while you work'} onclick={pin}><Icon of={IcPin} on={pinned} /> {pinned ? 'Pinned' : 'Pin'}</button>
          <span class="add"><InsetAdd what="a clip on top" {onAdd} {onReuse} bind:busy={adding} /></span>
        {/if}
        <button class="tool" aria-label="Close the clips on top" title="Close (Esc)" onclick={close}><Icon of={IcX} /> Close</button>
      </div>
    {/if}
  </div>
  <div class="pics" bind:this={pics}>
    {@render children()}
    <div class="layer">
      {#each insets as c (keyOf(c))}
        {@const name = c.path.split('/').at(-1)}
        {@const lifted = isHeld(c) && held?.kind === 'move'}
        {@const trimmed = isHeld(c) && held?.kind !== 'move' && land}
        <button class="clip" class:on={picked === keyOf(c)} class:held={held?.key === keyOf(c)} class:lifted data-inset={c.path}
          style:left="{pct(trimmed ? trimmed.start! : c.start)}%" style:width="{pct(trimmed ? trimmed.seconds : c.seconds)}%" style:top="{topOf(c)}px"
          style:transform={lifted && held ? `translate(${held.dx}px, ${held.dy}px)` : null}
          aria-label="Inset {name}, {secs(c.start)} in, for {secs(c.seconds)}{readOnly ? '' : ': drag to move, its ends to trim'}" aria-pressed={picked === keyOf(c)}
          title={isOpen ? undefined : `${name} · ${secs(c.seconds)} · ${stack.lines[lineOf(c)]?.words ?? ''}: click to open`}
          onpointerenter={() => point(c)} onpointerleave={() => unpoint(c)}
          onpointerdown={(e) => press(e, c, 'move')} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)} onkeydown={(e) => key(e, c)}
          {@attach acts(() => [
            { name: 'Show its row', run: () => onShow(c) },
            !readOnly && !!c.for && { name: 'Back to its own length', run: () => onTrim(c, 0) },
            '-' as const,
            !readOnly && { name: 'Remove', run: () => { onDrop(c); picked = ''; }, danger: true },
          ])}>
          {#if !readOnly}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <span class="end left" title="Drag to trim the start" onpointerdown={(e) => press(e, c, 'left')} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)}></span>
          {/if}
          {#if small[c.path]}<img src={small[c.path]} alt="" />{:else}<span class="dot"></span>{/if}
          <span class="label"><span data-hide>{name}</span> <small>{secs(trimmed ? trimmed.seconds : c.seconds)}</small></span>
          {#if !readOnly}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <span class="end right" title="Drag to trim the end" onpointerdown={(e) => press(e, c, 'right')} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)}></span>
          {/if}
        </button>
      {/each}
      {#if held?.kind === 'move' && moved(held) && land && land.start !== null}
        <span class="ghost" data-landing style:left="{pct(land.start)}%" style:width="{pct(land.seconds)}%" style:top="{lineTop(land.line) + 1}px">{secs(land.start)}</span>
      {/if}
      {#if dropping && dropping.start !== null}
        <span class="ghost" data-landing style:left="{pct(dropping.start)}%" style:width="{pct(STILL)}%" style:top="{lineTop(dropping.line) + 1}px">{secs(dropping.start)}</span>
      {/if}
      {#if land && land.at !== null && moved(held)}<span class="snapped" data-snapped style:left="{pct(land.at)}%" style:top="{lineTop(land.line) - 3}px"></span>{/if}
      {#if now.length && at !== null}
        <span class="now" class:left={nowLeft} style:left={nowLeft ? null : `calc(${pct(at)}% + 6px)`} style:right={nowLeft ? `calc(${100 - pct(at)}% + 6px)` : null} role="group" aria-label="Clips on top now">
          <span class="nowword">Now</span>
          {#each now as c (keyOf(c))}
            {@const name = c.path.split('/').at(-1)}
            <button class="chip" aria-label="Pick {name}" title={name} onclick={() => { shown = true; picked = keyOf(c); }}
              onpointerenter={() => point(c)} onpointerleave={() => unpoint(c)}>
              {#if small[c.path]}<img src={small[c.path]} alt="" />{/if}
            </button>
          {/each}
        </span>
      {/if}
    </div>
  </div>
</div>

<style>
  .stack { position: relative; }
  /* The room for the open lines: a spacer that grows from nothing above the Pictures track. The drawer is anchored to
     the screen's foot, so it grows upward and the tiles hold still. */
  .room { position: relative; overflow: hidden; transition: height 0.18s ease; }
  .line { position: absolute; left: 0; right: 0; height: 24px; display: flex; align-items: center; border-radius: var(--radius-m); background: var(--surface); }
  .line.target { background: var(--accent-tint); }
  .line.full { background: var(--danger-tint); }
  .place { position: sticky; left: 0; padding: 0 8px; font-size: var(--text-xs); color: var(--muted); white-space: nowrap; }
  .head { position: absolute; top: 0; left: 0; right: 0; height: 24px; display: flex; justify-content: flex-end; align-items: center; gap: 6px; pointer-events: none; }
  .head.hidden { visibility: hidden; }
  .head > * { pointer-events: auto; position: sticky; right: 0; }
  .add { z-index: 6; display: inline-flex; padding: 0 2px; background: var(--surface); }
  .tool { flex: none; display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 8px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); color: var(--ink-2); font-size: var(--text-xs); font-weight: 600; }
  .tool.pinned { border-color: var(--accent); background: var(--accent); color: var(--white); }
  .pics { position: relative; }
  /* The strips' layer: no box of its own, so a click on a tile still picks its row; only the strips take clicks. */
  .layer { position: absolute; left: 0; right: 0; top: 0; height: 0; z-index: 5; }
  .clip { position: absolute; height: 16px; display: flex; align-items: center; gap: 6px; padding: 0 10px 0 1px; box-sizing: border-box; border: 1.5px solid var(--ground); border-radius: var(--radius-m); background: var(--accent-tint); box-shadow: inset 0 0 0 1px var(--accent-line); color: var(--accent-dark); font-size: var(--text-xs); font-weight: 600; white-space: nowrap; overflow: hidden; text-align: left; cursor: pointer; touch-action: none; transition: top 0.18s ease, height 0.18s ease; }
  .open .clip { height: 24px; padding-left: 9px; cursor: grab; }
  .clip.on { box-shadow: inset 0 0 0 2px var(--accent); }
  .clip.held { cursor: grabbing; }
  /* Lifted: it follows the pointer above the rest, and the dashed box shows where it lands. */
  .clip.lifted { z-index: 2; opacity: 0.9; box-shadow: var(--mark-shadow), inset 0 0 0 2px var(--accent); transition: none; }
  .clip img, .dot { height: calc(100% - 2px); aspect-ratio: 16 / 9; object-fit: cover; border-radius: var(--radius-s); flex: none; }
  .dot { background: var(--accent-line); }
  /* Closed, a strip is its still only; its name, length and ends show once the stack is open. */
  .label, .end { display: none; }
  .open .label { display: inline; overflow: hidden; text-overflow: ellipsis; }
  .open .end { display: block; }
  .label small { font-weight: 400; color: var(--muted); }
  .end { position: absolute; top: 0; bottom: 0; width: 8px; cursor: ew-resize; }
  .end.left { left: 0; }
  .end.right { right: 0; }
  .end::after { content: ''; position: absolute; left: 3px; top: 25%; bottom: 25%; width: 2px; border-radius: var(--radius-s); background: var(--accent-line); }
  .ghost { position: absolute; height: 24px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; border: 2px dashed var(--accent); border-radius: var(--radius-m); background: color-mix(in srgb, var(--accent) 10%, transparent); color: var(--accent-dark); font-size: var(--text-xs); font-weight: 600; white-space: nowrap; overflow: hidden; pointer-events: none; }
  .snapped { position: absolute; height: 32px; width: 0; border-left: 2px solid var(--accent); pointer-events: none; z-index: 2; }
  .now { position: absolute; top: 4px; display: flex; align-items: center; gap: 3px; padding: 2px 4px; border-radius: var(--radius-m); background: color-mix(in srgb, var(--white) 92%, transparent); box-shadow: var(--mark-shadow); }
  .nowword { font-size: var(--text-xs); color: var(--muted); }
  .chip { flex: none; width: 24px; height: 14px; padding: 0; border: 1px solid var(--white); border-radius: var(--radius-s); background: var(--accent-line); overflow: hidden; }
  .chip img { width: 100%; height: 100%; object-fit: cover; display: block; }
  @media (prefers-reduced-motion: reduce) {
    .room, .clip { transition: none; }
  }
</style>
