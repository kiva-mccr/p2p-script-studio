<script lang="ts">
  import { opens } from '../lib/opening.svelte';
  import { sense, sensors } from '../lib/sense';
  import { glide } from '../lib/glide';
  import { untrack } from 'svelte';
  import { slide } from 'svelte/transition';
  import { readPictures } from '../lib/timelinepics';
  import { quiet } from '../lib/quiet';
  import { kept, want } from '../lib/videokeep.svelte';
  import Spin from './Spin.svelte';
  import { plain } from '../lib/format';
  import { countWords, speaking } from '../lib/readtime.svelte';
  import { clock } from '../lib/time';
  import { keep, recall } from '../lib/remember';
  import { rows, type Row, type Script } from '../lib/script';
  import { acts } from '../lib/acts';
  import { changeChoices, clipBars, clipEnds, coveredAt, editedClip, fitZoom, isVideo, layout, pictureFiles, secs, shapeOf, ZOOM_MAX, type Clip, type Shape, type TimeBlock } from '../lib/timeline';
  import { clipSeconds } from '../lib/cliplength.svelte';
  import type { Player } from '../lib/play.svelte';
  import { CUE, rowLength, type VoiceOver } from '../lib/voice.svelte';
  import { waveform, wavePath } from '../lib/waveform';
  import ClipBar from './ClipBar.svelte';
  import ClipEnd from './ClipEnd.svelte';
  import TimelinePanel from './TimelinePanel.svelte';
  import TimelinePreview from './TimelinePreview.svelte';
  import { type ClipEdit } from '../lib/clipedit';
  import { editOf } from '../lib/shown';
  import TimelineView from './TimelineView.svelte';
  import { near } from '../lib/near';
  import { pinDown } from '../lib/pindown';
  import { fullWidth } from '../lib/fullwidth';
  import { watchPushes } from '../lib/drawerpush';
  import { captionOf, dialogueShown, onScreenShown, type Caption } from '../lib/caption';
  import { spokenTimes } from '../lib/spoken';

  // The storyboard timeline (SB-1, board 63), in a drawer at the bottom of the screen (SB-4, board 76): sections, rows with their pictures, and
  // the voice-over, laid out in time. Mostly a view of the script; the only choices are the pictures and the holds
  // and placeholders, kept in each row's Timeline line. selected: the block picked (a row id, or "hold:<id>" /
  // "placeholder:<id>"), shared with the bars in the script. onTimeline sets a row's Timeline line; onFiles its
  // Files; onRemoveAfter removes the hold or placeholder after a row (with Undo); onShow scrolls to a row.
  // readOnly (Review): no choices; a click on a block comments on its row (onComment), a hold or placeholder on the
  // row before it. onShape sets the video's shape (SB-3), wide or upright, for the preview, its collages and the export.
  // onCaption sets the text over the preview (SB-23): in Write and Review, kept in the script for everyone.
  let { script, dir, voice, player, canPlay, selected = $bindable(), readOnly = false, onTimeline = () => {}, onFiles = () => {},
    onRemoveAfter = () => {}, onShow, onComment, onShape = () => {}, onCaption = () => {}, onPlayFrom, onNotice }: {
    script: Script; dir: FileSystemDirectoryHandle; voice: VoiceOver; player: Player; canPlay: boolean; selected: string; readOnly?: boolean;
    onTimeline?: (id: string, line: string) => void; onFiles?: (id: string, files: string[]) => void; onRemoveAfter?: (id: string) => void;
    onShow?: (id: string) => void; onComment?: (row: string) => void; onShape?: (shape: Shape) => void; onCaption?: (caption: Caption) => void; onPlayFrom: (id: string) => void; onNotice: (message: string) => void;
  } = $props();
  opens('panel: Timeline');

  // The drawer (SB-4): folded or open at any time, playing or not; this browser remembers it for every script. It
  // starts folded. It replaced SB-2's Unpin and the old Hide.
  const KEY = 'timeline-open';
  let hidden = $state(recall(KEY) !== '1');
  $effect(() => sensors.conditions(() => untrack(() => ({ timelineOpen: !hidden }))));
  const fold = (on: boolean) => ((auto = false), (byTour = false), keep(KEY, (hidden = on) ? '' : '1'));
  // The tour (Tour.svelte) opens the drawer for its timeline step and folds it again after, only if it opened it.
  // Neither is remembered.
  let byTour = false;
  $effect(() => {
    const tour = (e: Event) => {
      if ((e as CustomEvent<boolean>).detail) {
        if (hidden) (hidden = false), (auto = false), (byTour = true);
      } else if (byTour) (hidden = true), (byTour = false);
    };
    addEventListener('tour-drawer', tour);
    return () => removeEventListener('tour-drawer', tour);
  });
  // SB-5 (board 77): folded, a push past the bottom of the page (scrolling down again once there, lib/drawerpush.ts)
  // unfolds it, and scrolling up folds it again, but only if it opened so: opened with its bar, it stays. Neither is
  // remembered. Not while playing (Play moves the page itself), nor for a push inside the drawer.
  let auto = $state(false);
  let section = $state<HTMLElement>();
  $effect(() => watchPushes((down, pastBottom, target) => {
    if (player.on || (target instanceof Node && section?.contains(target))) return;
    if (down && hidden && pastBottom) (hidden = false), (auto = true);
    else if (!down && auto) (hidden = true), (auto = false);
  }));
  let zoom = $state(1);
  // Issue #243: the timeline opens at the zoom that shows the most rows with room to read them (fitZoom), measured
  // the first time it opens with something on it; once zoomed by hand, it stays where it was put.
  let zoomed = false;
  function fit(node: HTMLElement) {
    if (!zoomed) zoom = fitZoom(laid.blocks.filter((b) => b.kind === 'row').map((b) => b.seconds), total, node.clientWidth);
    zoomed = true;
  }
  const zoomBy = (f: number) => ((zoomed = true), (zoom = Math.min(ZOOM_MAX, Math.max(1, zoom * f))));
  // Issue #245 (board 80): open, the strip shows a box around the part in view, in % of the whole; kept up to date as
  // the tracks scroll, zoom (they change width) or the window resizes.
  let view = $state({ left: 0, width: 100 });
  let viewKnown = $state(false); // the tracks have been measured: till then `view` says everything is in view
  function inView(node: HTMLElement) {
    const see = () => {
      const w = node.scrollWidth || 1;
      view = { left: (node.scrollLeft / w) * 100, width: Math.min(100, (node.clientWidth / w) * 100) };
      viewKnown = true;
    };
    const seen = new ResizeObserver(see);
    seen.observe(node);
    if (node.firstElementChild) seen.observe(node.firstElementChild);
    node.addEventListener('scroll', see, { passive: true });
    see();
    return { destroy: () => (seen.disconnect(), node.removeEventListener('scroll', see)) };
  }
  // The page keeps the drawer's height as its bottom scroll padding, so a row brought into view (a click on a block,
  // Play following the rows, the cursor) isn't left behind the drawer; and as --drawer, which lifts the corner links,
  // Undo and the messages above it.
  let drawerH = $state(0); // the drawer's height, px: the big preview stays above it
  function room(node: HTMLElement) {
    const html = document.documentElement;
    const seen = new ResizeObserver(([e]) => {
      const h = Math.round(e.borderBoxSize[0].blockSize);
      if (h === drawerH) return;
      drawerH = h;
      html.style.scrollPaddingBottom = `${h}px`;
      html.style.setProperty('--drawer', `${h}px`);
    });
    seen.observe(node);
    return { destroy: () => { seen.disconnect(); html.style.scrollPaddingBottom = ''; html.style.removeProperty('--drawer'); } };
  }

  // Each row lasts its take, or its read time without one, as Play the script times it.
  const upright = $derived(shapeOf(script.front) === 'upright');
  const caption = $derived(captionOf(script.front));
  // #251 (board 84): the row being recorded lasts as long as it has been recording, so its take grows red on the
  // timeline as you speak and pushes the rows after it right. It moves every frame, and the scale stays as it was when
  // recording started (the tracks widen instead): a 200 ms clock rescaling everything made it grow in steps and the
  // whole timeline twitch. Until the take is saved, the row keeps the length it was recorded for.
  let recNow = $state(Date.now());
  $effect(() => {
    if (!voice.recording) return;
    let frame = 0;
    const run = () => ((recNow = Date.now()), (frame = requestAnimationFrame(run)));
    run();
    return () => cancelAnimationFrame(frame);
  });
  const live = $derived(voice.recording || voice.saving?.id || '');
  const lengths = $derived.by(() => {
    const base = rowLength(voice.takes, speaking.wpm), id = live;
    if (!id) return base;
    // Counted from the cue to read (■), not the click: the ring's second before it is cropped off anyway.
    const seconds = voice.recording ? Math.max(0.1, (recNow - voice.started - CUE) / 1000) : voice.saving!.seconds;
    return (row: Row) => (row.id === id ? { seconds, take: true, words: null } : base(row));
  });
  const laid = $derived(layout(script, lengths, clipSeconds));
  const total = $derived(laid.total);
  // Made again only when rows are added, deleted or moved (CR-4): a new map on every key made each of the 300 blocks
  // that reads it work out its text and label again. The rows themselves stay the same objects while typing.
  const order = $derived(rows(script).map((r) => r.id).join(' '));
  const byId = $derived.by(() => (void order, untrack(() => sense('timeline: byId', () => new Map(rows(script).map((r) => [r.id, r]))))));
  const numbers = $derived.by(() => (void order, untrack(() => new Map(rows(script).map((r, i) => [r.id, i + 1])))));
  // SB-21: each row's clip longer than the row, drawn as a bar on the video's own tile.
  // A clip's length as the row uses it: its edited length (AS-5).
  const clipOf = (path: string, id: string) => { const row = byId.get(id); return row ? editedClip(row, path, clipSeconds) : clipSeconds(path); };
  const bars = $derived(sense('timeline: bars', () => clipBars(laid.blocks, (id) => byId.get(id)?.timeline ?? '', clipOf)));
  const barred = $derived(new Set(bars.map((b) => b.id)));
  // Kiva (2026-12-10): each video that ends before its turn, marked where it ends (ClipEnd.svelte).
  const ends = $derived(clipEnds(laid.blocks, clipOf));
  const setClip = (id: string, clip: Clip) => { const row = byId.get(id); if (row) onTimeline(id, changeChoices(row, (c) => (c.clip = clip))); };
  // The seconds the tracks' width stands for: the length before recording, kept while recording (see `lengths`), or
  // more once the recording outgrows it, the tracks then widening by as much.
  let idle = 0;
  const span = $derived.by(() => (live ? Math.max(total, idle) : (idle = total)));
  const widen = $derived(live && idle ? span / idle : 1);
  const pct = (seconds: number) => (span ? (seconds / span) * 100 : 0);

  // Ruler marks: a round step giving about 12 marks across the width (more when zoomed in).
  const ticks = $derived.by(() => {
    const steps = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
    const step = steps.find((s) => span / widen / s <= 12 * zoom) ?? 600;
    const list: number[] = [];
    for (let t = 0; t < span - step / 3; t += step) list.push(t); // none squeezed in at the right end
    return list;
  });

  // The pictures, as blob URLs from the script's folder, made while the timeline is open and freed after. Like the
  // previews (AP-39), only once it comes near the screen: opening a script doesn't wait on the timeline's work.
  let shown = $state(false);
  // urls: the files themselves, for the playing preview. small: what the blocks show (lib/timelinepics.ts): a photo's
  // small copy (camera photos shown as themselves were decoded again and again while scrolling, which made it lag), a
  // video's still from its start (#205: a dark chip with its name looked unloaded).
  let urls = $state<Record<string, string>>({});
  let small = $state<Record<string, string>>({});
  const paths = $derived(sense('timeline: paths', () => [...new Set(rows(script).flatMap((r) => pictureFiles(r).map((p) => p.path)))].join('\n')));
  // Read once the drawer is first open (or a preview on show), then kept while the script is open (PB-9): folding and
  // opening again read every file and made every video's still again.
  const looked = $derived.by(() => shown && (!hidden || (previewOn && (big || player.started || scrub))));
  let opened = $state(false);
  $effect(() => {
    if (looked) opened = true;
  });
  $effect(() => {
    const list = paths ? paths.split('\n') : [];
    if (!opened) return;
    const stop = readPictures(dir, list, { urls: (next) => (urls = next), small: (next) => (small = next) });
    return () => (stop(), (urls = {})); // its URLs are freed: none is left for the preview as a dead link
  });
  // PB-11: what draws the preview (Pixi.js, lib/shotstage.ts) is fetched in a quiet moment once the script has
  // pictures, and its renderer started there (AR-10l), so the first Play or unfold doesn't wait on it.
  $effect(() => {
    if (!paths) return;
    const stop = new AbortController();
    let stage: typeof import('../lib/shotstage') | undefined;
    void quiet(stop.signal).then(() => (stop.signal.aborted ? null : import('../lib/shotstage').then((m) => (stage = m).warm()))).catch(() => {});
    // A renderer started ahead and never taken is given back when the script is left: it kept the script's page alive.
    return () => (stop.abort(), stage?.cool());
  });
  // Videos play from the copies kept while the script is open (PF-22, lib/videokeep.svelte.ts): never freed by folding
  // or playing, and the one on show is copied next.
  const playUrls = $derived({ ...urls, ...kept.urls });

  // Waveforms of the takes, by row id, made once each, and only for the takes in view or a view's width either side
  // (AR-5): every take was read and decoded on every visit. Asked for once the view has kept still for a moment: on
  // opening it is measured before the zoom fits (when everything looks in view), and a scroll passes many takes by.
  let waves = $state<Record<string, string>>({});
  $effect(() => {
    if (hidden || !shown || !span || !viewKnown) return;
    const from = ((view.left - view.width) / 100) * span, to = ((view.left + 2 * view.width) / 100) * span;
    const near = laid.blocks.filter((b) => b.kind === 'row' && b.take && voice.takes[b.id] && b.start <= to && b.start + b.seconds >= from);
    const takes = voice.takes;
    const ask = setTimeout(() => {
      for (const b of near) {
        waveform(dir, b.id, takes[b.id]).then((peaks) => {
          if (peaks && waves[b.id] !== wavePath(peaks)) waves = { ...waves, [b.id]: wavePath(peaks) };
        });
      }
    }, 150);
    return () => clearTimeout(ask);
  });

  const block = $derived(laid.blocks.find((b) => b.id === selected));

  // Playing (PR 3): a playhead runs along the timeline (along the thin strip when folded) and a preview shows the
  // picture of the moment (TimelinePreview.svelte): beside the tracks open, above the drawer's right end folded, and ⤢
  // makes it big, floating, moved and resized by hand (#226).
  let drag = $state<number | null>(null); // seconds from the top, while dragging
  // While the playhead is dragged (#207), the block and the picture under it.
  // Stopped, the playhead rests at the start and the preview shows the first block (SB-25: playing or not, the
  // drawer looks the same); a click on a block moves the playhead there (`pick`).
  const at = (t: number) => laid.blocks.findLast((b) => b.start <= t) ?? laid.blocks[0];
  const now = $derived(drag !== null ? at(drag) : !player.started ? laid.blocks[0]
    : laid.blocks.find((b) => b.id === player.row) ?? at(player.time));
  // Playing, the player's clock read every frame (PB-1; AU-14 for the lit word): its 100 ms tick cut up to 100 ms late,
  // a different amount each time, and skipped short words. `row` keeps a reading from the step before from counting for the new one.
  let frame = $state({ row: '', t: 0 });
  $effect(() => {
    if (!player.started || !player.on) return;
    let ask = requestAnimationFrame(function look() {
      frame = { row: player.row, t: player.smooth };
      ask = requestAnimationFrame(look);
    });
    return () => cancelAnimationFrame(ask);
  });
  // Seconds into `now`: dragged, where the playhead is; playing, read every frame (`frame`, PB-1) so a cut shows on
  // the frame it is due; paused, the player's own.
  const into = $derived(Math.min(drag !== null ? drag - (now?.start ?? 0) : frame.row === player.row && player.on ? frame.t : player.elapsed, now?.seconds ?? 0));
  // The playhead: playing, from the same reading every frame (Kiva, 2026-12-10: "the play bar isn't moving smoothly";
  // the player's own time moves on its 100 ms tick, ten steps a second).
  const headTime = $derived(drag ?? (player.on && now && frame.row === player.row ? now.start + into : player.time));

  // The playhead can be dragged (#207, board 80), playing or paused. Grabbing its dot, or pressing anywhere on the
  // ruler, pauses it there (a moving dot is hard to catch); it follows the pointer, and at the tracks' left or right
  // edge the tracks scroll that way; let go, it plays from there. The dot sits above the ruler's times, never on them.
  let box: HTMLElement | undefined; // .scroll, while open
  let pointerX = 0;
  let edgeLoop = 0;
  const EDGE = 40; // px from the box's sides where the tracks scroll
  function timeAt(x: number) {
    const b = box!.getBoundingClientRect(), r = box!.firstElementChild!.getBoundingClientRect();
    return Math.min(total, Math.max(0, ((Math.min(b.right, Math.max(b.left, x)) - r.left) / r.width) * span));
  }
  let heldStarted = false; // grabbed while playing or paused: stopping (Esc) while held drops the drag
  let wasOn = false; // playing when grabbed: it plays on from where it's let go (AU-13)
  function grab(e: PointerEvent) {
    if (!canPlay || !box || e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    wasOn = player.on;
    heldStarted = player.started;
    if (player.on) player.toggle();
    drag = timeAt((pointerX = e.clientX));
    edgeLoop = requestAnimationFrame(edge);
  }
  const move = (e: PointerEvent) => drag !== null && (drag = timeAt((pointerX = e.clientX)));
  function edge() {
    if (drag === null || !box) return;
    const b = box.getBoundingClientRect();
    const by = pointerX < b.left + EDGE ? pointerX - b.left - EDGE : pointerX > b.right - EDGE ? pointerX - b.right + EDGE : 0;
    if (by) (scrollTracks(box.scrollLeft + Math.sign(by) * Math.min(24, 2 + Math.abs(by) / 3)), (drag = timeAt(pointerX)));
    edgeLoop = requestAnimationFrame(edge);
  }
  function drop() {
    if (drag === null) return;
    cancelAnimationFrame(edgeLoop);
    const time = drag;
    drag = null;
    void Promise.resolve(player.cue(time)).then(() => wasOn && !player.on && player.toggle());
  }
  $effect(() => {
    if (!player.started && heldStarted && drag !== null) untrack(() => (cancelAnimationFrame(edgeLoop), (drag = null)));
  });
  // From the keyboard, the dot's ← and → jump 5 s, Home and End go to the start and the end (SB-25: no Stop).
  function nudge(e: KeyboardEvent) {
    const by = ({ ArrowLeft: -5, ArrowRight: 5, Home: -Infinity, End: Infinity } as Record<string, number>)[e.key];
    if (!by || !canPlay) return;
    e.preventDefault();
    player.cue(Math.min(Math.max(0, headTime + by), Math.max(0, total - 0.01)));
  }
  // SB-28 (Kiva, 2026-12-10, option A of https://claude.ai/artifact/4dcAq2Wvm61Prt5NWViCYT): folded, a drag along
  // the strip moves the playhead, and the script with it (a row comes into view as the playhead enters it); a plain
  // click still opens the drawer. The press becomes a drag once it has moved SLOP px: only then is the pointer
  // captured and the playing paused, and the click that follows the let-go is swallowed. `peek` is the time under
  // the pointer, for the label over the strip; `scrub` keeps the preview on show until the player is there.
  const SLOP = 4;
  const rowOf = (b: TimeBlock) => (b.kind === 'row' ? b.id : b.after);
  let pressX: number | null = null;
  let scrub = $state(false);
  let swallow = false;
  let peek = $state<number | null>(null);
  function reachMove(e: PointerEvent) {
    const el = e.currentTarget as HTMLElement, r = el.getBoundingClientRect();
    const t = Math.min(Math.max(0, total - 0.01), Math.max(0, ((e.clientX - r.left) / (r.width || 1)) * span));
    peek = t;
    if (pressX === null || !(e.buttons & 1)) return void (pressX = null);
    if (!scrub) {
      if (Math.abs(e.clientX - pressX) <= SLOP) return;
      el.setPointerCapture(e.pointerId);
      scrub = true;
      wasOn = player.on;
      heldStarted = player.started;
      if (player.on) player.toggle();
    }
    const before = drag === null ? null : at(drag);
    drag = t;
    const b = at(t);
    if (b && b !== before) onShow?.(rowOf(b));
  }
  function reachUp() {
    pressX = null;
    if (!scrub) return;
    swallow = true;
    setTimeout(() => (swallow = false)); // the click comes before this; from the keyboard none is ever swallowed
    const time = drag;
    void Promise.resolve(time !== null && canPlay ? player.cue(time) : null)
      .finally(() => ((drag = null), (scrub = false)))
      .then(() => wasOn && !player.on && player.toggle());
  }
  const barClick = () => (swallow ? (swallow = false) : fold(!hidden));
  // Folded, ← and → on the bar step the playhead a block at a time.
  function barKey(e: KeyboardEvent) {
    const by = ({ ArrowLeft: -1, ArrowRight: 1 } as Record<string, number>)[e.key];
    const b = by && hidden && now ? laid.blocks[laid.blocks.indexOf(now) + by] : null;
    if (!b) return;
    e.preventDefault();
    if (canPlay) player.pick(b.id);
    onShow?.(rowOf(b));
  }
  // SB-25: Space plays and pauses in the timeline too, even on its buttons (the Editor's Space leaves buttons alone,
  // and a block clicked keeps the focus). Not on its menus and fields (View's panel, the block's panel).
  function space(e: KeyboardEvent) {
    const el = e.target as HTMLElement;
    if (e.key !== ' ' || !canPlay || e.ctrlKey || e.metaKey || e.altKey || !el.closest?.('.blk, .grip, .strip, .step, .sec, .foldbar, .fold, .zoom')) return;
    e.preventDefault();
    player.playPause();
  }
  // While playing, the tracks scroll on their own to keep the playhead in view, a page at a time (#207), unless you
  // scrolled them yourself in the last few seconds: a wheel, a touch, or the strip under them (#336) (not a scroll
  // event, which focusing the dot or the tracks' own scrolling also send).
  // A wheel can scroll the box before its event reaches the page (the browser scrolls first, off the page's thread):
  // a scroll the follow didn't make waits `SETTLE` ms, so the follow never pulls back a hand scroll whose wheel is late.
  let ownAt = -Infinity;
  const OWN = 5000;
  const SETTLE = 300;
  let lastLeft = 0; // where the tracks were scrolled when the follow last looked
  let movedAt = -Infinity; // when the follow last found them somewhere else
  const scrollTracks = (left: number) => box && (box.scrollLeft = left);
  function tracksBox(node: HTMLElement) {
    box = node;
    const own = () => (ownAt = performance.now());
    const kinds = ['wheel', 'touchmove'];
    kinds.forEach((k) => node.addEventListener(k, own, { passive: true }));
    return { destroy: () => (kinds.forEach((k) => node.removeEventListener(k, own)), (box = undefined)) };
  }
  let settling = 0;
  function follow() {
    clearTimeout(settling);
    if (!now || drag !== null || hidden || !box) return;
    const t = performance.now();
    if (t - ownAt < OWN) return;
    if (box.scrollLeft !== lastLeft) (lastLeft = box.scrollLeft), (movedAt = t);
    if (t - movedAt < SETTLE) return void (settling = window.setTimeout(follow, SETTLE - (t - movedAt)));
    const at = (pct(headTime) / 100) * box.firstElementChild!.clientWidth;
    if (at < box.scrollLeft || at > box.scrollLeft + box.clientWidth - EDGE) scrollTracks(at - EDGE), (lastLeft = box.scrollLeft);
  }
  $effect(() => {
    void [headTime, now, drag, hidden];
    untrack(follow);
    return () => clearTimeout(settling);
  });
  // Issue #336 (board 92): open, the strip is the tracks' scroll bar, under them, with ◀ ▶ at its ends (the browser's
  // own bar is hidden). A press on it puts the box there (a press inside the box drags it from where it was held);
  // letting go, or ◀ ▶, brings the row in the middle of the view into the script's view too (not while playing:
  // Play moves the page itself).
  const tracksId = $props.id();
  let held: number | null = null; // where in the box it was held, in % of the whole, while dragging
  const slideTo = (left: number) => box && ((ownAt = performance.now()), (box.scrollLeft = (left / 100) * box.scrollWidth));
  const pointAt = (e: PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * 100;
  };
  function press(e: PointerEvent) {
    if (!box || e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const at = pointAt(e);
    held = at >= view.left && at <= view.left + view.width ? at - view.left : view.width / 2;
    slideTo(at - held);
  }
  const slideMove = (e: PointerEvent) => held !== null && slideTo(pointAt(e) - held);
  function letGo() {
    if (held === null) return;
    held = null;
    showMiddle();
  }
  function showMiddle() {
    if (!box || player.on) return;
    const t = ((box.scrollLeft + box.clientWidth / 2) / (box.scrollWidth || 1)) * span;
    const b = laid.blocks.findLast((x) => x.start <= t) ?? laid.blocks[0];
    if (b) onShow?.(b.kind === 'row' ? b.id : b.after);
  }
  // ◀ ▶ (and ← → on the strip) move half the view; Home and End go to the ends.
  function step(by: number) {
    if (!box) return;
    ownAt = performance.now();
    box.scrollLeft += by * box.clientWidth;
    showMiddle();
  }
  function stripKey(e: KeyboardEvent) {
    const by = { ArrowLeft: -0.5, ArrowRight: 0.5, Home: -Infinity, End: Infinity }[e.key];
    if (by === undefined || !box) return;
    e.preventDefault();
    if (Math.abs(by) === Infinity) slideTo(by < 0 ? 0 : 100), showMiddle();
    else step(by);
  }
  // ⤢ big or small is remembered in this browser for every script (SB-25), as the big one's place is.
  const BIG = 'timeline-preview-big';
  let big = $state(recall(BIG) === '1');
  $effect(() => keep(BIG, big ? '1' : ''));
  // ✕ closes the preview (#225, board 80); it stays closed, in this browser for every script, until Show preview in
  // the drawer's bar brings it back (there whenever it is closed, SB-25).
  const PREVIEW = 'timeline-preview';
  let previewOn = $state(recall(PREVIEW) !== 'closed');
  const showPreview = (on: boolean) => keep(PREVIEW, (previewOn = on) ? '' : 'closed');
  // The text over the preview (SB-23): the row being said's dialogue (the sentence of the word heard, lit, when its take
  // has heard times) and / or its on-screen text (SB-26: both can show); none on a hold or placeholder, nor On screen
  // where the card already shows it. Read every frame (`frame`), as the script's lit word (AU-14): the player's 100 ms
  // tick skipped short words, more so on a busy computer.
  const nowRow = $derived(now?.kind === 'row' ? byId.get(now.id) : undefined);
  const words = $derived.by(() => {
    if (!caption.dialogue || !nowRow || now?.kind !== 'row') return null;
    const take = voice.takes[now.id];
    const shown = dialogueShown(nowRow.dialogue, take ? spokenTimes(nowRow.dialogue, take) : [], into);
    return shown.words.length ? shown : null;
  });
  // The on-screen text's parts, made again only when its words change (not every frame): each equation is drawn by KaTeX.
  const titleText = $derived(caption.onScreen && nowRow && now?.kind === 'row' && now.picks.length ? nowRow.onScreen : '');
  const title = $derived(onScreenShown(titleText));
  // The picture(s) on screen: a sequence's shot of the moment, a collage's all, a hold the last one before it; `from`,
  // the row whose Files hold them, for a video's edit (AS-5); `at`, how far into its shot the playhead is, so a video
  // shows that moment (SB-25: the preview is there paused too, and its video must follow the playhead, not autoplay).
  // A row's last shot from the top of the script: where a video running on (SB-20) or held after its row started.
  type OnScreen = { paths: string[]; card: string; tag: string; from?: string; at?: number };
  const lastShotStart = (rowId: string) => {
    const b = laid.blocks.find((x) => x.id === rowId);
    return b?.kind === 'row' && b.shots.length ? b.start + b.shots.at(-1)!.start : null;
  };
  const sinceShot = (rowId: string, b: TimeBlock, t: number) => { const s = lastShotStart(rowId); return s === null ? undefined : Math.max(0, b.start + t - s); };
  // What block `b` shows `t` seconds into it.
  function shotOf(b: TimeBlock, t: number): OnScreen {
    // SB-20: a video running on from an earlier row (or its row waiting for it) stays on screen.
    if (b.kind === 'hold' && b.clip) return { paths: [b.clip], card: '', tag: `Row ${numbers.get(b.after)} · clip plays on`, from: b.after, at: sinceShot(b.after, b, t) };
    const covered = coveredAt(b, t);
    if (covered) return { paths: [covered.path], card: '', tag: `Row ${numbers.get(covered.from)} · clip runs on`, from: covered.from, at: sinceShot(covered.from, b, t) };
    if (b.kind !== 'row') {
      if (b.kind === 'placeholder') return { paths: [], card: `Placeholder${b.label ? `: ${b.label}` : ''}`, tag: 'Placeholder' };
      const before = laid.blocks.slice(0, laid.blocks.indexOf(b)).findLast((x) => x.kind === 'row');
      const last = before?.kind === 'row' ? (before.collage ? before.picks : before.shots.slice(-1).map((x) => x.path)) : [];
      return { paths: last, card: last.length ? '' : 'Hold', tag: 'Hold', from: before?.id, at: before ? sinceShot(before.id, b, t) : undefined };
    }
    const n = numbers.get(b.id);
    if (!b.picks.length) return { paths: [], card: plain(byId.get(b.id)?.onScreen ?? '').trim() || `Row ${n}`, tag: `Row ${n}` };
    if (b.collage) return { paths: b.picks, card: '', tag: `Row ${n} · collage`, from: b.id };
    const i = Math.max(0, b.shots.findLastIndex((x) => x.start <= t));
    return { paths: [b.shots[i].path], card: '', tag: `Row ${n}${b.shots.length > 1 ? ` · ${i + 1} of ${b.shots.length}` : ''}`, from: b.id, at: Math.max(0, t - b.shots[i].start) };
  }
  // Where the next cut after `t` seconds into `b` falls: the block, and seconds into it.
  function nextCut(b: TimeBlock, t: number): { b: TimeBlock; t: number } | null {
    // Covered wholly by an earlier row's clip: no cut until the block after (its own pictures never show).
    const whole = !!coveredAt(b, b.seconds);
    if (b.covered && t < b.covered.seconds && !whole && !(b.kind === 'hold' && b.clip)) return { b, t: b.covered.seconds };
    if (b.kind === 'row' && !b.collage && !whole) {
      const next = b.shots.find((x) => x.start > t);
      if (next) return { b, t: next.start };
    }
    const after = laid.blocks[laid.blocks.indexOf(b) + 1];
    return after ? { b: after, t: 0 } : null;
  }
  // A shot's pictures, card, tag and each video's edit: what makes it a new layer in the preview.
  function describe(shot: OnScreen) {
    const row = shot.from ? byId.get(shot.from) : undefined;
    return JSON.stringify([shot.paths, shot.card, shot.tag, shot.paths.map((p) => (row && isVideo(p) ? editOf(row, p) : null))]);
  }
  function unpack(key: string) {
    const [paths, card, tag, edits] = JSON.parse(key) as [string[], string, string, (ClipEdit | null)[]];
    return { paths, card, tag, edits: Object.fromEntries(paths.map((p, i) => [p, edits[i]])) as Record<string, ClipEdit | null> };
  }
  const onScreen = $derived(now ? shotOf(now, into) : { paths: [], card: '', tag: '' });
  // Only a change of what's shown (or of its edit) gives the preview new pictures, not every tick of the clock.
  const showingKey = $derived(describe(onScreen));
  const showing = $derived(unpack(showingKey));
  // PB-1: the shot after this one, made ready under it (decoded, a video at its first frame), so its cut shows on the
  // frame it is due and every picture in it cuts together. Not while the playhead is dragged.
  const upcomingKey = $derived.by(() => {
    const cut = now && drag === null ? nextCut(now, into) : null;
    if (!cut) return '';
    const shot = shotOf(cut.b, cut.t);
    return JSON.stringify([describe(shot), shot.at ?? null]);
  });
  const upcoming = $derived.by(() => {
    if (!upcomingKey) return null;
    const [key, at] = JSON.parse(upcomingKey) as [string, number | null];
    const { paths, edits } = unpack(key);
    return { paths, edits, at: at ?? undefined };
  });
  // The videos about to be needed (CR-5): the one on show and the next ones in the script, copied into memory ahead of
  // the playhead. Nothing while the drawer is folded with no preview on show: a script only typed in copies none.
  const AHEAD = 3;
  const soon = $derived.by(() => {
    if (!looked) return '';
    const from = Math.max(0, now ? laid.blocks.indexOf(now) : 0);
    const next = laid.blocks.slice(from).flatMap((b) => (b.kind === 'row' ? b.picks : []));
    return [...new Set([...showing.paths, ...next].filter(isVideo))].slice(0, AHEAD).join('\n');
  });
  $effect(() => {
    const list = soon ? soon.split('\n') : [];
    untrack(() => want(list)); // it reads and sets `kept`: tracked, this effect would run itself again
  });

  let tipFor = $state(''); // the block hovered or focused, whose dialogue shows above it
  let tipEnd = $state(false); // the block is near the timeline's right edge: its text lines up with the block's right (UX-8)
  function showTip(b: TimeBlock, e: Event) {
    tipFor = b.id;
    const el = e.currentTarget as HTMLElement;
    const box = el.closest('.scroll')?.getBoundingClientRect();
    tipEnd = !!box && el.getBoundingClientRect().left + TIP > Math.min(box.right, innerWidth);
  }
  const TIP = 280; // the hover text's width, padding included

  function pick(b: TimeBlock) {
    if (readOnly) return (canPlay && player.pick(b.id), onComment?.(b.kind === 'row' ? b.id : b.after));
    const id = b.kind === 'hold' && b.clip ? b.after : b.id; // a row waiting for its clip (SB-20) is the row's choice
    selected = selected === id ? '' : id;
    if (canPlay) player.pick(b.id); // one cursor (SB-25): the playhead goes to the block; playing plays on from it
    // The drawer never leaves the screen, so a click brings its row into view while the panel stays at hand.
    if (selected) onShow?.(b.kind === 'row' ? b.id : b.after);
  }

  // What a block can do (AR-7b, lib/acts.md): its right-click menu. A hold or a placeholder acts on the row it follows.
  const blockActs = (b: TimeBlock) => () => {
    const row = b.kind === 'row' ? b.id : b.after;
    return [
      canPlay && { name: player.on && now?.id === b.id ? 'Pause' : 'Play from here', run: () => onPlayFrom(row) },
      !!onShow && { name: `Show row ${numbers.get(row) ?? ''}`.trim(), run: () => onShow(row) },
      readOnly && !!onComment && { name: 'Comment on this row', run: () => onComment(row) },
      '-' as const,
      !readOnly && b.kind !== 'row' && !(b.kind === 'hold' && b.clip) && { name: b.kind === 'hold' ? 'Remove the hold' : 'Remove the placeholder', run: () => onRemoveAfter(row), danger: true },
    ];
  };

  const tip = (b: TimeBlock) => {
    if (b.kind === 'hold' && b.clip) return `Row ${numbers.get(b.after)} waits · its clip plays on ${secs(b.seconds)}, in silence`;
    if (b.kind === 'hold') return `Hold · ${secs(b.seconds)} on the last picture`;
    if (b.kind === 'placeholder') return `Placeholder · ${secs(b.seconds)}${b.label ? ` — ${b.label}` : ''}`;
    const row = byId.get(b.id);
    const none = b.kind === 'row' && !b.picks.length && !plain(row?.onScreen ?? '').trim() ? ' · No picture' : '';
    return `Row ${numbers.get(b.id)} · ${secs(b.seconds)}${none}${row?.dialogue.trim() ? ` — “${plain(row.dialogue).trim()}”` : ''}`;
  };

</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section class="timeline" class:folded={hidden} onkeydown={space} aria-label="Timeline" data-videos-kept={kept.inMemory.length} data-tour={readOnly ? 'review-timeline' : 'timeline'} bind:this={section} use:near={() => (shown = true)} use:room use:pinDown use:fullWidth={!readOnly}>
  {#if now && previewOn && (big || (hidden && (player.started || scrub)))}{@render preview(false)}{/if}
  <div class="top">
    <!-- The whole bar folds and unfolds the drawer; folded, a thin strip of the blocks (and the playhead) shows. -->
    <button class="foldbar" aria-expanded={!hidden} onclick={barClick} onkeydown={barKey}>
      <svg class="chev" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6" /></svg>
      <span class="title">Timeline</span>
      {#if total}<span class="sum" title={readOnly ? 'Click a block to comment on its row' : 'From the takes, read time where there is none'}>{clock(total)}</span>{/if}
      {#if hidden && total}
        {@render strip(false)}
      {:else}
        <span class="grow"></span>
      {/if}
    </button>
    {#if now && !previewOn}
      <!-- Blue text with a small picture, like Fold (#333, board 92). -->
      <button class="show" onclick={() => showPreview(true)}><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 16l5-5 4 4 3-3 6 6" /><circle cx="16" cy="9" r="1.5" /></svg>Show preview</button>
    {/if}
    {#if !hidden && total}
      <span class="zoom" role="group" aria-label="Zoom">
        <button aria-label="Zoom out" title="Zoom out" disabled={zoom <= 1} onclick={() => zoomBy(1 / 2)}>−</button>
        <button aria-label="Zoom in" title="Zoom in" disabled={zoom >= ZOOM_MAX} onclick={() => zoomBy(2)}>+</button>
      </span>
      <TimelineView {canPlay} {caption} {onCaption} shape={readOnly ? undefined : upright ? 'upright' : 'wide'} {onShape} {onNotice} />
    {/if}
    {#if !hidden && Object.keys(kept.loading).length}
      <span class="keeping" role="status"><Spin />Loading videos for smooth playing, {kept.inMemory.length + 1} of {kept.total}</span>
    {/if}
    <!-- Fold sits at the far right, after zoom and View (#238, board 80); the bar still folds too. -->
    <button class="fold" aria-expanded={!hidden} onclick={() => fold(!hidden)}>{hidden ? 'Unfold' : 'Fold'}</button>
  </div>

  {#if !hidden}
  <div {@attach glide} class="body" transition:slide={{ duration: 150 }}>
    {#if !total}
      <p class="empty help">The timeline fills in as rows get dialogue or a take.</p>
    {:else}
      <div class="beside">
      <div class="lanes">
      <div class="scroll" id={tracksId} use:fit use:inView use:tracksBox>
        <div class="tracks" style:width="{zoom * widen * 100}%">
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div class="ruler" class:grab={canPlay} aria-hidden="true" onpointerdown={grab} onpointermove={move} onpointerup={drop} onpointercancel={drop}>
            {#each ticks as t (t)}<span style:left="{pct(t)}%">{clock(t)}</span>{/each}
          </div>
          <div class="lane">
            {#each laid.lanes as lane (lane.start + lane.title)}
              <button class="sec" style:left="{pct(lane.start)}%" style:width="{pct(lane.seconds)}%" title="{lane.title} · {clock(lane.seconds)}"
                onclick={() => lane.first && onShow?.(lane.first)}><span class="name">{#if lane.title}<span data-hide>{lane.title}</span>{:else}Untitled section{/if} <span class="len">· {clock(lane.seconds)}</span></span></button>
            {/each}
          </div>
          <div class="lane blocks">
            {#each laid.blocks as b (b.id)}
              {@const row = b.kind === 'row' ? byId.get(b.id) : undefined}
              <button class="blk {b.kind}" class:on={(selected === b.id || (b.kind === 'hold' && !!b.clip && selected === b.after)) && !player.on} class:barred={barred.has(b.id)} class:wait={b.kind === 'hold' && !!b.clip} class:now={now?.id === b.id} style:left="{pct(b.start)}%" style:width="{pct(b.seconds)}%"
                aria-label={tip(b)} aria-pressed={selected === b.id} onclick={() => pick(b)} {@attach acts(blockActs(b))}
                onmouseenter={(e) => showTip(b, e)} onmouseleave={() => (tipFor = '')} onfocus={(e) => showTip(b, e)} onblur={() => (tipFor = '')}>
                {#if b.kind === 'row'}
                  {#if !b.picks.length}
                    {@const words = plain(row?.onScreen ?? '').trim()}
                    <span class="card">{#if words}<span data-hide>{words}</span>{:else}<svg class="none" aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 16l5-5 4 4 3-3 6 6" /><circle cx="16" cy="9" r="1.5" /><path class="halo" d="M4 3l17 18" /><path d="M4 3l17 18" /></svg>{/if}</span>
                  {:else if b.collage}
                    <span class="collage" class:grid={b.picks.length === 4}>
                      {#each b.picks as path (path)}{@render picture(path)}{/each}
                    </span>
                  {:else}
                    <span class="seq">
                      {#each b.shots as shot (shot.path)}
                        <span class="shot" style:width="{(Math.min(shot.seconds, b.seconds - shot.start) / b.seconds) * 100}%">{@render picture(shot.path)}</span>
                      {/each}
                    </span>
                  {/if}
                  <span class="n">{numbers.get(b.id)}</span>
                  {#if b.picks.length > 1}<span class="mode">{b.collage ? 'Collage' : `Sequence · ${b.picks.length}`}</span>{/if}
                {:else if b.kind === 'hold' && b.clip}
                  <span class="hold-in clip">{#if small[b.clip]}<img src={small[b.clip]} alt="" />{/if}</span>
                {:else if b.kind === 'hold'}
                  <span class="hold-in">❚❚ Hold<small>{secs(b.seconds)}</small></span>
                {:else}
                  <span class="ph-in">Placeholder · {secs(b.seconds)}<small data-hide>{b.label}</small></span>
                {/if}
                {#if tipFor === b.id}<span class="tip" class:end={tipEnd} aria-hidden="true" data-hide>{tip(b)}</span>{/if}
              </button>
            {/each}
            <!-- SB-21: a row's clip longer than the row, as a bar on its own tile (and a tail over what follows). -->
            {#each bars as bar (bar.id)}
              <ClipBar {bar} {pct} still={small[bar.path]} on={selected === bar.id && !player.on} number={numbers.get(bar.id)} {readOnly} onChoose={(clip) => setClip(bar.id, clip)} />
            {/each}
            {#each ends as end (end.id + end.from)}<ClipEnd {end} {pct} number={numbers.get(end.id)} />{/each}
          </div>
          {#if now}
            <span class="head" aria-hidden="true" style:left="{pct(headTime)}%"></span>
            <button class="grip" class:held={drag !== null} style:left="{pct(headTime)}%" aria-label="Playhead at {clock(headTime)}: drag to play from somewhere else"
              title="Drag to play from somewhere else" onpointerdown={grab} onpointermove={move} onpointerup={drop} onpointercancel={drop} onkeydown={nudge}></button>
          {/if}
          <div class="lane voice">
            {#each laid.blocks as b (b.id)}
              {#if b.kind === 'row'}
                <span class="vo" class:said={b.take} class:rec={b.id === voice.recording} style:left="{pct(b.start)}%" style:width="{pct(b.seconds)}%">
                  {#if b.id === voice.recording}
                    <span class="recording" role="img" aria-label="Recording, {secs(b.seconds)}"></span>
                  {:else if b.take && waves[b.id]}
                    <svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="Take, {secs(b.seconds)}"><path d={waves[b.id]} /></svg>
                  {:else if !b.take && !countWords(byId.get(b.id)?.dialogue ?? '')}
                    <span class="read">no words · {secs(b.seconds)}</span>
                  {:else if !b.take}
                    <span class="read">no take · read time {secs(b.seconds)}</span>
                  {/if}
                </span>
              {/if}
            {/each}
          </div>
        </div>
      </div>
      <!-- The tracks' scroll bar is the strip (#336, board 92), with ◀ ▶ at its ends. -->
      <div class="slider">
        <button class="step" aria-label="Scroll left" title="Scroll left" disabled={view.left <= 0.1} onclick={() => step(-0.5)}><svg aria-hidden="true" viewBox="0 0 10 10"><path d="M7 1.5L3 5l4 3.5z" /></svg></button>
        {@render strip(true)}
        <button class="step" aria-label="Scroll right" title="Scroll right" disabled={view.left + view.width >= 99.9} onclick={() => step(0.5)}><svg aria-hidden="true" viewBox="0 0 10 10"><path d="M3 1.5L7 5l-4 3.5z" /></svg></button>
      </div>
      </div>
      {#if now && previewOn && !big}{@render preview(true)}{/if}
      </div>

      {#if readOnly}
        <!-- In Review, only the tracks. Playing or not, the panel stays (SB-25). -->
      {:else if block}
        <TimelinePanel {block} {byId} {numbers} {dir} {voice} {canPlay} {picture} {upright} bind:selected {onTimeline} {onFiles} {onRemoveAfter} {onPlayFrom} {onNotice} />
      {/if}
    {/if}
  </div>
  {/if}
</section>

<!-- PF-22: a thin bar along a video's foot while it is copied into memory. -->
{#snippet copying(path: string)}
  {#if path in kept.loading}<span class="copying" aria-hidden="true"><span style:width="{kept.loading[path] * 100}%"></span></span>{/if}
{/snippet}

{#snippet picture(path: string)}
  {#if isVideo(path) && small[path]}
    <span class="still"><img src={small[path]} alt="" /><span class="badge" aria-hidden="true">▶</span>{@render copying(path)}</span>
  {:else if isVideo(path)}
    <span class="vid" aria-hidden="true"><span>▶ <span data-hide>{path.split('/').at(-1)}</span></span>{@render copying(path)}</span>
  {:else if small[path]}
    <img src={small[path]} alt="" />
  {:else}
    <span class="gap" aria-hidden="true"></span>
  {/if}
{/snippet}

<!-- The preview while playing (#226, board 85): docked in the open drawer, right of the tracks; folded, above the
     drawer's right end; big, floating where it was left. -->
{#snippet preview(docked: boolean)}
  <TimelinePreview paths={showing.paths} edits={showing.edits} at={onScreen.at} next={upcoming} urls={playUrls} card={showing.card} placeholder={now?.kind === 'placeholder'} tag={showing.tag} said={words} {title}
    time={headTime} total={player.started ? player.total : total} on={player.on} onPlay={() => player.playPause()} {upright} {docked} drawer={drawerH} end={() => section?.getBoundingClientRect().right ?? innerWidth} bind:big onClose={() => showPreview(false)} />
{/snippet}

<!-- The thin strip of the whole script: in the bar when folded; open, it is the tracks' scroll bar, under them (#336),
     with the sections above the blocks and a box around the part in view (#245). A picked block lights up in it,
     except while playing (#335); the playhead only while playing. -->
{#snippet marks()}
  {#each laid.blocks as b (b.id)}<span class="mark-b" class:on={selected === b.id && !player.on} class:now={now?.id === b.id} style:left="{pct(b.start)}%" style:width="{pct(b.seconds)}%"></span>{/each}
  {#if now}<span class="head" style:left="{pct(headTime)}%"></span>{/if}
{/snippet}
{#snippet strip(open: boolean)}
  {#if open}
    <span class="strip open" role="scrollbar" tabindex="0" aria-label="Scroll the timeline" aria-controls={tracksId} aria-orientation="horizontal"
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(view.width >= 100 ? 0 : (view.left / (100 - view.width)) * 100)}
      onpointerdown={press} onpointermove={slideMove} onpointerup={letGo} onpointercancel={letGo} onkeydown={stripKey}>
      {#each laid.lanes as lane (lane.start + lane.title)}<span class="mark-s" style:left="{pct(lane.start)}%" style:width="{pct(lane.seconds)}%"></span>{/each}
      {@render marks()}
      <span class="view" style:left="{view.left}%" style:width="{view.width}%"></span>
    </span>
  {:else}
    <!-- Folded (SB-28): a drag along it moves the playhead; a click is the bar's, and opens the drawer. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <span class="reach" onpointerdown={(e) => e.button === 0 && (pressX = e.clientX)} onpointermove={reachMove} onpointerup={reachUp} onpointercancel={reachUp}
      onpointerleave={() => scrub || ((peek = null), (pressX = null))}>
      <span class="strip" aria-hidden="true">{@render marks()}</span>
      {#if peek !== null}{@const b = at(drag ?? peek)}<span class="at" style:left="{pct(drag ?? peek)}%">{clock(drag ?? peek)}{b ? ` · row ${numbers.get(rowOf(b))}` : ''}</span>{/if}
    </span>
  {/if}
{/snippet}

<style>
  /* The drawer (SB-4): sticks to the bottom of the screen; at the end of the script it rests under the last row, so
     that row is never hidden behind it. Open, at most about half the screen: the rest scrolls inside .body (not the
     section, which would clip the preview above it). A page shorter than the window adds --pin above it (lib/pindown.ts),
     or it would sit right under the last row. */
  .timeline { position: sticky; bottom: 0; z-index: 4; margin-top: calc(32px + var(--pin, 0px)); padding: 0 16px; border: 1px solid var(--line); border-bottom: 0; border-radius: 12px 12px 0 0; background: var(--ground); box-shadow: 0 -6px 20px rgba(0, 0, 0, 0.08); }
  .body { max-height: calc(50vh - 48px); overflow-y: auto; padding-bottom: 16px; }
  .foldbar { flex: 1 1 320px; display: flex; align-items: center; gap: 12px; min-width: 0; min-height: 44px; padding: 0; border: 0; background: none; font: inherit; color: inherit; text-align: left; cursor: pointer; }
  /* Open, its controls (Speed, Wide / Upright, Text, zoom) need the room for Fold to stay on the line at 1280 px (SB-23). */
  .chev { flex: none; fill: none; stroke: var(--accent); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; transform: rotate(180deg); }
  .folded .chev { transform: none; }
  .title { font-size: 14px; font-weight: 600; }
  .strip { position: relative; flex: 1; min-width: 60px; height: 8px; }
  /* Folded (SB-28): the strip is reached over the bar's whole height, and a label says where the pointer is. */
  .reach { position: relative; flex: 1; min-width: 60px; align-self: stretch; display: flex; align-items: center; cursor: ew-resize; touch-action: none; }
  .at { position: absolute; bottom: calc(100% - 6px); z-index: 6; transform: translateX(-50%); padding: 3px 8px; border-radius: 6px; background: var(--ink); color: var(--ground); font-size: 12px; white-space: nowrap; font-variant-numeric: tabular-nums; pointer-events: none; }
  .strip span { position: absolute; top: 0; bottom: 0; box-sizing: border-box; border-right: 2px solid var(--ground); border-radius: 3px; background: #c9d7f2; }
  .strip .mark-b.on { background: var(--accent); }
  .strip .mark-b.now { background: #f2c3ad; }
  .strip .head { top: -4px; bottom: -4px; border: 0; border-radius: 0; background: #d9480f; }
  /* Open, the strip is the tracks' scroll bar (#336, board 92): grey section boxes above the blue line boxes, a box
     round the part in view, ◀ ▶ at its ends. The browser's own bar is hidden; Shift + wheel and trackpads still scroll. */
  .slider { display: flex; align-items: center; gap: 6px; margin: 8px 0 4px; }
  .strip.open { height: 24px; cursor: pointer; touch-action: none; border-radius: 4px; }
  .strip.open:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .strip.open span { pointer-events: none; }
  .strip.open .mark-s { top: 3px; bottom: auto; height: 6px; background: #d4d4d4; }
  .strip.open .mark-b { top: 12px; bottom: auto; height: 8px; }
  .strip.open .head { top: 0; bottom: 0; }
  .strip .view { top: 0; bottom: 0; border: 1.5px solid #6b7fa8; border-radius: 4px; background: color-mix(in srgb, var(--accent) 8%, transparent); }
  .step { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 22px; padding: 0; border: 1px solid var(--line-strong); border-radius: 4px; background: #fff; color: #3d3d3d; }
  .step svg { width: 10px; height: 10px; fill: currentColor; }
  .step:disabled { opacity: 0.4; }
  .head { position: absolute; top: 7px; bottom: 0; width: 2px; margin-left: -1px; background: #d9480f; pointer-events: none; z-index: 2; }
  /* The playhead's dot (#207): in the ruler's top band, above its times; the button round it is far bigger than the
     dot, so it's easy to catch. */
  .grip { position: absolute; top: -4px; z-index: 3; width: 32px; height: 26px; margin-left: -16px; padding: 0; border: 0; border-radius: 6px; background: none; cursor: grab; touch-action: none; }
  .grip::before { content: ''; position: absolute; left: 50%; top: 4px; width: 14px; height: 14px; margin-left: -7px; box-sizing: border-box; border: 2px solid #fff; border-radius: 50%; background: #d9480f; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3); }
  .grip:hover::before, .grip.held::before { transform: scale(1.2); }
  .grip.held { cursor: grabbing; }
  .blk.now { box-shadow: inset 0 0 0 2px #d9480f; }
  /* Open, the preview sits right of the tracks (#226); the strip and tracks take the rest. */
  .beside { display: flex; gap: 14px; align-items: flex-start; }
  .lanes { flex: 1 1 auto; min-width: 0; }
  .top { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; padding: 2px 0; }
  .timeline:not(.folded) .top { margin-bottom: 6px; }
  .sum { font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .grow { flex: 1; }
  .zoom { display: inline-flex; gap: 2px; }
  .zoom button { width: 32px; height: 32px; border: 1px solid var(--line-strong); border-radius: 6px; background: #fff; font-size: 15px; }
  .zoom button:disabled { opacity: 0.4; }
  .show { flex: none; display: inline-flex; align-items: center; gap: 5px; min-height: 44px; padding: 0 4px; border: 0; background: none; font-size: 13px; color: var(--accent); cursor: pointer; }
  .show svg { flex: none; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .fold { flex: none; min-height: 44px; padding: 0 4px; border: 0; background: none; font-size: 13px; color: var(--accent); cursor: pointer; }
  .empty { margin: 0; font-size: 13px; color: var(--muted); }
  .scroll { overflow-x: auto; padding-top: 4px; scrollbar-width: none; }
  .tracks { position: relative; min-width: 100%; }
  .ruler { position: relative; height: 32px; margin-bottom: 4px; border-bottom: 1px solid var(--line); touch-action: none; }
  .ruler.grab { cursor: pointer; }
  .ruler span { position: absolute; bottom: 2px; padding-left: 3px; border-left: 1px solid var(--line-strong); font-size: 10px; line-height: 12px; color: #6b6b6b; font-variant-numeric: tabular-nums; }
  .lane { position: relative; height: 30px; margin-bottom: 4px; }
  .lane.blocks { height: 92px; }
  .lane.voice { height: 34px; margin-bottom: 0; }
  .sec, .blk, .vo { position: absolute; top: 0; bottom: 0; box-sizing: border-box; border: 1.5px solid var(--ground); }
  /* #332: a section's name and length stay pinned to the left of the view while the section is in it, and slide out
     with its end. Sticky needs the button to clip without being a scroll box: overflow: clip, never hidden. */
  .sec { padding: 0 10px; border-radius: 7px; background: #ededed; color: #3d3d3d; font-size: 13px; font-weight: 600; text-align: left; white-space: nowrap; overflow: clip; }
  .sec .name { position: sticky; left: 10px; display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; vertical-align: middle; }
  .sec .len { font-weight: 400; color: #6b6b6b; }
  .blk { padding: 0; border-radius: 7px; background: #fff; box-shadow: inset 0 0 0 1px #e0e0e0; overflow: visible; text-align: left; }
  .blk.on { box-shadow: inset 0 0 0 2px var(--accent); }
  .blk:hover { filter: brightness(0.97); }
  .seq, .collage, .card, .hold-in, .ph-in { position: absolute; inset: 1px; display: flex; overflow: hidden; border-radius: 6px; }
  .seq { gap: 2px; padding: 2px; }
  .shot { height: 100%; flex: none; overflow: hidden; border-radius: 3px; }
  .collage { align-items: center; justify-content: center; background: #f4f4f4; }
  .collage img, .collage .vid, .collage .gap, .collage .still { height: 62px; width: auto; max-width: 48%; margin: 0 1px; }
  .seq img, .seq .vid, .seq .gap, .seq .still { width: 100%; height: 100%; object-fit: cover; display: block; }
  .vid { display: flex; align-items: flex-end; box-sizing: border-box; padding: 4px; background: #2b2b2b; color: #eee; font-size: 10px; overflow: hidden; white-space: nowrap; }
  .gap { display: block; background: #e4e4e4; min-width: 20px; }
  .card { align-items: center; justify-content: center; padding: 8px; background: #f4f4f4; color: var(--muted); font-size: 11px; line-height: 1.35; text-align: center; }
  /* #264: a row with no picture and no On screen words: a picture with a line through it, centred. */
  .card .none { width: 22px; height: 22px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
  .card .none .halo { stroke: #f4f4f4; stroke-width: 4; }
  .hold-in, .ph-in { flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 6px; font-size: 11px; font-weight: 500; color: #3d3d3d; text-align: center; }
  .hold-in { background: repeating-linear-gradient(135deg, #f4f4f4 0 6px, #eaeaea 6px 12px); }
  /* SB-21: the row waiting for its clip is the video's tile carried on: its still, faded and hatched. */
  .hold-in.clip { padding: 0; background: #3d3d3d; }
  .hold-in.clip img { width: 100%; height: 100%; object-fit: cover; object-position: right; opacity: 0.55; filter: grayscale(0.3); }
  .hold-in.clip::after { content: ''; position: absolute; inset: 0; background: var(--clip-hatch); }
  .blk.barred .shot:last-child .badge { display: none; }
  /* SB-20: a clip running on, a dark band along the foot of the blocks it covers; clicks go through to them. */
  .ph-in { border: 1px dashed #9a9a9a; background: #fafafa; }
  small { font-size: 11px; font-weight: 400; color: var(--muted); overflow: hidden; text-overflow: ellipsis; max-width: 100%; white-space: nowrap; }
  .n, .mode { position: absolute; top: 4px; padding: 1px 5px; border-radius: 4px; background: rgba(255, 255, 255, 0.92); font-size: 11px; }
  .n { left: 4px; font-weight: 600; }
  .mode { right: 4px; font-size: 10px; color: #3d3d3d; }
  .tip.end { left: auto; right: 0; }
  .tip { position: absolute; left: 0; bottom: calc(100% + 8px); z-index: 6; width: 260px; padding: 8px 10px; border-radius: 8px; background: var(--ink); color: #f5f5f5; font-size: 12px; line-height: 1.45; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.2); }
  .vo { display: flex; align-items: center; justify-content: center; border-radius: 7px; background: #fafafa; overflow: hidden; }
  .vo.said { background: #f3f6fd; }
  .vo.rec { background: #f04438; box-shadow: inset 0 0 0 1px var(--danger); }
  .recording { width: 100%; height: 100%; }
  .vo svg { width: 100%; height: 30px; }
  .vo path { stroke: var(--accent); stroke-width: 2; vector-effect: non-scaling-stroke; fill: none; }
  .read { width: calc(100% - 12px); padding: 3px 0; border: 1px dashed #a8a8a8; border-radius: 4px; color: var(--muted); font-size: 11px; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* A video's still (#205), with a small ▶ so it reads as a clip. */
  .copying { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: rgb(255 255 255 / 0.2); }
  .copying span { display: block; height: 100%; background: var(--accent); }
  .keeping { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); font-size: 12px; white-space: nowrap; }
  .vid { position: relative; }
  .still { position: relative; display: inline-block; overflow: hidden; }
  .still img { width: 100%; height: 100%; max-width: none; margin: 0; object-fit: cover; display: block; }
  .still .badge { position: absolute; left: 3px; bottom: 3px; padding: 0 4px; border-radius: 3px; background: rgb(0 0 0 / 0.55); color: #fff; font-size: 9px; line-height: 14px; }
  .collage .still img { width: auto; }
  /* Four make a 2×2 grid, as in the preview and the exports (lib/collage.ts). */
  .collage.grid { display: grid; grid-template: 1fr 1fr / 1fr 1fr; gap: 2px; padding: 2px; }
  .collage.grid img, .collage.grid .vid, .collage.grid .gap, .collage.grid .still { width: 100%; height: 100%; max-width: none; margin: 0; object-fit: cover; min-height: 0; }
</style>
