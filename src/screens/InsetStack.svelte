<script lang="ts">
  import { swapActs, type SwapTo, type Way } from '../lib/swap';
  import { untrack, type Snippet } from 'svelte';
  import StackHead from './StackHead.svelte';
  import { acts } from '../lib/acts';
  import { fileDrag } from '../lib/filedrag.svelte';
  import { keys } from '../lib/keys';
  import { carried, fitIn, stackOf, trimRoom, type Outline } from '../lib/insetstack';
  import { placeKey, secs, snapTo, STILL, type Inset, type InsetClip } from '../lib/timeline';
  import { NEAR_PX } from '../lib/snaps';
  import { keepAt } from '../lib/keepat';
  import StitchLayer from './StitchLayer.svelte';
  import { without, type Anchor } from '../lib/stitch';
  import { roomy, type Side, type Spot } from '../lib/stitchspots';

  // The clips on top as strips on the Pictures track (`children`), opening upward into a line for each place (AS-26,
  // AS-29, AS-29b; what each part does and its pitfalls: InsetStack.md). `picked`: the picked clip's key
  // (`<row id>/<n>`); `pickedLine`: the chosen line; `open`: whether it is open (the tracks hide a tile's hover text
  // meanwhile); `pointed`: the place the preview outlines; `layers`: the script's, front first, changed by `onLayers`.
  type Place = Pick<Inset, 'corner' | 'size' | 'box'>;
  let { insets, layers = [], pickedLine = $bindable(''), pct, pxPer, small, readOnly, picked = $bindable(), open = $bindable(false), always = false, lift = $bindable(0), pointed = $bindable(null), snaps = [], end, children,
    onPlace, onTrim, onDrop, onAdd, onReuse, onShow, onDropFile, onLayers, waysOf = () => [], onSwap = () => {}, spots = [], lengthOf = () => undefined, picking = $bindable(null), onStitch = () => {} }: {
    insets: InsetClip[]; layers?: string[]; pct: (seconds: number) => number; pxPer: number; small: Record<string, string>; readOnly: boolean; picked: string; open?: boolean; always?: boolean; lift?: number;
    pointed?: Outline | null; pickedLine?: string; snaps?: number[]; end: number; children: Snippet; onLayers: (keys: string[]) => void;
    onPlace: (clip: InsetClip, start: number, change: Partial<Inset>) => void; onTrim: (clip: InsetClip, seconds: number) => void; onDrop: (clip: InsetClip) => void;
    onAdd: (files: File[]) => void; onReuse: () => void; onShow: (clip: InsetClip) => void; onDropFile: (file: File, start: number, place: Place | null) => void;
    waysOf?: (clip: InsetClip) => Way[]; onSwap?: (clip: InsetClip, to: SwapTo) => void; // Use as (lib/swap.ts) on a right-click
    // Stitches (SW-1b, StitchLayer.svelte): the spots an end can hold on to, a video's own length (a dragged end that
    // keeps its speed stops there), the end being picked (also from the panel), and a stitch made, let go or dragged.
    spots?: Spot[]; lengthOf?: (clip: InsetClip) => number | undefined; picking?: { key: string; side: Side } | null;
    onStitch?: (clip: InsetClip, side: Side, a: Anchor | null, keep?: number) => void; } = $props();

  const keyOf = (c: InsetClip) => `${c.id}/${c.n}`;
  // The clip under the pointer, by key: every change makes the clips again, and one taken off never sends a
  // pointerleave, so `pointed` is looked up afresh (and goes when its clip does).
  let pointing = $state('');
  $effect(() => {
    const hovered = pointing ? insets.find((x) => keyOf(x) === pointing) : undefined, c = hovered || (picked && insets.find((x) => keyOf(x) === picked));
    const l = c ? stack.lines[lineOf(c)] : isOpen ? stack.lines.find((x) => x.key === pickedLine) : undefined;
    pointed = l ? { key: l.key, place: l.place, clip: c ? keyOf(c) : null, hover: !!hovered } : null;
  });
  const point = (c: InsetClip) => (pointing = keyOf(c));
  const unpoint = (c: InsetClip) => pointing === keyOf(c) && (pointing = '');
  const STEP = 0.1;
  const snap = (s: number) => Math.round(s / STEP) * STEP;

  // Where the strips lie, in pixels from the Pictures track's top (92 px tall, TimelineTracks' `.lane.blocks`). Closed:
  // 16 px strips, the top band under the row number's badge, the bottom band 4 px above the tile's foot, each further
  // place in a band 9 px further in. Open: a 26 px line for each place above the track (the bottom line 4 px above it),
  // under a 28 px header.
  const LANE = 92, THIN = 16, HIGH = 24, LOW = LANE - 4 - THIN, STEP_PX = 9, LINE = 26, GAP = 4, HEAD = 28;
  const stack = $derived(stackOf(insets, layers));
  const room = $derived(HEAD + stack.lines.length * LINE + GAP + 2);
  const lineTop = (line: number) => -GAP - (line + 1) * LINE; // from the track's top
  const lineOf = (c: InsetClip) => stack.places.get(placeKey(c))?.line ?? 0;
  function topOf(c: InsetClip) {
    const p = stack.places.get(placeKey(c));
    if (!p) return 0;
    if (isOpen) return topOfLine(placeKey(c)) + 1;
    return p.high ? HIGH + p.step * STEP_PX : LOW - p.step * STEP_PX;
  }
  // The line under a point `y` px below the track's top: the nearest one (below the lines, the bottom one).
  const lineAtY = (y: number) => Math.min(stack.lines.length - 1, Math.max(0, Math.floor((-GAP - y) / LINE)));
  const inLine = (line: number, but?: InsetClip) => insets.filter((x) => x !== but && placeKey(x) === stack.lines[line]?.key);

  // AS-29b: a line picked up by its name (`lifting`): it follows the pointer, the others slide to make room (`order`,
  // bottom first, as it would land), and its clips go with it. A press without a drag picks the line (`pickedLine`):
  // its place is outlined on the preview, where a place set by hand can be dragged.
  let lifting = $state<{ key: string; from: number; y: number; dy: number } | null>(null);
  const liftBy = (l: NonNullable<typeof lifting>) => Math.max(-(stack.lines.length - 1 - l.from) * LINE, Math.min(l.from * LINE, l.dy));
  const keysNow = $derived(stack.lines.map((l) => l.key));
  const order = $derived(!lifting || Math.abs(lifting.dy) < 4 ? keysNow : carried(keysNow, lifting.from, Math.round(-liftBy(lifting) / LINE)));
  const topOfLine = (key: string) => (lifting?.key === key && Math.abs(lifting.dy) >= 4 ? lineTop(lifting.from) + liftBy(lifting) : lineTop(order.indexOf(key)));
  const frontFirst = (keys: string[]) => [...keys].reverse();
  function liftLine(e: PointerEvent, key: string, from: number) {
    if (e.button !== 0 || readOnly || (e.target as Element).closest('button')) return; // its ↑ ↓ ×
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    lifting = { key, from, y: e.clientY, dy: 0 };
  }
  const carryLine = (e: PointerEvent) => lifting && (lifting.dy = e.clientY - lifting.y);
  function dropLine() {
    const l = lifting, to = order;
    lifting = null;
    if (!l) return;
    if (Math.abs(l.dy) < 4) {
      if (pickedHere) picked = ''; // one thing chosen at a time: the line, or a clip
      return void (pickedLine = pickedLine === l.key ? '' : l.key);
    }
    if (to.indexOf(l.key) !== l.from) onLayers(frontFirst(to));
  }
  // ↑ ↓ on a line's name: one line further in front, or further back.
  function shift(key: string, by: number) {
    const i = keysNow.indexOf(key);
    if (i + by >= 0 && i + by < keysNow.length) onLayers(frontFirst(carried(keysNow, i, by)));
  }
  // A picked line keeps the stack open (its place is being moved on the preview); one gone (its place moved) is unpicked.
  $effect(() => { if (pickedLine && !stack.lines.some((l) => l.key === pickedLine)) pickedLine = ''; });
  const chosen = $derived(stack.lines.find((l) => insets.some((c) => keyOf(c) === picked && placeKey(c) === l.key)) ?? stack.lines.find((l) => l.key === pickedLine));
  const emptyLine = (key: string) => !insets.some((c) => placeKey(c) === key);
  const dropEmpty = (key: string) => onLayers(frontFirst(keysNow).filter((k) => k !== key));

  // A drag: the clip, what is held (the clip itself, or its left or right end), where the pointer started, how far it
  // has gone, and whether Alt is held (no snapping).
  type Held = { key: string; kind: 'move' | 'left' | 'right'; x: number; y: number; dx: number; dy: number; top: number; free: boolean; open: boolean; cy: number; spot: { t: number; a: Anchor } | null };
  let held = $state<Held | null>(null);
  // Snapping (Kiva's pick A, 2026-12-14): a moved clip's start or end, or a trimmed end, lands on a row's start, the
  // end, the playhead (`snaps`, from the tracks) or another inset's start or end when within 8 px; Alt drags freely.
  // Then (AS-29) no overlaps in a line: a moved clip slides to the nearest free gap of the line under the pointer (no
  // gap long enough: `start` null, nothing changes), a trimmed end stops at the next clip in its line.
  // `land` is where the held clip would land now, its line, and the time it snapped to (the blue line).
  // The latest a clip may start: the tracks keep it half a second before the script's end (TimelineTracks `moveInset`).
  const latest = $derived(Math.max(0, end - 0.5));
  const pointsBut = (c: InsetClip | null) => [...snaps, ...insets.filter((x) => x !== c).flatMap((x) => [x.start, x.start + x.seconds])];
  type Land = { start: number | null; seconds: number; at: number | null; line: number };
  const land = $derived.by((): Land | null => {
    const c = held && insets.find((x) => keyOf(x) === held!.key);
    if (!held || !c || !pxPer) return null;
    const by = held.dx / pxPer, near = NEAR_PX / pxPer, points = held.free ? [] : pointsBut(c), stop = c.start + c.seconds;
    if (held.kind !== 'move') {
      const line = lineOf(c), r = trimRoom(inLine(line, c), c, end), own = c.video && !c.stitch?.fits ? lengthOf(c) : undefined;
      // Over a stitch spot the end locks onto it; else a video keeping its speed stops at its own length (Kiva 18:02Z).
      if (held.spot) return { start: held.kind === 'right' ? c.start : Math.min(stop - STEP, held.spot.t), seconds: held.kind === 'right' ? Math.max(STEP, held.spot.t - c.start) : stop - Math.min(stop - STEP, held.spot.t), at: null, line };
      if (held.kind === 'right') {
        const at = snapTo(stop + by, points, near);
        const to = Math.min(r.max, own ? c.start + own : Infinity, Math.max(c.start + STEP, at ?? c.start + snap(c.seconds + by)));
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
    const start = fitIn(inLine(line, c), want, c.seconds, Math.min(latest, Math.max(0, end - c.seconds))); // the whole clip before the script's end (Kiva 18:14Z)
    const slid = start === null || Math.abs(start - want) > 1e-6;
    return { start, seconds: c.seconds, at: slid ? null : useA ? a : b, line };
  });
  // An end counts as dragged after 8 px (Kiva 18:02Z), so a click on it starts a stitch; a clip after 4.
  const moved = (h: Held | null) => !!h && Math.hypot(h.dx, h.kind === 'move' ? h.dy : h.cy) >= (h.kind === 'move' ? 4 : 8);
  const isHeld = (c: InsetClip) => held?.key === keyOf(c) && moved(held);
  function press(e: PointerEvent, c: InsetClip, kind: Held['kind']) {
    if (e.button !== 0) return;
    e.stopPropagation();
    if (readOnly) return void (shown = true); // a tap on a closed strip opens the stack in Review too
    const into = picking && insets.find((x) => keyOf(x) === picking!.key);
    if (into && kind !== 'move' && keyOf(c) !== picking!.key) return choose(into, { kind: 'clip', edge: kind === 'left' ? 'start' : 'end', path: c.path });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    held = { key: keyOf(c), kind, x: e.clientX, y: e.clientY, dx: 0, dy: 0, top: topOf(c), free: e.altKey, open: isOpen, cy: 0, spot: null };
  }
  // Closed, a strip only picks (and opens): it moves once it is on its line (`open` when pressed: holding a clip keeps
  // the stack open, so `isOpen` can't tell).
  function drag(e: PointerEvent) {
    if (!held?.open) return;
    Object.assign(held, { dx: e.clientX - held.x, dy: held.kind === 'move' ? e.clientY - held.y : 0, cy: e.clientY - held.y, free: e.altKey });
    if (held.kind !== 'move') held.spot = moved(held) ? spotAt(e.clientX, e.clientY, held.key) : null;
  }
  // The stitch spot under the pointer while an end is dragged: a word, a row's edge, another clip's end (SW-1b). An
  // end let go there is stitched to it (Kiva 16:07Z); dropped anywhere else it stays free.
  function spotAt(x: number, y: number, self: string): Held['spot'] {
    const c = insets.find((i) => keyOf(i) === self);
    for (const el of document.elementsFromPoint(x, y) as HTMLElement[]) {
      const s = el.dataset.spot && spots.find((p) => p.id === el.dataset.spot);
      if (s && c) return { t: s.t, a: s.anchor(c.id) };
      const [k, side] = (el.dataset.clipEnd ?? '').split(' '), o = k && k !== self ? insets.find((i) => keyOf(i) === k) : undefined;
      if (o) return { t: side === 'start' ? o.start : o.start + o.seconds, a: { kind: 'clip', edge: side as Side, path: o.path } };
    }
    return null;
  }
  // A stitch picked by clicks: an end, then what it holds on to (the clip's panel starts one too). Esc stops it.
  function choose(c: InsetClip, a: Anchor) {
    const side = picking!.side;
    picking = null;
    onStitch(c, side, a);
  }
  const pickSpot = (s: Spot) => { const c = picking && insets.find((x) => keyOf(x) === picking!.key); if (c) choose(c, s.anchor(c.id)); };
  $effect(() => { if (picking) return keys.on({ Escape: () => ((picking = null), true) }); });
  // A double-click on a stitched end unstitches it (Kiva 16:05Z); Ctrl+Z brings it back.
  function unstitch(c: InsetClip, side: Side) {
    picking = null;
    if (side === 'start' ? c.stitch?.from : c.stitch?.to) onStitch(c, side, null);
  }
  function letGo(c: InsetClip) {
    const h = held, l = land;
    held = null;
    if (!h) return;
    const side: Side = h.kind === 'left' ? 'start' : 'end';
    if (!moved(h) && h.kind !== 'move' && h.open) { // a click on an end: pick what it holds on to (again: stop)
      picked = keyOf(c);
      return void (picking = picking?.key === keyOf(c) && picking.side === side ? null : { key: keyOf(c), side });
    }
    if (!moved(h) || !l) {
      shown = true;
      pickedLine = '';
      picked = picked === keyOf(c) ? '' : keyOf(c);
      return;
    }
    if (l.start === null) return; // no room in that line: nothing changes
    picked = keyOf(c);
    // Dropped on a spot it is stitched there (a start dropped so keeps its end where the drag showed it).
    if (h.spot) return onStitch(c, side, h.spot.a, side === 'start' && !c.stitch?.to ? l.seconds : undefined);
    if (h.kind !== 'move' && Math.abs(h.dx) < 8) return; // an end moved up or down only, and let go off a spot: nothing changes
    // A dragged end lets go of its stitch (Kiva 16:07Z), one Undo step; a moved clip lets go of both, keeping its length.
    if (h.kind === 'right') return c.stitch?.to ? onStitch(c, 'end', null, l.seconds) : onTrim(c, l.seconds);
    if (h.kind === 'left') return onPlace(c, l.start, { for: l.seconds, stops: false, stitch: without(c.stitch, 'start') });
    const to = stack.lines[l.line], shifted = Math.abs(l.start - c.start) > 1e-6;
    onPlace(c, l.start, { ...(to && to.key !== placeKey(c) ? { corner: to.place.corner, size: to.place.size, box: to.place.box } : {}), ...(shifted && c.stitch ? { stitch: undefined, for: Math.round(c.seconds * 10) / 10 } : {}) });
  }
  function key(e: KeyboardEvent, c: InsetClip) {
    if (readOnly) return;
    const by = e.key === 'ArrowLeft' ? -STEP : e.key === 'ArrowRight' ? STEP : 0;
    if (by) {
      e.preventDefault();
      // No overlaps in a line here either: a trim stops at the next clip, a move into another clip does nothing.
      const others = inLine(lineOf(c), c);
      // On a stitched clip the keys let go as a drag does: a trim its end's stitch, a move both (keeping its length).
      const len = Math.max(STEP, Math.min(trimRoom(others, c, end).max - c.start, snap(c.seconds + by)));
      if (e.shiftKey) return c.stitch?.to ? onStitch(c, 'end', null, len) : onTrim(c, len);
      const to = Math.max(0, c.start + by);
      if (fitIn(others, to, c.seconds, latest) === to) onPlace(c, to, c.stitch ? { stitch: undefined, for: Math.round(c.seconds * 10) / 10 } : {});
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onDrop(c);
      picked = '';
    }
  }

  // Open (AS-29, Kiva's pick B: on a click only, never on pointing): after a click on a strip or a Now chip, until Esc,
  // × Close, a click on a row's tile or a press outside the timeline (Kiva's pick, 2026-12-16: "only when you ask";
  // the pointer leaving no longer closes it, so Pin went); while a strip has the keyboard's focus; while a clip is
  // held or files are dragged over it.
  let shown = $state(false), focused = $state(false), adding = $state(false), dropping = $state<{ start: number | null; line: number } | null>(null);
  const pickedHere = $derived(insets.some((c) => keyOf(c) === picked));
  // TL-2b (Kiva's pick 2026-12-21, "Lines always there"): where the timeline fills the window (`always`: Full and Big
  // preview) the lines are part of the layout, so picking a clip moves nothing; a script with no clips on top yet
  // shows the header alone, for its Add (not in Review, which has no Add).
  const asked = $derived(shown || pickedHere || focused || adding || !!held || !!lifting || !!dropping || !!picking);
  const isOpen = $derived(always ? insets.length > 0 || !readOnly : insets.length > 0 && asked);
  $effect(() => { open = isOpen; });
  function close() {
    shown = false;
    held = null;
    lifting = null;
    pickedLine = '';
    if (pickedHere) picked = '';
    pointing = '';
    dropping = null;
    picking = null;
  }
  // Esc: a drag is called off first, then the stack closes (keys go through lib/keys, AR-6). Always open (TL-2b), it
  // has Esc only while something of its own is picked or held: the layer is then newer than the layout's own Esc
  // (back to the drawer, lib/shownas.svelte.ts), which hears the next one.
  const escapes = $derived(isOpen && (!always || asked || !!pickedLine));
  $effect(() => {
    if (!escapes) return;
    return keys.on({ Escape: () => (held || lifting ? ((held = null), (lifting = null), true) : (close(), true)) });
  });
  // A press outside the timeline closes it, or on a row's tile (which picks that row instead): never the timeline's
  // own controls (the playhead, ruler, zoom, View, Play, the scroll bar, the panel), a menu drawn on <body> (Add's, a
  // right-click list), a window (Reuse a file), nor the preview's boxes (`data-stack-keeps`). Not lib/outside.ts:
  // those are found by kind, not by one box.
  $effect(() => {
    if (!isOpen) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (!t?.closest || t.closest('.clip, [data-stack-keeps], [role="menu"], dialog, [role="dialog"]')) return;
      if (box?.closest('section')?.contains(t) && !t.closest('.blk')) return;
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

  // The "Now at the playhead" badge (NowBadge.svelte, drawn by TimelineTracks beside the playhead's dot): a click on
  // a chip picks it and opens the stack; pointing at one outlines its place on the preview.
  export function pickNow(c: InsetClip) {
    shown = true;
    picked = keyOf(c);
  }
  export const pointNow = (c: InsetClip | null) => (c ? point(c) : (pointing = ''));

  // The room grows above the track, and the tiles must never move (Kiva's pick "Steady drawer", 2026-12-16): the
  // drawer (Timeline.svelte) grows upward by `lift`, the room's height, at once (no animation). Where it can't (it
  // rests at the page's end), the page or the drawer's body is scrolled by as much as the tiles moved, in the same
  // frame, before it is drawn. Measured before each change of the room's height (opening, closing, a line more or
  // less), never while the tracks are being made.
  let pics = $state<HTMLElement>();
  const height = $derived(isOpen ? room : 0);
  let was = 0, wasAlways = false;
  $effect.pre(() => {
    if (height === was) return;
    const top = pics?.getBoundingClientRect().top;
    was = height;
    lift = height;
    // Filling the window the room is the layout's own (TL-2b): nothing is scrolled to make up for it, nor on the
    // way in or out of those layouts, where everything moves anyway.
    const filled = always || wasAlways;
    wasAlways = always;
    if (filled) return;
    // From the next frame on (`lift` reaches the drawer a turn later than the room itself, through the tracks).
    if (top !== undefined && pics) return keepAt(pics, top);
  });
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="stack" bind:this={box} class:open={isOpen} class:stitching={!!picking || (!!held && held.kind !== 'move' && moved(held))} data-open={isOpen} onfocusin={focusIn} onfocusout={focusOut}
  ondragenter={over} ondragover={over} ondragleave={out} ondrop={drop}>
  <div class="room" style:height="{isOpen ? room : 0}px" role="group" aria-label="Clips on top">
    {#if isOpen}
      {#each stack.lines as l, i (l.key)}
        {@const n = order.indexOf(l.key)}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="line" class:target={(held?.kind === 'move' && moved(held) && land?.line === i) || dropping?.line === i} class:full={(held?.kind === 'move' && land?.line === i && land.start === null) || (dropping?.line === i && dropping.start === null)}
          class:lifted={lifting?.key === l.key && Math.abs(lifting.dy) >= 4} class:chosen={pickedLine === l.key} data-line={l.key} title={readOnly ? undefined : 'Drag the line up or down: higher lines show in front'} style:top="{room + topOfLine(l.key)}px"
          onpointerdown={(e) => liftLine(e, l.key, i)} onpointermove={carryLine} onpointerup={dropLine} onpointercancel={() => (lifting = null)}>
          <!-- Its name, a tag held at the timeline's left edge in front of the clips (Kiva's pick B, 2026-12-17); a press
               goes through it to the clip or line under it. -->
          <span class="place">
            <span class="lname">{l.words}{#if n === stack.lines.length - 1 && stack.lines.length > 1}<small> · front</small>{/if}</span>
          </span>
        </div>
      {/each}
      {#if lifting && Math.abs(lifting.dy) >= 4}<span class="slot" style:top="{room + lineTop(order.indexOf(lifting.key))}px"></span>{/if}
    {/if}
    {#if insets.length || isOpen}
      <StackHead lines={stack.lines} {chosen} empty={!!chosen && emptyLine(chosen.key)} hidden={!isOpen} {readOnly} {always} bind:adding
        onShift={shift} onDropEmpty={dropEmpty} {onAdd} {onReuse} onClose={close} />
    {/if}
  </div>
  <div class="pics" bind:this={pics}>
    {@render children()}
    <div class="layer">
      {#each insets as c (keyOf(c))}
        {@const name = c.path.split('/').at(-1)}
        {@const lifted = isHeld(c) && held?.kind === 'move'}
        {@const trimmed = isHeld(c) && held?.kind !== 'move' && land}
        <button class="clip" class:on={picked === keyOf(c)} class:held={held?.key === keyOf(c)} class:lifted class:riding={lifting?.key === placeKey(c) && Math.abs(lifting.dy) >= 4} data-inset={c.path}
          style:left="{pct(trimmed ? trimmed.start! : c.start)}%" style:width="{pct(trimmed ? trimmed.seconds : c.seconds)}%" style:top="{topOf(c)}px"
          style:transform={lifted && held ? `translate(${held.dx}px, ${held.dy}px)` : null}
          aria-label="Inset {name}, {secs(c.start)} in, for {secs(c.seconds)}{readOnly ? '' : ': drag to move, its ends to trim'}" aria-pressed={picked === keyOf(c)}
          title={isOpen ? undefined : `${name} · ${secs(c.seconds)} · ${stack.lines[lineOf(c)]?.words ?? ''}: click to open`}
          onpointerenter={() => point(c)} onpointerleave={() => unpoint(c)}
          onpointerdown={(e) => press(e, c, 'move')} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)} onkeydown={(e) => key(e, c)}
          {@attach acts(() => [
            { name: 'Show its row', run: () => onShow(c) },
            !readOnly && !!c.for && !c.stitch?.to && { name: 'Back to its own length', run: () => onTrim(c, 0) },
            !readOnly && lineOf(c) < stack.lines.length - 1 && { name: 'Its line further in front', run: () => shift(placeKey(c), 1) },
            !readOnly && lineOf(c) > 0 && { name: 'Its line further back', run: () => shift(placeKey(c), -1) },
            '-' as const, ...(readOnly ? [] : [...swapActs(waysOf(c), (to) => onSwap(c, to)), '-' as const]),
            !readOnly && { name: 'Remove', run: () => { onDrop(c); picked = ''; }, danger: true },
          ])}>
          {#if !readOnly}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <span class="end left" class:sewn={!!c.stitch?.from} class:picking={picking?.key === keyOf(c) && picking.side === 'start'} data-clip-end="{keyOf(c)} start"
              title="Drag to trim the start; click it, then a word, a row’s edge or a clip’s end, to stitch it there" ondblclick={() => unstitch(c, 'start')} onpointerdown={(e) => press(e, c, 'left')} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)}></span>
          {/if}
          {#if small[c.path]}<img src={small[c.path]} alt="" />{:else}<span class="dot"></span>{/if}
          <span class="label"><span data-hide>{name}</span> <small>{secs(trimmed ? trimmed.seconds : c.seconds)}</small></span>
          {#if !readOnly}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <span class="end right" class:sewn={!!c.stitch?.to} class:picking={picking?.key === keyOf(c) && picking.side === 'end'} data-clip-end="{keyOf(c)} end"
              title="Drag to trim the end; click it, then a word, a row’s edge or a clip’s end, to stitch it there" ondblclick={() => unstitch(c, 'end')} onpointerdown={(e) => press(e, c, 'right')} onpointermove={drag} onpointerup={() => letGo(c)} onpointercancel={() => (held = null)}></span>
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
      {#if isOpen}
        {@const c = held && held.kind !== 'move' && moved(held) ? insets.find((x) => keyOf(x) === held!.key) : undefined}
        {@const name = (k: string) => insets.find((x) => keyOf(x) === k)?.path.split('/').at(-1) ?? ''}
        <StitchLayer {insets} spots={roomy(spots, pxPer)} lit={!!picking || !!c} {picked} {pct} {topOf} lane={LANE} {room} onSpot={pickSpot}
          ring={c && land && !held!.spot ? { t: held!.kind === 'right' ? land.start! + land.seconds : land.start!, y: topOf(c) + 12, dy: held!.cy } : null}
          hint={picking ? { name: name(picking.key), side: picking.side } : null} />
      {/if}
    </div>
  </div>
</div>

<style>
  .stack { position: relative; }
  /* The room for the open lines: a spacer that grows from nothing above the Pictures track. The drawer is anchored to
     the screen's foot, so it grows upward and the tiles hold still. */
  /* clip, never hidden: hidden makes it a scroll box, and the line names and the header (sticky) would stick to it,
     not to the tracks' scroll, so they scrolled away (Kiva, 2026-12-17). */
  .room { position: relative; overflow: clip; }
  .line { position: absolute; left: 0; right: 0; height: 24px; display: flex; align-items: center; border-radius: var(--radius-m); background: var(--surface); }
  .line.target { background: var(--accent-tint); }
  .line.full { background: var(--danger-tint); }
  .place { position: sticky; left: 0; z-index: 6; display: inline-flex; align-items: center; padding: 0 0 0 4px; font-size: var(--text-xs); color: var(--ink-2); font-weight: 600; white-space: nowrap; pointer-events: none; }
  .lname { padding: 2px 6px; border-radius: var(--radius-s); background: var(--white); box-shadow: 0 0 0 1px var(--line), 0 1px 3px color-mix(in srgb, var(--ink) 12%, transparent); user-select: none; }
  .open .line { cursor: grab; }
  .lname small { color: var(--accent-dark); }
  .line { transition: top 0.18s ease; }
  .line.chosen { box-shadow: inset 0 0 0 1.5px var(--accent-line); }
  .line.lifted { z-index: 1; transition: none; background: var(--white); box-shadow: var(--mark-shadow); }
  .line.lifted .lname { cursor: grabbing; }
  .slot { position: absolute; left: 0; right: 0; height: 24px; box-sizing: border-box; border: 2px dashed var(--accent-line); border-radius: var(--radius-m); pointer-events: none; }
  .pics { position: relative; }
  /* The strips' layer: no box of its own, so a click on a tile still picks its row; only the strips take clicks. */
  .layer { position: absolute; left: 0; right: 0; top: 0; height: 0; z-index: 5; }
  .clip { position: absolute; height: 16px; display: flex; align-items: center; gap: 6px; padding: 0 10px 0 1px; box-sizing: border-box; border: 1.5px solid var(--ground); border-radius: var(--radius-m); background: var(--accent-tint); box-shadow: inset 0 0 0 1px var(--accent-line); color: var(--accent-dark); font-size: var(--text-xs); font-weight: 600; white-space: nowrap; overflow: hidden; text-align: left; cursor: pointer; touch-action: none; transition: top 0.18s ease, height 0.18s ease; }
  .open .clip { height: 24px; padding-left: 9px; cursor: grab; }
  .clip.on { box-shadow: inset 0 0 0 2px var(--accent); }
  .clip.held { cursor: grabbing; }
  /* Lifted: it follows the pointer above the rest, and the dashed box shows where it lands. */
  .clip.riding { z-index: 1; transition: none; }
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
  /* A stitched end is filled (SW-1b); one being picked is ringed; while an end is picked or dragged, the others are spots. */
  .end.sewn { background: var(--stitch); }
  .end.sewn::after { background: var(--on-dark); }
  .end.picking { box-shadow: 0 0 0 2px var(--stitch); }
  .stitching .end:not(.picking) { background: var(--stitch-tint); }
  .ghost { position: absolute; height: 24px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; border: 2px dashed var(--accent); border-radius: var(--radius-m); background: color-mix(in srgb, var(--accent) 10%, transparent); color: var(--accent-dark); font-size: var(--text-xs); font-weight: 600; white-space: nowrap; overflow: hidden; pointer-events: none; }
  .snapped { position: absolute; height: 32px; width: 0; border-left: 2px dashed var(--accent); pointer-events: none; z-index: 2; }
  @media (prefers-reduced-motion: reduce) {
    .clip, .line { transition: none; }
  }
</style>
