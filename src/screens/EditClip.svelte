<script lang="ts">
  import IcCopy from '@lucide/svelte/icons/copy';
  import IcPause from '@lucide/svelte/icons/pause';
  import IcPlay from '@lucide/svelte/icons/play';
  import IcMinus from '@lucide/svelte/icons/minus';
  import Icon from './Icon.svelte';
  import IcPlus from '@lucide/svelte/icons/plus';
  import Notice from './Notice.svelte';
  import { opens } from '../lib/opening.svelte';
  import { onDestroy, onMount, untrack } from 'svelte';
  import { keys } from '../lib/keys';
  import { glide } from '../lib/glide';
  import { drawLoupe, drawStills } from '../lib/clipmedia';
  import { mediaLength, mediaRate, playable } from '../lib/media';
  import { claimMedia } from '../lib/onesound';
  import { backwards, paint, type Backwards } from '../lib/backwards';
  import {
    NO_EDIT, PARTS, SPEEDS, corners, roundSpeed, croppedSize, cropTransform, badges, cutLength, editedLength, inSlot, readTime, sizeName, snapRect, speedFor, speedOf, timeText, turnCrop, turned,
    type ClipEdit, type Crop, type Point,
  } from '../lib/clipedit';
  import Speed from './Speed.svelte';
  import { copiedText, copyParts, kindOf, partsOf, sharedEdited, type Part } from '../lib/copyedit';
  import Window from './Window.svelte';
  import AddMenu from './AddMenu.svelte';
  import IcReplace from '@lucide/svelte/icons/arrow-left-right';
  import IcUpload from '@lucide/svelte/icons/upload';
  import IcFolder from '@lucide/svelte/icons/folder-open';
  import type { Loop } from '../lib/findloop';

  // Edit a video (AS-5, mock-up agreed by the user): cut, speed, sound, direction and crop (a rectangle, or four
  // corners straightened out, as a document scanner does). The file is never changed: Done, ×, Esc or a click outside
  // hands the edit to the row, which writes it on the file's line (one Ctrl+Z takes it back).
  // `picture` (AS-6, Kiva's picks, 2026-12-11): a picture instead, read whole from its file: only Turn and Crop.
  // `fit` (AS-20): the clip's turn in its row, in seconds, and what decides it; null while the row has no length.
  // `onReplace` (AS-33, lib/replace.md): a picture's Replace menu hands the edit so far to the row, which swaps the
  // file and opens this window again on the new one; `replaced` is the note it shows then.
  let { name, path, url, row, start, onDone, onNotice, picture, fit = null, onReplace, replaced = null }: {
    name: string; path: string; url: string; row: number; start: ClipEdit | null; onDone: (edit: ClipEdit) => void; onNotice: (message: string) => void;
    picture?: () => Promise<File | null>; fit?: { seconds: number; what: string } | null;
    onReplace?: (way: 'choose' | 'reuse', edit: ClipEdit) => void;
    replaced?: { text: string; elsewhere: string; onUndo: () => void; onAlso: () => void } | null;
  } = $props();
  const isPicture = untrack(() => !!picture); // a window is for a video or a picture, never both
  opens(isPicture ? 'window: Edit picture' : 'window: Edit clip');

  let edit = $state<ClipEdit>({ ...NO_EDIT });
  onMount(() => (edit = structuredClone($state.snapshot(start) ?? NO_EDIT)));
  const finish = () => onDone($state.snapshot(edit));

  // Copy from another video (AS-7, mock-up agreed by the user, 2026-12-08): the script's other edited videos, and a
  // tick box for each part the picked one changed (all but the cut ticked at first). Copy sets them here; the note's
  // Undo puts back what was there. A picture copies from the script's other edited pictures the same way (AS-7b,
  // Kiva's picks 2026-12-16: pictures only, one at a time): its turn and crop.
  const edited = sharedEdited();
  const kind = isPicture ? 'picture' : 'video';
  const others = $derived(edited().filter((s) => kindOf(s.path) === kind && !(s.path === path && s.row === row)));
  let copying = $state(false);
  let picked = $state(0);
  let ticks = $state<Part[]>([]);
  let copied = $state<{ text: string; before: ClipEdit } | null>(null);
  const source = $derived(others[picked]);
  const sourceParts = $derived(source ? partsOf(source.edit) : []);
  function pick(i: number) {
    picked = i;
    ticks = partsOf(others[i].edit).filter((p) => p.ticked).map((p) => p.part);
  }
  function openCopy() {
    copying = !copying;
    if (copying && others.length) pick(Math.min(picked, others.length - 1));
  }
  const tickPart = (part: Part, on: boolean) => (ticks = on ? [...ticks, part] : ticks.filter((p) => p !== part));
  function copy() {
    if (!source || !ticks.length) return;
    if (playing) pause();
    const before = $state.snapshot(edit);
    edit = copyParts(before, source.edit, ticks, raw);
    const labels = sourceParts.filter((p) => ticks.includes(p.part)).map((p) => p.label);
    copied = { text: copiedText(labels, source.path.split('/').at(-1)!), before };
    copying = false;
    if (raw) scrub = Math.min(edit.from ?? 0, raw);
  }
  function uncopy() {
    if (!copied) return;
    if (playing) pause();
    edit = copied.before;
    copied = null;
  }

  // The whole file in the stage, at `scrub` (the playhead). ▶ plays it there, in place (round 2, agreed by Kiva on a
  // playable mock-up, 2026-12-08): from the playhead, round and round the cut, at the edit's speed, direction and sound,
  // all read afresh each frame so every control works while it plays; Pause brings the playhead back to where Play was
  // pressed. Whole frame shows the crop drawn on the picture; Result shows it cropped or flattened.
  let stage = $state<HTMLVideoElement>();
  let showing = $state<'whole' | 'result'>('whole');
  let raw = $state(0);
  let size = $state({ width: 16, height: 9 });
  let scrub = $state(0);
  let playing = $state(false);
  let stageW = $state(0), stageH = $state(0);
  async function loaded() {
    const v = stage!;
    size = { width: v.videoWidth || 16, height: v.videoHeight || 9 };
    raw = await mediaLength(v);
    scrub = edit.from ?? 0;
    v.currentTime = scrub;
    void strip();
  }
  $effect(() => {
    if (stage && raw && !playing) stage.currentTime = Math.min(scrub, raw);
  });

  // A picture (AS-6): read whole from its file (the tile's is a small copy), the browser turning a phone photo upright
  // as its file says, then drawn on `still` as turned. At most PICTURE px on its longer side: enough to place a crop.
  const PICTURE = 2400;
  let still = $state<HTMLCanvasElement>();
  let photo = $state<HTMLImageElement | null>(null);
  let unread = $state(false);
  onMount(() => {
    if (!picture) return;
    let gone = false, made = '';
    void picture().then(async (file) => {
      if (!file || gone) return void (unread = !gone);
      made = URL.createObjectURL(file);
      const img = new Image();
      img.src = made;
      await img.decode();
      if (!gone) photo = img;
    }).catch(() => (unread = true));
    return () => ((gone = true), made && URL.revokeObjectURL(made));
  });
  $effect(() => {
    const img = photo, c = still;
    if (!img || !c) return;
    const w = img.naturalWidth || 300, h = img.naturalHeight || 150;
    const k = Math.min(1, PICTURE / Math.max(w, h));
    const side = edit.turn === 1 || edit.turn === 3;
    [c.width, c.height] = side ? [Math.round(h * k), Math.round(w * k)] : [Math.round(w * k), Math.round(h * k)];
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.setTransform(1, 0, 0, 1, c.width / 2, c.height / 2);
    g.rotate(((edit.turn ?? 0) * Math.PI) / 2);
    g.drawImage(img, (-w * k) / 2, (-h * k) / 2, w * k, h * k);
    size = { width: c.width, height: c.height };
  });
  // Turn a quarter right (1) or left (-1): the crop turns with the picture, so it stays on the same part of it.
  function turnBy(d: 1 | -1) {
    edit.turn = turned(edit.turn, d);
    if (edit.crop) edit.crop = turnCrop($state.snapshot(edit.crop) as Crop, d);
    for (const k of ['rect', 'flat'] as const) if (kept[k]) kept[k] = turnCrop(kept[k]!, d);
  }
  const ready = $derived(isPicture ? !!photo : !!raw);
  // Zoom (the user, 2026-12-07): the stage's picture drawn 1× to 4× its size, scrolled inside the stage; − and +, or
  // Ctrl + the wheel, keep the middle of what's in view where it is.
  // The picture sits inside a gutter (`PAD`) that holds the snapping ruler and leaves room for the corners' handles, so
  // a handle at the picture's edge never makes scroll bars at 100% (Kiva's report).
  const ZOOMS = [1, 1.5, 2, 3, 4];
  const PAD = 20;
  let zoom = $state(1);
  const zz = $derived(showing === 'result' ? 1 : zoom); // Result is never zoomed
  const sheetW = (z: number) => Math.max(0, stageW - 2 * PAD) * z + 2 * PAD;
  const sheetH = (z: number) => Math.max(0, stageH - 2 * PAD) * z + 2 * PAD;
  let view = $state<HTMLElement>();
  function zoomTo(next: number, at?: { x: number; y: number }) {
    next = Math.min(4, Math.max(1, next));
    if (!view || next === zoom) return;
    const ax = at?.x ?? stageW / 2, ay = at?.y ?? stageH / 2;
    const fx = (view.scrollLeft + ax) / sheetW(zoom), fy = (view.scrollTop + ay) / sheetH(zoom);
    zoom = next;
    requestAnimationFrame(() => view && view.scrollTo(fx * sheetW(next) - ax, fy * sheetH(next) - ay));
  }
  const step = (d: 1 | -1) => zoomTo(d > 0 ? (ZOOMS.find((z) => z > zoom + 0.01) ?? 4) : (ZOOMS.findLast((z) => z < zoom - 0.01) ?? 1));
  function wheel(e: WheelEvent) {
    if (!e.ctrlKey || !view || showing === 'result') return;
    e.preventDefault();
    const box = view.getBoundingClientRect();
    zoomTo(zoom * (e.deltaY < 0 ? 1.25 : 0.8), { x: e.clientX - box.left, y: e.clientY - box.top });
  }
  // Where the picture sits in the (zoomed) stage (it fits inside the gutter, centred), for the crop's handles.
  const pic = $derived.by(() => {
    const w = sheetW(zz) - 2 * PAD, h = sheetH(zz) - 2 * PAD;
    const k = Math.min(w / size.width, h / size.height) || 0;
    const width = size.width * k, height = size.height * k;
    return { left: PAD + (w - width) / 2, top: PAD + (h - height) / 2, width, height };
  });
  // Result: the cropped picture fitted in the same place, the file drawn through the crop's transform.
  const result = $derived.by(() => {
    const c = showing === 'result' ? edit.crop : undefined;
    if (!c || !pic.width) return null;
    const cut = croppedSize(c, size.width, size.height);
    const w = sheetW(1) - 2 * PAD, h = sheetH(1) - 2 * PAD;
    const k = Math.min(w / cut.width, h / cut.height) || 0;
    const width = cut.width * k, height = cut.height * k;
    return { left: PAD + (w - width) / 2, top: PAD + (h - height) / 2, width, height, transform: cropTransform(c, size.width, size.height, width, height) };
  });
  const box = $derived(result ?? pic);

  // The magnifier (the user, 2026-12-07): while a corner is dragged (or moved with the keys), a round close-up of the
  // picture around it, four times its size on screen, with the crop's edges and a cross on the corner.
  const LOUPE = 140;
  let loupe = $state<number | null>(null); // the corner being placed
  let lens = $state<HTMLCanvasElement>();
  let scrollX = $state(0), scrollY = $state(0);
  const lensAt = $derived.by(() => {
    if (loupe === null || !quad) return null;
    const [x, y] = quad[loupe];
    const hx = pic.left + x * pic.width - scrollX, hy = pic.top + y * pic.height - scrollY;
    const left = Math.min(stageW - LOUPE - 6, Math.max(6, hx - LOUPE / 2));
    const top = hy - LOUPE - 24 >= 6 ? hy - LOUPE - 24 : Math.min(stageH - LOUPE - 6, hy + 24);
    return { left, top };
  });
  $effect(() => {
    const g = lens?.getContext('2d');
    const from = isPicture ? still : stage;
    if (!g || loupe === null || !quad || !from) return;
    drawLoupe(g, from, quad, loupe, size, pic.width, LOUPE);
  });

  // Playing in place. Forwards the element plays at the edit's speed and jumps back to the cut's start at its end;
  // backwards it is paused (browsers can't play backwards), muted, and the file's frames, decoded ahead by
  // lib/backwards.ts, are drawn on a canvas over it; until the first is there (or where the file can't be decoded that
  // way) the element is stepped back a frame at a time.
  const FRAME = 1 / 30; // ← and → step this much (the file's own rate isn't known)
  let startAt = $state(0); // where Play was pressed: Pause comes back here
  let loop = 0, last = 0, back = false;
  let decoded: Promise<Backwards | null> | null = null, opened: Backwards | null | undefined; // undefined: still opening
  let canvas = $state<HTMLCanvasElement>();
  let drawn = $state(false); // the canvas shows a decoded frame, over the element
  function openBackwards() {
    if (decoded) return;
    decoded = backwards(url, Math.ceil((box.width * (devicePixelRatio || 1)) / 128) * 128).catch(() => null);
    void decoded.then((b) => (opened = b));
  }
  onDestroy(() => void decoded?.then((b) => b?.close()));
  function play() {
    if (playing) return pause();
    if (!stage || !raw) return;
    if (scrub < from || scrub > to) scrub = edit.reversed ? to : from;
    startAt = scrub;
    stage.currentTime = scrub;
    playing = true;
    last = performance.now();
    loop = requestAnimationFrame(tick);
  }
  function pause() {
    cancelAnimationFrame(loop);
    back = true; // our own pause: not another player taking over
    stage?.pause();
    back = false;
    playing = false;
    drawn = false;
    scrub = startAt;
  }
  function tick(now: number) {
    const v = stage;
    if (!v || !playing) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    v.muted = !!edit.muted || !!edit.reversed;
    if (edit.reversed) {
      if (!v.paused) ((back = true), v.pause(), (back = false));
      openBackwards();
      let t = scrub - dt * speed;
      if (t < from || t > to + 0.05) t = to - (t < from ? (from - t) % Math.max(MIN, to - from) : 0);
      scrub = t;
      opened?.warm(to); // where it goes round to
      const c = opened?.frame(t);
      if (c && canvas) ((drawn = true), paint(canvas, c));
      else if (opened === null && !v.seeking) v.currentTime = t;
    } else if (!playable(speed)) {
      // Faster or slower than the element plays (past 16×, under 1/16×): paused, and put where the clock is, a seek at
      // a time (each waits for the last), round and round the cut.
      drawn = false;
      if (!v.paused) ((back = true), v.pause(), (back = false));
      let t = scrub + dt * speed;
      if (t > to || t < from - 0.05) t = from + (t > to ? (t - from) % Math.max(MIN, to - from) : 0);
      scrub = t;
      if (!v.seeking && Math.abs(t - v.currentTime) >= FRAME) v.currentTime = t; // a seek only once the frame moves on
    } else {
      drawn = false;
      v.playbackRate = mediaRate(speed);
      const t = v.currentTime;
      if (v.ended || t >= to - 0.01 || t < from - 0.05) v.currentTime = from;
      if (v.paused || v.ended) void v.play().catch(() => {});
      scrub = Math.min(Math.max(v.currentTime, from), to);
    }
    loop = requestAnimationFrame(tick);
  }
  // Another player starting (one sound at a time, AU-13) pauses this one: stop as if Pause was pressed.
  // Stepped (past what an element plays) it is paused by its own tick too: the event comes after `back` is put back.
  const paused = () => playing && !back && !edit.reversed && playable(speed) && !stage?.ended && pause();
  onDestroy(() => cancelAnimationFrame(loop));
  function stepFrame(d: 1 | -1) {
    if (playing || !raw) return;
    scrub = Math.min(raw, Math.max(0, scrub + d * FRAME));
  }

  // The filmstrip: ten stills from a second, hidden copy of the file (lib/clipmedia.ts).
  const STILLS = 10;
  let shots = $state<HTMLCanvasElement[]>([]);
  const strip = () => drawStills(url, raw, STILLS, (i) => shots[i]);

  // AS-21 Find a loop (Kiva's picks 2026-12-18): the file read small (lib/findloop.ts, loaded only now), its best loops
  // shown as green marks under the strip, best on top; a click on one sets the cut there. Repeat is its own switch.
  let loops = $state<Loop[] | null>(null);
  let looking = $state<number | null>(null); // how far along, while it reads
  let lookedIn = ''; // the file the marks are for
  async function findLoop() {
    if (!raw || looking !== null) return;
    const forUrl = url; // Replace while it looks: the finds are the old file's, dropped (fresh-eyes review)
    looking = 0;
    let found: Loop[] | null = null;
    try {
      const { findLoops } = await import('../lib/findloop');
      found = await findLoops(await (await fetch(forUrl)).blob(), raw, (done) => (looking = done));
    } catch {
      found = null; // the chunk gone after a deploy, the file's URL let go
    } finally {
      looking = null;
    }
    if (url !== forUrl) return;
    [loops, lookedIn] = [found ?? [], forUrl];
    if (!found) onNotice('This video can’t be read frame by frame here, so no loop could be looked for.');
  }
  $effect(() => { if (url !== lookedIn) loops = null; });
  const LOOP_DIFFER = 0.08; // more of the picture than this changing at the join is a visible jump: said beside it
  const useLoop = (l: Loop) => setCut(l.from, l.to);

  // The cut: yellow ends on the strip, dragged, or times typed.
  const from = $derived(edit.from ?? 0);
  const to = $derived(edit.to ?? raw);
  const MIN = 0.1; // the shortest cut, in seconds
  function setCut(a: number, b: number) {
    a = Math.max(0, Math.min(a, raw - MIN));
    b = Math.min(raw, Math.max(b, a + MIN));
    edit.from = a > 0.005 ? Math.round(a * 100) / 100 : undefined;
    edit.to = b < raw - 0.005 ? Math.round(b * 100) / 100 : undefined;
  }
  let film = $state<HTMLElement>();
  function drag(which: 'from' | 'to') {
    return (e: PointerEvent) => {
      if (!raw || !film) return;
      e.preventDefault();
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      const box = film.getBoundingClientRect();
      const move = (m: PointerEvent) => {
        const t = Math.min(1, Math.max(0, (m.clientX - box.left) / box.width)) * raw;
        if (which === 'from') setCut(t, to);
        else setCut(from, t);
        if (!playing) scrub = which === 'from' ? from : to;
      };
      const up = () => (removeEventListener('pointermove', move), removeEventListener('pointerup', up));
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
    };
  }
  function nudge(which: 'from' | 'to', e: KeyboardEvent) {
    const step = e.shiftKey ? 1 : 0.1;
    const d = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    if (!d) return;
    e.preventDefault();
    if (which === 'from') setCut(from + d, to);
    else setCut(from, to + d);
    if (!playing) scrub = which === 'from' ? from : to;
  }
  // The whole cut slid along the video, its length kept (Kiva, 2026-12-08, mock-up agreed, pick A): grabbed anywhere
  // inside the box. A click that doesn't move 4 px is left to `look` (the playhead), as before.
  let sliding = $state(false);
  let slid = false; // the click that ends a slide isn't a click on the strip
  function slideTo(a: number) {
    const len = to - from;
    a = Math.max(0, Math.min(raw - len, a));
    setCut(a, a + len);
    if (!playing) scrub = from;
  }
  function slide(e: PointerEvent) {
    if (!raw || !film || e.button !== 0 || (e.target as Element).closest('.end')) return;
    e.preventDefault();
    const box = film.getBoundingClientRect();
    const x0 = e.clientX, from0 = from;
    const move = (m: PointerEvent) => {
      if (!sliding && Math.abs(m.clientX - x0) < 4) return;
      sliding = true;
      slideTo(from0 + ((m.clientX - x0) / box.width) * raw);
    };
    const up = () => {
      slid = sliding;
      sliding = false;
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
  }
  function slideKey(e: KeyboardEvent) {
    const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!d || e.target !== e.currentTarget) return;
    e.preventDefault();
    slideTo(from + d * (e.shiftKey ? 1 : 0.1));
  }
  function look(e: MouseEvent) {
    if (slid) return void (slid = false);
    if (!raw || !film || (e.target as Element).closest('.end')) return;
    const box = film.getBoundingClientRect();
    scrub = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * raw;
    if (playing && stage) ((startAt = scrub), (stage.currentTime = scrub)); // plays on from here; Pause comes back here
  }
  function typed(which: 'from' | 'to', input: HTMLInputElement) {
    const t = readTime(input.value);
    if (t === null || t > raw + 0.005) {
      onNotice(`“${input.value}” isn't a time in this video (0:00 to ${timeText(raw)}).`);
      input.value = timeText(which === 'from' ? from : to);
      return;
    }
    if (which === 'from') setCut(t, to);
    else setCut(from, t);
    if (!playing) scrub = which === 'from' ? from : to;
    input.value = timeText(which === 'from' ? from : to);
  }

  // The crop: a rectangle (corners and the box dragged) or four corners anywhere (Flatten).
  // Each shape's crop is kept while the window is open (the user, 2026-12-07): back to Rectangle or Flatten brings back
  // where it was. Only the one picked is saved on Done.
  const kept: { rect?: Crop; flat?: Crop } = {};
  function cropAs(kind: 'none' | 'rect' | 'flat') {
    const now = edit.crop;
    if (now?.kind === kind) return;
    if (now) kept[now.kind] = $state.snapshot(now) as Crop;
    if (kind === 'none') return void (edit.crop = undefined);
    const rect: Crop = { kind: 'rect', x: 0.1, y: 0.1, w: 0.8, h: 0.8 };
    edit.crop = structuredClone(kept[kind] ?? (kind === 'rect' ? rect : { kind: 'flat', corners: corners(now ?? kept.rect ?? rect) }));
  }
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  // Moves corner i (or the whole rectangle, i = -1) to (x, y), in fractions of the picture.
  let free = false; // Alt held: no snapping
  let keepShape = false; // Shift held: the rectangle keeps the video's own shape
  let snapped = $state(''); // the rectangle's size while dragged, when it matches a part of the picture
  function place(i: number, x: number, y: number, grab: Point = [0, 0]) {
    const c = edit.crop;
    if (!c) return;
    if (c.kind === 'flat') {
      c.corners[i] = [clamp(x), clamp(y)];
      return;
    }
    let next: Extract<Crop, { kind: 'rect' }>;
    if (i < 0) {
      next = { kind: 'rect', x: clamp(Math.min(x - grab[0], 1 - c.w)), y: clamp(Math.min(y - grab[1], 1 - c.h)), w: c.w, h: c.h };
    } else {
      const [l, t, r, b] = [c.x, c.y, c.x + c.w, c.y + c.h];
      const nx = clamp(x), ny = clamp(y);
      const left = i === 0 || i === 3 ? Math.min(nx, r - 0.05) : l, right = i === 1 || i === 2 ? Math.max(nx, l + 0.05) : r;
      const top = i === 0 || i === 1 ? Math.min(ny, b - 0.05) : t, bottom = i === 2 || i === 3 ? Math.max(ny, t + 0.05) : b;
      next = { kind: 'rect', x: left, y: top, w: right - left, h: bottom - top };
      if (keepShape) next = sameShape(next, i, [i === 0 || i === 3 ? r : l, i === 0 || i === 1 ? b : t]);
    }
    if (!free && !(keepShape && i >= 0)) next = snapRect(next, i);
    Object.assign(c, { x: next.x, y: next.y, w: next.w, h: next.h });
    snapped = sizeName(next);
  }
  // Shift: as wide a part of the picture as it is tall (the video's own shape, 16:9 or 9:16), from the fixed corner.
  function sameShape(r: Extract<Crop, { kind: 'rect' }>, i: number, [fx, fy]: Point): Extract<Crop, { kind: 'rect' }> {
    const left = i === 0 || i === 3, top = i === 0 || i === 1;
    const room = Math.min(left ? fx : 1 - fx, top ? fy : 1 - fy);
    const side = Math.min(Math.max(r.w, r.h), room);
    return { kind: 'rect', x: left ? fx - side : fx, y: top ? fy - side : fy, w: side, h: side };
  }
  // Guides while a rectangle is dragged (round 2): the lines it snaps to, the ones it sits on lit, named on the ruler.
  const GUIDES = PARTS.slice(0, 5);
  let dragging = $state(false);
  let held = $state(-1); // the corner being dragged (-1: the whole box)
  const on = (f: number, a: number, b: number) => Math.abs(f - a) < 1e-6 || Math.abs(f - b) < 1e-6;
  const rect = $derived(edit.crop?.kind === 'rect' ? edit.crop : null);
  const litX = $derived(rect ? GUIDES.map(([f]) => f).filter((f) => on(f, rect.x, rect.x + rect.w)) : []);
  const litY = $derived(rect ? GUIDES.map(([f]) => f).filter((f) => on(f, rect.y, rect.y + rect.h)) : []);
  // A dragged corner also snaps to sizes (¼ … ¾ of the picture, from the fixed corner): those lines are drawn too, in
  // blue, so every place it can snap to shows.
  const sizes = $derived.by(() => {
    if (!rect || held < 0) return { x: [], y: [] };
    const fx = held === 0 || held === 3 ? rect.x + rect.w : rect.x, fy = held === 0 || held === 1 ? rect.y + rect.h : rect.y;
    const dx = held === 0 || held === 3 ? -1 : 1, dy = held === 0 || held === 1 ? -1 : 1;
    const along = (fixed: number, d: number, edge: number) => PARTS.map(([p]) => fixed + d * p)
      .filter((v) => v > 0.001 && v < 0.999 && !GUIDES.some(([g]) => Math.abs(g - v) < 0.005))
      .map((v) => ({ v, lit: Math.abs(v - edge) < 1e-6 }));
    return { x: along(fx, dx, dx < 0 ? rect.x : rect.x + rect.w), y: along(fy, dy, dy < 0 ? rect.y : rect.y + rect.h) };
  });
  let over = $state<SVGSVGElement>();
  function grab(i: number) {
    return (e: PointerEvent) => {
      if (!over || !edit.crop) return;
      e.preventDefault();
      e.stopPropagation();
      const box = over.getBoundingClientRect();
      const at = (m: PointerEvent): Point => [(m.clientX - box.left) / box.width, (m.clientY - box.top) / box.height];
      const c = edit.crop;
      const [x0, y0] = at(e);
      const hold: Point = c.kind === 'rect' ? [x0 - c.x, y0 - c.y] : [0, 0];
      if (i >= 0) loupe = i;
      dragging = c.kind === 'rect';
      held = i;
      const move = (m: PointerEvent) => ((free = m.altKey), (keepShape = m.shiftKey), place(i, ...at(m), hold));
      const up = () => ((loupe = null), (snapped = ''), (dragging = false), (keepShape = false), removeEventListener('pointermove', move), removeEventListener('pointerup', up));
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
    };
  }
  function keyMove(i: number, e: KeyboardEvent) {
    const step = e.shiftKey ? 0.05 : 0.01;
    const d: Point = e.key === 'ArrowLeft' ? [-step, 0] : e.key === 'ArrowRight' ? [step, 0] : e.key === 'ArrowUp' ? [0, -step] : e.key === 'ArrowDown' ? [0, step] : [0, 0];
    if (!d[0] && !d[1]) return;
    e.preventDefault();
    if (i >= 0) loupe = i;
    free = true; // the keys move exactly a step
    const p = corners(edit.crop!)[Math.max(0, i)];
    place(i, p[0] + d[0], p[1] + d[1], i < 0 ? [0, 0] : undefined);
    free = false;
    snapped = '';
  }
  const quad = $derived(edit.crop ? corners(edit.crop) : null);
  const quadPath = $derived(quad ? `M${quad.map(([x, y]) => `${x} ${y}`).join(' L')} Z` : '');
  const cornerNames = ['top left', 'top right', 'bottom right', 'bottom left'];

  const cropKind = $derived(edit.crop?.kind ?? 'none');
  // A picture's size as used (AS-6), in the file's own pixels.
  const used = $derived.by(() => {
    if (!photo) return '';
    const k = Math.max(photo.naturalWidth || 300, photo.naturalHeight || 150) / Math.max(size.width, size.height);
    const c = croppedSize(edit.crop, size.width * k, size.height * k);
    return `${Math.round(c.width)} × ${Math.round(c.height)} px`;
  });
  // Speed by (AS-20, Kiva's pick B, mock-up https://claude.ai/artifact/MtjGmuR7Cf2UpNauZnebYQ): the slider; a length
  // typed once, kept as a plain speed; or Fit the row, kept as `fit row` and worked out from the row wherever it plays.
  let typing = $state(false);
  const by = $derived(edit.fit ? 'fit' : typing ? 'length' : 'speed');
  // Leaving Fit the row keeps the speed it had worked out, so the clip plays on as it did.
  function speedBy(how: 'speed' | 'length' | 'fit') {
    typing = how === 'length';
    if (how === 'fit') return void ((edit.fit = true), (edit.repeats = undefined)); // it fills its row exactly: nothing to repeat (AS-21)
    if (edit.fit && raw) edit.speed = roundSpeed(speed);
    delete edit.fit;
    delete edit.fitTurn;
  }
  const playsAs = $derived(inSlot(edit, fit?.seconds));
  const speed = $derived(speedOf(playsAs, raw));
  const length = $derived(editedLength(playsAs, raw));
  // How far a fitted clip misses its turn at the fastest or slowest speed: plus, it runs past; minus, it ends early.
  const missed = $derived(edit.fit && fit && raw ? length - fit.seconds : 0);
  function typeLength(text: string) {
    const want = readTime(text.replace(/\s*s$/, ''));
    const cut = cutLength(edit, raw);
    if (want === null || want <= 0 || !cut) return onNotice('Type a length in seconds, such as 8 or 8.5.');
    const speed = speedFor(cut, want);
    edit.speed = roundSpeed(speed);
    if (Math.abs(cut / want - speed) > 1e-9) onNotice(`This cut plays in ${short(cut / SPEEDS.max)} to ${secs(cut / SPEEDS.min)}: it's set to the nearest.`);
  }
  // Always one decimal, in even-width digits: the lines never change width or rewrap as the cut is dragged.
  const secs = (n: number) => `${n.toFixed(1)} s`;
  const short = (n: number) => (n < 0.05 ? `${Number(n.toPrecision(1))} s` : secs(n)); // the shortest, at 1000×: never "0.0 s"

  function reset() {
    if (playing) pause();
    edit = { ...NO_EDIT };
    typing = false;
    kept.rect = kept.flat = undefined;
    scrub = 0;
  }
  // Keys (round 2): Space plays and pauses, ← → step a frame, I and O set the cut at the playhead. Not while typing,
  // and the arrows are left to a focused handle, cut end or the cut itself, which move with them. Caught before the page's own keys
  // (the script's player also plays on Space) and kept from them.
  // Heard before the window's boxes (a capture layer, lib/keys.ts), and kept from everything else once used.
  function clipKeys(e: KeyboardEvent) {
    const t = e.target as HTMLElement;
    if (e.key === 'Escape' && !(t instanceof HTMLInputElement && t.classList.contains('value'))) {
      e.stopPropagation();
      if (copying) copying = false;
      else finish();
      return true;
    }
    if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || e.ctrlKey || e.metaKey || e.altKey || !raw) return;
    if (e.key === ' ') play();
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !t.closest('.handle, .end, .kept')) stepFrame(e.key === 'ArrowLeft' ? -1 : 1);
    else if (e.key === 'i' || e.key === 'I') setCut(scrub, to);
    else if (e.key === 'o' || e.key === 'O') setCut(from, scrub);
    else return;
    e.preventDefault();
    e.stopPropagation();
    return true;
  }
  $effect(() => keys.on({ '*': clipKeys }, { capture: true }));
</script>

<!-- Esc is this window’s own (`clipKeys`, above): it closes the copy list first. -->
<Window labelledby="edit-title" width={940} gap={48} escape={() => false} onClose={finish} data-edit-clip
  onpointerdown={(e) => copying && !(e.target as Element).closest('.from, .copy') && (copying = false)}>
  {#snippet top()}
      <h2 id="edit-title">Edit <span data-hide>{name}</span> <span class="row">· row {row}</span></h2>
      {#if isPicture && onReplace}
        <AddMenu small label="Replace" icon={IcReplace} what={name} head="Put a newer version in its place: its turn, crop and timing stay." ways={[
          { name: 'From this computer…', icon: IcUpload, run: () => onReplace('choose', $state.snapshot(edit)) },
          { name: 'Reuse a file…', icon: IcFolder, run: () => onReplace('reuse', $state.snapshot(edit)) },
        ]} />
      {/if}
      {#if others.length}
        <button class="link copy" aria-expanded={copying} onclick={openCopy}>
          <Icon of={IcCopy} size={14} />
          Copy from another {kind}</button>
      {/if}
      <button class="link" onclick={reset}>{isPicture ? 'Reset to the whole picture' : 'Reset to the whole video'}</button>
  {/snippet}
    {#if copying && source}
      <div class="from" role="group" aria-label="Copy from another {kind}">
        <b>Copy from</b>
        <div {@attach glide} class="sources">
          {#each others as s, i (s.row + s.path)}
            <button class="source" class:on={i === picked} aria-pressed={i === picked} onclick={() => pick(i)}>
              <span class="what"><span data-hide>{s.path.split('/').at(-1)}</span> <span class="row">· row {s.row}</span></span>
              <span class="val">{badges(s.edit).join(' · ')}</span>
            </button>
          {/each}
        </div>
        <b>What to copy</b>
        <div class="ticks">
          {#each sourceParts as p (p.part)}
            <label><input type="checkbox" checked={ticks.includes(p.part)} onchange={(e) => tickPart(p.part, e.currentTarget.checked)} /> {p.label} <span class="val">{p.value}</span></label>
          {/each}
        </div>
        <span class="help">Only what that {kind} changed is listed.{isPicture ? '' : ' The cut is left off at first: its times belong to that file.'}</span>
        <button class="done" disabled={!ticks.length} onclick={copy}>Copy</button>
      </div>
    {/if}
    <div class="body">
      <div class="left">
        <div class="above">
          <span class="segs" role="group" aria-label="Show">
            <button aria-pressed={showing === 'whole'} class:on={showing === 'whole'} onclick={() => (showing = 'whole')}>{isPicture ? 'Whole picture' : 'Whole frame'}</button>
            <button aria-pressed={showing === 'result'} class:on={showing === 'result'} onclick={() => (showing = 'result')}>Result</button>
          </span>
          <span class="help">{showing === 'whole' ? 'The crop drawn on the whole picture.' : 'The picture as it will be used.'}</span>
          {#if ready}
            <span class="zoom" role="group" aria-label="Zoom" title="Zoom the picture (Ctrl + wheel), to place the crop closely">
              <button aria-label="Zoom out" disabled={zoom <= 1 || showing === 'result'} onclick={() => step(-1)}><Icon of={IcMinus} /></button>
              <span class="pct" aria-live="polite">{Math.round(zz * 100)}%</span>
              <button aria-label="Zoom in" disabled={zoom >= 4 || showing === 'result'} onclick={() => step(1)}><Icon of={IcPlus} /></button>
            </span>
          {/if}
        </div>
        <div class="stage" bind:clientWidth={stageW} bind:clientHeight={stageH}>
          <div class="view" class:zoomed={zz > 1} bind:this={view} {@attach glide} onwheel={wheel}
            onscroll={() => view && ((scrollX = view.scrollLeft), (scrollY = view.scrollTop))}>
          <div class="sheet" style:width="{sheetW(zz)}px" style:height="{sheetH(zz)}px">
          <div class="frame" class:cropped={!!result} style:left="{box.left}px" style:top="{box.top}px" style:width="{box.width}px" style:height="{box.height}px">
            {#if isPicture}
              <canvas bind:this={still} class="drawn" aria-label={result ? `${name}, as edited` : name}
                style:width={result ? `${size.width}px` : undefined} style:height={result ? `${size.height}px` : undefined}
                style:transform={result?.transform}></canvas>
            {:else}
            <!-- svelte-ignore a11y_media_has_caption -->
            <video bind:this={stage} src={url} muted preload="auto" playsinline onloadedmetadata={loaded} onplay={claimMedia} onpause={paused}
              aria-label={result ? `${name}, as edited` : undefined}
              style:width={result ? `${size.width}px` : undefined} style:height={result ? `${size.height}px` : undefined}
              style:transform={result?.transform}></video>
            <canvas bind:this={canvas} class:drawn aria-hidden="true" style:width={result ? `${size.width}px` : undefined} style:height={result ? `${size.height}px` : undefined}
              style:transform={result?.transform}></canvas>
            {/if}
          </div>
          {#if showing === 'whole' && rect}
            {#each GUIDES as [f, mark] (f)}
              <span class="mark" class:lit={dragging && litX.includes(f)} aria-hidden="true"
                style:left="{pic.left + f * pic.width}px" style:top="{pic.top - PAD / 2}px">{mark}</span>
              <span class="mark" class:lit={dragging && litY.includes(f)} aria-hidden="true"
                style:left="{pic.left - PAD / 2}px" style:top="{pic.top + f * pic.height}px">{mark}</span>
            {/each}
          {/if}
          {#if showing === 'whole' && quad}
            <svg bind:this={over} class="crop" viewBox="0 0 1 1" preserveAspectRatio="none" role="group" aria-label="Crop"
              style:left="{pic.left}px" style:top="{pic.top}px" style:width="{pic.width}px" style:height="{pic.height}px">
              <path d="M0 0H1V1H0Z {quadPath}" fill="rgba(0,0,0,0.55)" fill-rule="evenodd" />
              {#if dragging}
                <g class="guides" aria-hidden="true">
                  {#each GUIDES as [f] (f)}
                    <line x1={f} y1="0" x2={f} y2="1" class:lit={litX.includes(f)} />
                    <line x1="0" y1={f} x2="1" y2={f} class:lit={litY.includes(f)} />
                  {/each}
                  {#each sizes.x as { v, lit } (v)}<line class="size" class:lit x1={v} y1="0" x2={v} y2="1" />{/each}
                  {#each sizes.y as { v, lit } (v)}<line class="size" class:lit x1="0" y1={v} x2="1" y2={v} />{/each}
                </g>
              {/if}
              <!-- svelte-ignore a11y_no_static_element_interactions -->
              <path d={quadPath} class="edge" class:movable={cropKind === 'rect'} onpointerdown={cropKind === 'rect' ? grab(-1) : undefined} />
            </svg>
            {#each quad as [x, y], i (i)}
              <button class="handle" class:square={cropKind === 'rect'} aria-label="Crop’s {cornerNames[i]} corner"
                style:left="{pic.left + x * pic.width}px" style:top="{pic.top + y * pic.height}px"
                onpointerdown={grab(i)} onkeydown={(e) => keyMove(i, e)} onblur={() => (loupe = null)}></button>
            {/each}
          {/if}
          </div>
          </div>
          {#if lensAt}
            <canvas bind:this={lens} class="lens" width={LOUPE} height={LOUPE} aria-hidden="true"
              style:left="{lensAt.left}px" style:top="{lensAt.top}px"></canvas>
          {/if}
          <span class="tag">{unread ? 'This picture can’t be read.' : isPicture && !ready ? 'Reading the picture…' : isPicture && !(showing === 'whole' && quad) ? (showing === 'result' ? 'As it will be used' : 'The whole picture is used') : snapped ? snapped : sliding ? `${timeText(from)} to ${timeText(to)}` : playing ? timeText(scrub) : showing === 'whole' && quad ? (cropKind === 'flat' ? 'Drag the dots onto the corners' : 'Drag the box or its corners') : timeText(scrub)}</span>
        </div>
        {#if !isPicture}
        <div class="filmline">
          <button class="play" aria-label={playing ? 'Pause' : 'Play'} onclick={play} disabled={!raw}>
            {#if playing}<Icon of={IcPause} size={12} on class="on-dark" />
            {:else}<Icon of={IcPlay} size={12} on class="on-dark" />{/if}
          </button>
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <div class="film" bind:this={film} onclick={look}>
            {#each { length: STILLS } as _, i (i)}<canvas bind:this={shots[i]} width="96" height="54"></canvas>{/each}
            {#if raw}
              <span class="out" style:left="0" style:width="{(from / raw) * 100}%"></span>
              <span class="out" style:right="0" style:width="{((raw - to) / raw) * 100}%"></span>
              <span class="kept" class:held={sliding} style:left="{(from / raw) * 100}%" style:width="{((to - from) / raw) * 100}%"
                role="slider" tabindex="0" aria-label="The cut, {timeText(from)} to {timeText(to)}: drag or ← → to move it"
                aria-valuemin={0} aria-valuemax={Math.round((raw - (to - from)) * 10) / 10} aria-valuenow={from}
                aria-valuetext="{timeText(from)} to {timeText(to)}" onpointerdown={slide} onkeydown={slideKey}>
                <button class="end start" aria-label="Cut’s start, {timeText(from)}" onpointerdown={drag('from')} onkeydown={(e) => nudge('from', e)}></button>
                <button class="end finish" aria-label="Cut’s end, {timeText(to)}" onpointerdown={drag('to')} onkeydown={(e) => nudge('to', e)}></button>
              </span>
              {#if playing}<span class="began" style:left="{(startAt / raw) * 100}%" aria-hidden="true"></span>{/if}
              <span class="head" class:moving={playing} style:left="{(Math.min(scrub, raw) / raw) * 100}%" aria-hidden="true"></span>
            {/if}
          </div>
        </div>
        {#if loops?.length}
          <div class="loops" style:height="{loops.length * 10}px">
            {#each loops as l, i (l.from + ':' + l.to)}
              <button class="loop" class:on={from === l.from && to === l.to} style:left="{(l.from / raw) * 100}%" style:width="{((l.to - l.from) / raw) * 100}%" style:top="{i * 10}px"
                aria-label="Loop {i + 1}: {timeText(l.from)} to {timeText(l.to)}, {secs(l.to - l.from)}, {Math.round(l.differ * 1000) / 10}% different at the join"
                title="{secs(l.to - l.from)} loop · {Math.round(l.differ * 1000) / 10}% different at the join" onclick={() => useLoop(l)}></button>
            {/each}
          </div>
        {/if}
        <div class="times">
          <label>Cut from {#key from}<input value={timeText(from)} aria-label="Cut from" onchange={(e) => typed('from', e.currentTarget)} />{/key}</label>
          <label>to {#key to}<input value={timeText(to)} aria-label="Cut to" onchange={(e) => typed('to', e.currentTarget)} />{/key}</label>
          <span class="help num">{!raw ? 'Reading the video…' : playing ? `${timeText(scrub)}, playing the cut round and round · Pause goes back to ${timeText(startAt)}`
            : `${secs(to - from)} of ${secs(raw)} · drag the yellow ends or the whole box, or I and O at the playhead`}</span>
          <button class="find" onclick={findLoop} disabled={!raw || looking !== null}>{looking !== null ? `Looking… ${Math.round(looking * 100)}%` : 'Find a loop'}</button>
        </div>
        {#if loops}
          <p class="help looped" role="status">{!loops.length ? 'No loop found: nothing in this video comes back to where it was.'
            : `Green marks under the strip are loops, best on top: click one to cut there.${loops[0].differ > LOOP_DIFFER ? ' Even the best changes a little at the join.' : ''}`}</p>
        {/if}
        {/if}
      </div>

      <div class="right">
        {#if isPicture}
          <div class="part">
            <b>Turn</b>
            <span class="segs" role="group" aria-label="Turn">
              <button aria-label="Turn left" onclick={() => turnBy(-1)}>↺ Left</button>
              <button aria-label="Turn right" onclick={() => turnBy(1)}>↻ Right</button>
            </span>
            <span class="help">For a photo saved on its side. Phones that note which way is up are turned upright by themselves.</span>
          </div>
        {/if}
        <div class="part">
          <b>Crop</b>
          <span class="segs" role="group" aria-label="Crop">
            <button aria-pressed={cropKind === 'none'} class:on={cropKind === 'none'} onclick={() => cropAs('none')}>None</button>
            <button aria-pressed={cropKind === 'rect'} class:on={cropKind === 'rect'} onclick={() => cropAs('rect')}>Rectangle</button>
            <button aria-pressed={cropKind === 'flat'} class:on={cropKind === 'flat'} onclick={() => cropAs('flat')}>Flatten</button>
          </span>
          {#if cropKind === 'flat'}<span class="help">Drag the four dots onto the corners of the page, board or screen; it is straightened into a flat rectangle.</span>{/if}
          {#if cropKind === 'rect'}<span class="help">Snaps to halves, thirds and quarters of the picture; hold Alt to drag freely.</span>{/if}
        </div>
        {#if !isPicture}
        <div class="part">
          <b>Speed</b>
          <span class="segs" role="group" aria-label="Speed by">
            <button aria-pressed={by === 'speed'} class:on={by === 'speed'} onclick={() => speedBy('speed')}>Speed</button>
            <button aria-pressed={by === 'length'} class:on={by === 'length'} onclick={() => speedBy('length')}>Length</button>
            <button aria-pressed={by === 'fit'} class:on={by === 'fit'} disabled={!fit && by !== 'fit'} title={fit ? undefined : 'The row has no length to fit to yet.'} onclick={() => speedBy('fit')}>Fit the row</button>
          </span>
          {#if by === 'speed'}
            <Speed rate={edit.speed} onRate={(r) => (edit.speed = r)} label="Clip speed" named={false} min={SPEEDS.min} max={SPEEDS.max} {onNotice} />
          {:else if by === 'length'}
            <label class="playin">Play in
              <input class="num" aria-label="Play in, seconds" value={raw ? length.toFixed(1) : ''} disabled={!raw}
                onchange={(e) => (typeLength(e.currentTarget.value), (e.currentTarget.value = length.toFixed(1)))} onkeydown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /> s
              <span class="help num">· {roundSpeed(speed)}×</span></label>
            <span class="help">Works out the speed once; the row changing doesn’t move it.</span>
          {:else if fit}
            <span class="num fitted"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              Plays in <b>{secs(fit.seconds)}</b>, {fit.what}{raw ? ` · ${roundSpeed(speed)}×` : ''}</span>
            {#if missed > 0.05}<Notice small>Too long to fit: {SPEEDS.max}× is the most. It plays at {SPEEDS.max}×, and the row’s Clip choice on the timeline (stops, waits or runs on) decides what happens to its last {secs(missed)}.</Notice>
            {:else if missed < -0.05}<Notice small>Too short to fill: {SPEEDS.min}× is the slowest. It holds its last frame for the other {secs(-missed)}.</Notice>{/if}
            <span class="help">Record the take again or change the words, and the speed follows.</span>
          {:else}
            <span class="help">Fitted to its row, but the row has no length yet: it plays at {edit.speed}×.</span>
          {/if}
        </div>
        {#if by !== 'fit'}
          <div class="part">
            <b>When the row is longer</b>
            <span class="segs" role="group" aria-label="When the row is longer">
              <button aria-pressed={!edit.repeats} class:on={!edit.repeats} onclick={() => (edit.repeats = undefined)}>Hold the last frame</button>
              <button aria-pressed={!!edit.repeats} class:on={!!edit.repeats} onclick={() => (edit.repeats = true)}>Repeat</button>
            </span>
            <span class="help">Repeat plays the cut round and round until the row ends.</span>
          </div>
        {/if}
        <div class="part">
          <b>Sound</b>
          <span class="segs" role="group" aria-label="Sound">
            <button aria-pressed={!edit.muted} class:on={!edit.muted} onclick={() => (edit.muted = false)}>On</button>
            <button aria-pressed={edit.muted} class:on={edit.muted} onclick={() => (edit.muted = true)}>Muted</button>
          </span>
          <span class="help">Muted, its own sound stays out of the video export.</span>
        </div>
        <div class="part">
          <b>Direction</b>
          <span class="segs" role="group" aria-label="Direction">
            <button aria-pressed={!edit.reversed} class:on={!edit.reversed} onclick={() => (edit.reversed = false)}>Forward</button>
            <button aria-pressed={edit.reversed} class:on={edit.reversed} onclick={() => (edit.reversed = true)}>Reverse</button>
          </span>
          {#if edit.reversed}<span class="help">Played backwards without sound.</span>{/if}
        </div>
        {/if}
        {#if copied}<Notice kind="done" row><p data-hide>{copied.text}</p><button class="link" onclick={uncopy}>Undo</button></Notice>{/if}
        {#if replaced}<Notice kind="done" row data-replaced><p data-hide>{replaced.text}</p><button class="link" onclick={replaced.onUndo}>Undo</button></Notice>
          {#if replaced.elsewhere}<Notice kind="note" row><p>{replaced.elsewhere}</p><button class="link" onclick={replaced.onAlso}>Replace it there too</button></Notice>{/if}{/if}
        {#if !isPicture && raw}<p class="sum" role="status">On the timeline: <b>{secs(length)}</b>{#if edit.repeats && by !== 'fit' && fit && fit.seconds > length + 0.05}, played {Math.round((fit.seconds / length) * 10) / 10} times to fill {secs(fit.seconds)}{/if}<span class="whole">The whole video is {secs(raw)}.</span></p>{/if}
        {#if isPicture && ready}<p class="sum" role="status">{badges(edit).length ? 'Used as' : 'The whole picture'}: <b>{used}</b></p>{/if}
      </div>
    </div>
    <div class="foot">
      <span class="help">{isPicture ? 'Used by the row’s tile, the timeline and the exports. The file itself is never changed. · Alt drags freely'
        : 'Space plays · ← → a frame · I / O set the cut · Shift keeps the video’s shape · Alt drags freely'}</span>
      <button class="done" onclick={finish}>Done</button>
    </div>
</Window>

<style>
  button { font: inherit; cursor: pointer; }
  h2 { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .row { font-weight: 400; font-size: var(--text-m); color: var(--muted); }
  .val { font-size: var(--text-s); color: var(--muted); }
  .copy { display: flex; align-items: center; gap: 6px; }
  .from { position: absolute; z-index: 5; top: 56px; right: 150px; width: 340px; box-sizing: border-box; display: flex; flex-direction: column;
    gap: 8px; padding: 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-xl); background: var(--ground); box-shadow: var(--pop-shadow); font-size: var(--text-m); }
  .sources { display: flex; flex-direction: column; gap: 6px; max-height: 220px; overflow: auto; }
  .source { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 8px 10px; border: 1px solid var(--line); border-radius: var(--radius-l); background: none; text-align: left; }
  .source.on { border-color: var(--accent); background: var(--accent-tint); }
  .what { font-weight: 600; }
  .ticks { display: flex; flex-direction: column; gap: 2px; }
  .ticks label { display: flex; align-items: center; gap: 8px; min-height: 28px; }
  .from .done { align-self: flex-end; }
  .from .done:disabled { opacity: 0.5; cursor: default; }
  .link { border: 0; background: none; color: var(--accent); font-size: var(--text-m); padding: 8px; }
  .body { display: flex; flex-wrap: wrap; gap: 24px; padding: 18px 20px; }
  .left { flex: 1 1 520px; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
  .right { flex: 1 1 240px; display: flex; flex-direction: column; gap: 20px; font-size: var(--text-m); }
  .stage { position: relative; width: 100%; aspect-ratio: 16 / 9; border-radius: var(--radius-m); overflow: hidden; background: var(--ink); }
  .above { display: flex; align-items: center; gap: 12px; }
  .above .help { flex: 1; }
  .view { position: absolute; inset: 0; overflow: hidden; }
  .view.zoomed { overflow: auto; }
  .sheet { position: relative; }
  .frame { position: absolute; overflow: hidden; }
  .frame > :is(video, canvas) { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: fill; }
  .frame > canvas:not(.drawn) { visibility: hidden; }
  .frame.cropped > :is(video, canvas) { inset: auto; left: 0; top: 0; max-width: none; max-height: none; transform-origin: 0 0; }
  .mark { position: absolute; transform: translate(-50%, -50%); padding: 0 3px; border-radius: var(--radius-s); color: var(--faint); font-size: var(--text-xs); line-height: 14px; pointer-events: none; }
  .mark.lit { background: var(--lit); color: var(--ink); font-weight: 600; }
  .guides line { stroke: var(--white-a70); stroke-width: 1; stroke-dasharray: 4 4; vector-effect: non-scaling-stroke; }
  .guides line.size { stroke: var(--sky-a85); }
  .guides line.lit { stroke: var(--lit); stroke-width: 2; stroke-dasharray: none; }
  .lens { position: absolute; z-index: 3; width: 140px; height: 140px; border: 2px solid var(--white); border-radius: var(--round);
    box-shadow: var(--lift-shadow); pointer-events: none; }
  .zoom { display: flex; align-items: center; gap: 2px; padding: 2px; border-radius: var(--radius-l); background: var(--line);
    color: var(--ink); font-size: var(--text-s); }
  .zoom button { width: 28px; height: 28px; padding: 0; border: 0; border-radius: var(--radius-m); background: none; color: var(--ink); font-size: var(--text-2xl); }
  .zoom button:hover:not(:disabled) { background: var(--white); }
  .zoom button:disabled { opacity: 0.4; cursor: default; }
  .pct { min-width: 38px; text-align: center; font-variant-numeric: tabular-nums; }
  .crop { position: absolute; overflow: visible; }
  .edge { fill: transparent; stroke: var(--white); stroke-width: 2; vector-effect: non-scaling-stroke; }
  .edge.movable { cursor: move; }
  .handle { position: absolute; width: 18px; height: 18px; margin: -9px 0 0 -9px; padding: 0; border: 2px solid var(--white); border-radius: var(--round);
    background: var(--accent); cursor: grab; touch-action: none; }
  .handle.square { border-radius: var(--radius-s); background: var(--white); border-color: var(--accent); }
  .handle:focus-visible { outline: 2px solid var(--white); outline-offset: 2px; }
  .tag { position: absolute; left: 10px; bottom: 10px; padding: 2px 6px; border-radius: var(--radius-s); background: var(--black-a72); color: var(--white); font-size: var(--text-xs); pointer-events: none; }
  .filmline { display: flex; align-items: center; gap: 10px; }
  .play { flex: none; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0; border: 0; border-radius: var(--round); background: var(--accent); }
  .play:disabled { opacity: 0.5; cursor: default; }
  .film { position: relative; flex: 1; display: flex; gap: 2px; height: 44px; border-radius: var(--radius-s); overflow: hidden; background: var(--ink); cursor: pointer; }
  .film canvas { flex: 1; min-width: 0; height: 100%; }
  .out { position: absolute; top: 0; bottom: 0; background: var(--white-a75); pointer-events: none; }
  .kept { position: absolute; top: 0; bottom: 0; box-sizing: border-box; border: 3px solid var(--lit); border-radius: var(--radius-s); cursor: grab; touch-action: none; }
  .kept.held { cursor: grabbing; background: var(--gold-a18); }
  .kept:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .end { position: absolute; top: -3px; bottom: -3px; width: 12px; padding: 0; border: 0; background: var(--lit); cursor: ew-resize; pointer-events: auto; touch-action: none; }
  .end.start { left: -3px; border-radius: var(--radius-s) 0 0 var(--radius-s); }
  .end.finish { right: -3px; border-radius: 0 var(--radius-s) var(--radius-s) 0; }
  .end:focus-visible { outline: 2px solid var(--accent); }
  .head { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: var(--accent); pointer-events: none; }
  .head.moving { width: 3px; margin-left: -1.5px; background: var(--danger); box-shadow: 0 0 0 1px var(--white); }
  .began { position: absolute; top: 0; bottom: 0; border-left: 2px dotted var(--ink); margin-left: -1px; pointer-events: none; }
  .loops { position: relative; margin: 4px 0 0 42px; }
  .loop { position: absolute; height: 7px; padding: 0; border: 0; border-radius: var(--radius-s); background: var(--added); cursor: pointer; }
  .loop:nth-child(2) { opacity: 0.75; }
  .loop:nth-child(3) { opacity: 0.55; }
  .loop:hover, .loop.on { opacity: 1; box-shadow: 0 0 0 2px var(--white), 0 0 0 3px var(--added); }
  .loop:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  .find { min-height: 30px; padding: 0 12px; border: 1px solid var(--accent); border-radius: var(--radius-m); background: var(--white); color: var(--accent); font-size: var(--text-s); font-weight: 600; font-variant-numeric: tabular-nums; }
  .find:disabled { opacity: 0.6; cursor: default; }
  .looped { margin: 0; padding-left: 42px; }
  .times { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding-left: 42px; font-size: var(--text-m); color: var(--muted); }
  .times label { display: flex; align-items: center; gap: 6px; }
  .times input { width: 66px; min-height: 30px; box-sizing: border-box; padding: 0 6px; border: 1px solid var(--line-strong); border-radius: var(--radius-m);
    font: inherit; font-variant-numeric: tabular-nums; color: var(--ink); }
  .part { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; }
  .help { font-size: var(--text-s); color: var(--muted); line-height: 1.4; }
  .segs { display: inline-flex; gap: 2px; padding: 3px; border-radius: var(--radius-xl); background: var(--line); }
  .segs button { min-height: 28px; padding: 0 10px; border: 0; border-radius: var(--radius-l); background: none; font-size: var(--text-s); font-weight: 500; }
  .segs button.on { background: var(--white); box-shadow: var(--shadow-1); }
  .segs button:disabled { opacity: 0.4; cursor: default; }
  .playin { display: flex; align-items: center; gap: 6px; font-size: var(--text-m); }
  .playin input { width: 66px; min-height: 30px; box-sizing: border-box; padding: 0 6px; border: 1px solid var(--line-strong); border-radius: var(--radius-m);
    font: inherit; color: var(--ink); }
  .fitted { display: flex; align-items: center; gap: 6px; font-size: var(--text-m); }
  .sum { margin: auto 0 0; padding: 10px 12px; border-radius: var(--radius-l); background: var(--accent-tint); color: var(--accent-dark); line-height: 1.4; font-variant-numeric: tabular-nums; }
  .sum .whole { display: block; color: var(--muted); font-size: var(--text-s); }
  .num { font-variant-numeric: tabular-nums; }
  .foot { display: flex; align-items: center; gap: 12px; padding: 12px 20px; border-top: 1px solid var(--tray); }
  .foot .help { flex: 1; }
  .done { min-height: 36px; padding: 0 18px; border: 0; border-radius: var(--radius-m); background: var(--accent); color: var(--white); font-size: var(--text-l); }
</style>
