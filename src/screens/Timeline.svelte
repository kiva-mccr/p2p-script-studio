<script lang="ts" module>
  import { tourStep } from '../lib/tour';
  // This part's own cards in the guided tour (TR-1, lib/tour.md); Write's is two since KP-80 (one was three times the rest).
  tourStep('write', 70, { target: 'timeline', title: 'The storyboard timeline', text: 'The video in rough: every row\'s pictures in order, timed by its take. It folds away at the bottom of the screen: click its bar, or scroll past the bottom, to open it. Click a block to pick its pictures or cut on a word; a video longer than its row runs on under the next.', unfold: true });
  tourStep('write', 75, { target: 'timeline', title: 'Watching it play', text: 'Here it plays with the sound off. While it plays, a small preview shows beside the tracks; ⤢ makes it big, to move and resize. View sets the playback speed and puts the words over the preview. Full, Big preview and Storyboard fill the window; the ` key steps through them and Esc comes back.', unfold: true, show: 'play' });
  tourStep('review', 60, { target: 'review-timeline', title: 'The timeline, to look at', text: 'The same timeline as Write, read only. Comment on a block and it lands on its row, "on the timeline".', unfold: true });
  tourStep('helpers', 80, { helper: 'wheel-zoom', sign: '.wheel-words', unfold: true, demo: 'wheel', title: 'The wheel zooms the timeline', text: 'Turn the wheel on the timeline to zoom. Hold Shift to scroll along it.' });
</script>

<script lang="ts">
  import type { Offer } from '../lib/undo.svelte';
  import IcChevronUp from '@lucide/svelte/icons/chevron-up';
  import IcGauge from '@lucide/svelte/icons/gauge';
  import IcImage from '@lucide/svelte/icons/image';
  import IcMinus from '@lucide/svelte/icons/minus';
  import Icon from './Icon.svelte';
  import IcPlus from '@lucide/svelte/icons/plus';
  import { opens } from '../lib/opening.svelte';
  import { sense, sensors } from '../lib/sense';
  import { glide } from '../lib/glide';
  import { helpers } from '../lib/helpers.svelte';
  import { untrack } from 'svelte';
  import { slide } from 'svelte/transition';
  import { readPictures } from '../lib/timelinepics';
  import { SplatSmalls } from '../lib/splatsmall.svelte';
  import { quiet } from '../lib/quiet';
  import { kept } from '../lib/videokeep.svelte';
  import Spin from './Spin.svelte';
  import { speaking } from '../lib/readtime.svelte';
  import { clock } from '../lib/time';
  import { playback, rateText } from '../lib/speed.svelte';
  import { keep, recall } from '../lib/remember';
  import { rows, type Row, type Script } from '../lib/script';
  import { fitZoom, insetsOf, layout, pictureFiles, placeKey, readChoices, shapeOf, ZOOM_MAX, type FreeBox, type Shape, type TimeBlock } from '../lib/timeline';
  import type { Outline } from '../lib/insetstack';
  import { placeByHand } from '../lib/places';
  import { grabsOf, movePlace, pickedCollage } from '../lib/grabs';
  import { swapActs, swapIn, swapWays, type Swapping, type SwapTo } from '../lib/swap';
  import { readLayers } from '../lib/layers';
  import { clipSeconds } from '../lib/cliplength.svelte';
  import type { Player } from '../lib/play.svelte';
  import { CUE, rowLength, type VoiceOver } from '../lib/voice.svelte';
  import { waveform } from '../lib/waveform';
  import TimelinePreview from './TimelinePreview.svelte';
  import TimelineStrip from './TimelineStrip.svelte';
  import TimelineTracks from './TimelineTracks.svelte';
  import { Playhead } from '../lib/playhead.svelte';
  import { PreviewHost } from '../lib/previewhost.svelte';
  import { early } from '../lib/backwards';
  import { TracksScroll } from '../lib/timelinescroll.svelte';
  import TimelineView from './TimelineView.svelte';
  import TimelineLayout from './TimelineLayout.svelte';
  import TimelineBoard from './TimelineBoard.svelte';
  import type { Board } from './Export.svelte';
  import { ShownAs } from '../lib/shownas.svelte';
  import { near } from '../lib/near';
  import { pinDown } from '../lib/pindown';
  import { fullWidth } from '../lib/fullwidth';
  import { watchPushes } from '../lib/drawerpush';
  import { captionOf, type Caption } from '../lib/caption';
  import { plugging } from '../lib/plugged.svelte';
  import { frameDraw } from '../lib/framedraw.svelte';

  // The storyboard timeline (SB-1, board 63), in a drawer at the bottom of the screen (SB-4, board 76): sections, rows with their pictures, and
  // the voice-over, laid out in time. Mostly a view of the script; the only choices are the pictures and the holds
  // and placeholders, kept in each row's Timeline line. selected: the block picked (a row id, or "hold:<id>" /
  // "placeholder:<id>"), shared with the bars in the script. onTimeline sets a row's Timeline line; onFiles its
  // Files; onRemoveAfter removes the hold or placeholder after a row (with Undo); onShow scrolls to a row.
  // readOnly (Review): no choices; a click on a block comments on its row (onComment), a hold or placeholder on the
  // row before it. onShape sets the video's shape (SB-3), wide or upright, for the preview, its collages and the export.
  // onCaption sets the text over the preview (SB-23): in Write and Review, kept in the script for everyone.
  // onStill sets the script's length for every silent row (SB-30, `silent rows` in its front matter).
  // root and here: the shared folder and this script's folder, for Reuse a file on the inset track (Write only).
  let { script, dir, root, here = '', voice, player, canPlay, selected = $bindable(), readOnly = false, onTimeline = () => {}, onFiles = () => {},
    onRemoveAfter = () => {}, onShow, onComment, onShape = () => {}, onCaption = () => {}, onLayers = () => {}, onPlace = () => {}, onStill = () => {}, onPlayFrom, onNotice, onUndo, onPrintBoard }: {
    script: Script; dir: FileSystemDirectoryHandle; root?: FileSystemDirectoryHandle; here?: string; voice: VoiceOver; player: Player; canPlay: boolean; selected: string; readOnly?: boolean;
    onTimeline?: (id: string, line: string) => void; onFiles?: (id: string, files: string[], line?: string) => void; onRemoveAfter?: (id: string) => void;
    onShow?: (id: string) => void; onComment?: (row: string) => void; onShape?: (shape: Shape) => void; onLayers?: (keys: string[]) => void; onPlace?: (lines: [string, string][], keys: string[]) => void; onCaption?: (caption: Caption) => void; onStill?: (seconds: number) => void; onPlayFrom: (id: string) => void; onNotice: (message: string) => void; onUndo?: (offer: Offer) => void;
    onPrintBoard?: (board: Board) => void;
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
  // TL-1: the drawer, or filling the window with the preview beside or above the tracks (lib/shownas.svelte.md).
  const shownAs = new ShownAs({ get section() { return section; }, get total() { return total; }, get now() { return head.now; }, unfold: () => ((auto = false), hidden && ((hidden = false), (byTour = false))), get onShow() { return onShow; }, letGo: () => !!(insetPicked || pickedLine) && ((insetPicked = ''), (pickedLine = ''), true) });
  $effect(shownAs.stepKey); $effect(shownAs.backKey);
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
  // Measured in a ResizeObserver's first call, never as the tracks are made (screens.md, AR-10d; RL-3a: they are made
  // again on every unfold).
  function fit(node: HTMLElement) {
    if (zoomed) return;
    const seen = new ResizeObserver(([e]) => {
      seen.disconnect();
      if (!zoomed) zoom = fitZoom(laid.blocks.filter((b) => b.kind === 'row').map((b) => b.seconds), total, e.contentRect.width); // no side padding
      zoomed = true;
    });
    seen.observe(node);
    return { destroy: () => seen.disconnect() };
  }
  // A step in or out (the − + buttons, and the wheel over the tracks: lib/wheelzoom.md); false when it can't go further.
  function zoomBy(f: number): boolean {
    const to = Math.min(ZOOM_MAX, Math.max(1, zoom * f));
    if (to === zoom) return false;
    zoomed = true;
    zoom = to;
    return true;
  }
  // The page keeps the drawer's height as its bottom scroll padding, so a row brought into view (a click on a block,
  // Play following the rows, the cursor) isn't left behind the drawer; and as --drawer, which lifts the corner links,
  // Undo and the messages above it.
  let drawerH = $state(0); // the drawer's height, px: the big preview stays above it
  function room(node: HTMLElement) {
    const html = document.documentElement;
    const seen = new ResizeObserver(([e]) => {
      // TL-1: filling the window, no drawer for Undo and the messages to sit above.
      const h = shownAs.filling ? 0 : Math.round(e.borderBoxSize[0].blockSize);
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
  // SB-30: a row's length being dragged on the voice lane, shown as it moves and written to the row on letting go.
  let pacing = $state<{ id: string; seconds: number } | null>(null);
  const lengths = $derived.by(() => {
    const base = rowLength(voice.takes, speaking.wpm), id = live, drag = pacing;
    if (drag && !id) return (row: Row) => (row.id === drag.id ? { ...base(row), seconds: drag.seconds } : base(row));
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
  // AS-22: the inset track's clips, laid out from their rows (read through the script, which a typed change replaces).
  const insets = $derived(sense('timeline: insets', () => insetsOf(laid.blocks, new Map(rows(script).map((r) => [r.id, r])), clipSeconds, total)));
  // AS-29b: the places as layers, front first (the script's front matter).
  const layers = $derived(readLayers(script.front));
  const numbers = $derived.by(() => (void order, untrack(() => new Map(rows(script).map((r, i) => [r.id, i + 1])))));
  // The seconds the tracks' width stands for: the length before recording, kept while recording (see `lengths`), or
  // more once the recording outgrows it, the tracks then widening by as much.
  // A row's length being dragged (SB-30, `pacing`) holds the scale the same way, so its edge stays under the pointer.
  let idle = 0;
  const held = $derived(!!live || !!pacing);
  const span = $derived.by(() => (held ? Math.max(total, idle) : (idle = total)));
  const widen = $derived(held && idle ? span / idle : 1);
  const pct = (seconds: number) => (span ? (seconds / span) * 100 : 0);
  // AS-29: the clip on top under the pointer in the tracks; the preview outlines its box.
  let pointed = $state<Outline | null>(null);
  let pickedLine = $state(''); // the line picked in the stack: picked still once its place has moved
  // The pictures, as blob URLs from the script's folder, made while the timeline is open and freed after. Like the
  // previews (AP-39), only once it comes near the screen: opening a script doesn't wait on the timeline's work.
  let shown = $state(false);
  // urls: the files themselves, for the playing preview. small: what the blocks show (lib/timelinepics.ts): a photo's
  // small copy (camera photos shown as themselves were decoded again and again while scrolling, which made it lag), a
  // video's still from its start (#205: a dark chip with its name looked unloaded).
  let urls = $state<Record<string, string>>({});
  let small = $state<Record<string, string>>({});
  const splats = new SplatSmalls(() => rows(script), () => urls); // GS-1: a splat's block shows its view
  const paths = $derived(sense('timeline: paths', () => [...new Set(rows(script).flatMap((r) => pictureFiles(r).map((p) => p.path)))].join('\n')));
  // Read once the drawer is first open (or a preview on show), then kept while the script is open (PB-9): folding and
  // opening again read every file and made every video's still again.
  const looked = $derived.by(() => shown && (!hidden || (previewOn && (big || player.started || head.scrub))));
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
  const keeping = $derived(`Loading videos for smooth playing, ${Math.min(kept.inMemory.length + 1, kept.total)} of ${kept.total}`);

  // The tracks sideways (follow and scroll, lib/timelinescroll.svelte.ts), the playhead (lib/playhead.svelte.ts) and
  // what the preview shows (lib/previewhost.svelte.ts) live here, so they outlast folding; each reads what it needs.
  const at = { get span() { return span; }, get blocks() { return laid.blocks; }, get total() { return total; }, get hidden() { return hidden; },
    get player() { return player; }, get canPlay() { return canPlay; }, get onShow() { return onShow; } };
  const scroll: TracksScroll = new TracksScroll({ get span() { return span; }, get blocks() { return laid.blocks; }, get headTime(): number { return head.headTime; },
    get now(): TimeBlock | undefined { return head.now; }, get drag(): number | null { return head.drag; }, get hidden() { return hidden; }, get playing() { return player.on; },
    get onShow() { return onShow; } });
  const head: Playhead = new Playhead(at, scroll);
  const host = new PreviewHost({ get blocks() { return laid.blocks; }, get byId() { return byId; }, get numbers() { return numbers; },
    get now() { return head.now; }, get into() { return head.into; }, get drag() { return head.drag; }, get voice() { return voice; },
    get caption() { return caption; }, get looked() { return looked; }, get insets() { return insets; }, get layers() { return layers; } });
  // Step 7 (AS-23, Kiva's picks 2026-12-16): the boxes grabbed on the preview (lib/grabs.ts). The clip on top picked
  // (`<row id>/<n>`) and the collage place picked and lit are the panels' (bound through TimelineTracks); `grabbed` is
  // the box with handles: a clip on top's place key, or `place:<n>` for a place of the collage row picked.
  let insetPicked = $state(''), place = $state(0), lit = $state(-1), grabbed = $state('');
  /** A file only for the timeline clicked in Write's Images & files (TL-4): Full opens on its row, with the clip on
   *  top picked when it is one. */
  export function showFile(id: string, path: string) {
    const c = insets.find((x) => x.id === id && x.path === path);
    selected = c ? '' : id; // one thing picked at a time: the row, or its clip on top (TimelineTracks)
    shownAs.set('full');
    insetPicked = c ? `${c.id}/${c.n}` : '';
  }
  // A clip on top picked (here or in the tracks) shows its handles; let go, they go; so do a place's on another pick.
  $effect(() => {
    const c = insets.find((x) => `${x.id}/${x.n}` === insetPicked);
    untrack(() => { if (c) grabbed = placeKey(c); else if (!grabbed.startsWith('place:')) grabbed = ''; });
  });
  $effect(() => { void selected; untrack(() => grabbed.startsWith('place:') && (grabbed = '')); });
  // TL-2c/d: a clip on top is changed in Full. Picked in the drawer it stays there, its one line offering Full (Timeline.md); back from Full it is let go.
  $effect(() => { if (shownAs.is === 'drawer') untrack(() => ((insetPicked = ''), (pickedLine = ''))); });
  const collage = $derived(pickedCollage(byId.get(selected), laid.blocks.find((x) => x.id === selected), head.now?.id, upright));
  const outlined = $derived(pointed?.clip && !pointed.hover && !host.insets.some((n) => `${n.clip.id}/${n.clip.n}` === pointed!.clip) ? null : pointed);
  const grabs = $derived(readOnly || player.on ? [] : grabsOf(collage, host.insets, outlined, lit).map((g) => ({ ...g, acts: grabActs(g.key) })));
  const grab = (key: string, c = host.insets.find((n) => placeKey(n.clip) === key)?.clip) =>
    void ((grabbed = key), key.startsWith('place:') ? (place = Number(key.slice(6))) : c && (insetPicked = `${c.id}/${c.n}`));
  function moveGrab(key: string, box: FreeBox) {
    const c = collage;
    if (key.startsWith('place:')) return void (c && onTimeline(c.row.id, placeByHand(c.row, c.places, c.cells, Number(key.slice(6)), box, upright)));
    const moved = movePlace(rows(script), layers, key, box);
    if (moved === null) return onNotice('Another clip on top is already in that place: the box stays where it was.');
    if (moved) { onPlace(moved.lines, moved.layers); if (pickedLine === key) pickedLine = moved.to; if (grabbed === key) grabbed = moved.to; }
  }

  // Swapping a clip between the row's pictures and the clips on top (lib/swap.ts; Kiva's picks 2026-12-16: Use as and
  // drag, "stays where it was"): one change to its row, then the clip stays picked where it went (on top, its strip and
  // panel; in the row, the row's panel). Its ways are its Use as menu's and its right-click list's.
  const swapsFor = (id: string, who: Swapping) => { const row = byId.get(id); return row && !readOnly ? swapWays(row, who) : []; };
  // stay (AS-31c, a drag in the row panel's line): the row stays picked, so its line stays in view.
  function swapClip(id: string, who: Swapping, to: SwapTo, stay = false) {
    const out = swapIn(laid.blocks, byId, id, who, to, upright);
    if (!out || 'refused' in out) return out && onNotice(out.refused);
    onFiles(id, out.files, out.line);
    if (out.said) onNotice(out.said);
    if (to.kind === 'top' && !stay) insetPicked = `${id}/${readChoices(out.line).insets.length - 1}`;
    else (insetPicked = ''), (selected = id);
  }
  // A box on the preview: its clip's swaps on a right-click (a collage place's, by its first picture).
  function grabActs(key: string) {
    const c = collage, n = host.insets.find((x) => placeKey(x.clip) === key)?.clip;
    const at = key.startsWith('place:') && c ? { id: c.row.id, who: { path: c.places[Number(key.slice(6))]?.[0] ?? '' } } : n ? { id: n.id, who: { top: n.n } } : null;
    return () => (at ? swapActs(swapsFor(at.id, at.who), (to) => swapClip(at.id, at.who, to)) : []);
  }

  // The reversed clips two shots ahead start decoding now (lib/backwards.ts `early`); all closed as the script goes.
  $effect(() => {
    const list = host.backSoon, u = playUrls;
    untrack(() => early(list.flatMap((x) => (u[x.path] ? [{ name: x.path, url: u[x.path], at: x.at }] : []))));
  });
  $effect(() => () => early([]));
  const barClick = () => (head.swallowed() || (shownAs.filling ? shownAs.set('drawer') : fold(!hidden)));
  // SB-25: Space plays and pauses in the timeline too, even on its buttons (the Editor's Space leaves buttons alone,
  // and a block clicked keeps the focus). Not on its menus and fields (View's panel, the block's panel).
  function space(e: KeyboardEvent) {
    const el = e.target as HTMLElement;
    if (e.key !== ' ' || !canPlay || e.ctrlKey || e.metaKey || e.altKey || !el.closest?.('.blk, .grip, .strip, .step, .sec, .foldbar, .fold, .zoom')) return;
    e.preventDefault();
    player.playPause();
  }
  // Waveforms of the takes, by row id, made once each, and only for the takes in view or a view's width either side
  // (AR-5): every take was read and decoded on every visit. Asked for once the view has kept still for a moment: on
  // opening it is measured before the zoom fits (when everything looks in view), and a scroll passes many takes by.
  let waves = $state<Record<string, number[]>>({});
  const same = (a: number[] | undefined, b: number[]) => a?.length === b.length && a.every((p, i) => p === b[i]);
  $effect(() => {
    if (hidden || !shown || !span || !scroll.viewKnown) return;
    const view = scroll.view, from = ((view.left - view.width) / 100) * span, to = ((view.left + 2 * view.width) / 100) * span;
    const near = laid.blocks.filter((b) => b.kind === 'row' && b.take && voice.takes[b.id] && b.start <= to && b.start + b.seconds >= from);
    const takes = voice.takes;
    const ask = setTimeout(() => {
      for (const b of near) {
        waveform(dir, b.id, takes[b.id]).then((peaks) => {
          if (peaks && !same(waves[b.id], peaks)) waves = { ...waves, [b.id]: peaks };
        });
      }
    }, 150);
    return () => clearTimeout(ask);
  });

  // ⤢ big or small is remembered in this browser for every script (SB-25), as the big one's place is.
  const BIG = 'timeline-preview-big';
  let big = $state(recall(BIG) === '1');
  $effect(() => keep(BIG, big ? '1' : ''));
  // ✕ closes the preview (#225, board 80); it stays closed, in this browser for every script, until Show preview in
  // the drawer's bar brings it back (there whenever it is closed, SB-25).
  const PREVIEW = 'timeline-preview';
  let previewOn = $state(recall(PREVIEW) !== 'closed');
  const showPreview = (on: boolean) => keep(PREVIEW, (previewOn = on) ? '' : 'closed');

  // DR-2: the preview's pencil, and "Show 0:12" on a comment made with it (lib/framedraw.svelte.ts).
  const pencil = frameDraw({ get blocks() { return laid.blocks; }, get now() { return head.now; }, get into() { return head.into; }, get time() { return head.headTime; }, get numbers() { return numbers; },
    get upright() { return upright; }, get player() { return player; }, get canPlay() { return canPlay; }, get onNotice() { return onNotice; }, showPreview: () => showPreview(true) });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<section class="timeline" class:folded={hidden} class:full={shownAs.filling} class:big={shownAs.is === 'big'} class:board={shownAs.is === 'board'} onkeydown={space} aria-label="Timeline" data-videos-kept={kept.inMemory.length} data-tour={readOnly ? 'review-timeline' : 'timeline'} bind:this={section} use:near={() => (shown = true)} use:room use:pinDown use:fullWidth={!readOnly}>
  {#if head.now && previewOn && !shownAs.filling && (big || (hidden && (player.started || head.scrub)))}{@render preview(false)}{/if}
  <div class="top">
    <!-- The whole bar folds and unfolds the drawer; folded, a thin strip of the blocks (and the playhead) shows. -->
    <button class="foldbar" aria-expanded={!hidden} title={shownAs.filling ? 'Back to the drawer' : undefined} onclick={barClick} onkeydown={head.barKey}>
      <Icon of={IcChevronUp} size={16} class="chev" />
      <span class="title">Timeline</span>
      {#if total}<span class="sum" title={readOnly ? 'Click a block to comment on its row' : 'From the takes, read time where there is none'}>{clock(total)}</span>{/if}
      <!-- SB-31 (Kiva's pick A): at a playback speed other than 1×, how long the script takes to watch, beside its own length. -->
      {#if total && canPlay && playback.rate !== 1}<span class="watch" title="How long it takes to watch at this speed"><Icon of={IcGauge} size={12} />{clock(total / playback.rate)} at {rateText(playback.rate)}</span>{/if}
      <!-- KP-44 B (Kiva's "actually both", 2026-12-14): on the left, beside the length, so View, zoom and Fold never move. -->
      {#if !hidden && kept.slow}<span class="keeping" aria-hidden="true"><Spin />{keeping}</span>{/if}
      {#if hidden && total}
        <TimelineStrip open={false} blocks={laid.blocks} lanes={laid.lanes} {pct} {selected} playing={player.on} {head} {scroll} {numbers} />
      {:else}
        <span class="grow"></span>
      {/if}
    </button>
    {#if head.now && !previewOn && !shownAs.filling}
      <!-- Blue text with a small picture, like Fold (#333, board 92). -->
      <button class="show" onclick={() => showPreview(true)}><Icon of={IcImage} size={14} />Show preview</button>
    {/if}
    {#if !hidden && total}
      {#if shownAs.is !== 'board'}
      {#if helpers.on('wheel-zoom')}<span class="wheel-words help">Wheel zooms · Shift+wheel scrolls</span>{/if}
      <span class="zoom" role="group" aria-label="Zoom">
        <button aria-label="Zoom out" title="Zoom out" disabled={zoom <= 1} onclick={() => zoomBy(1 / 2)}><Icon of={IcMinus} /></button>
        <button aria-label="Zoom in" title="Zoom in" disabled={zoom >= ZOOM_MAX} onclick={() => zoomBy(2)}><Icon of={IcPlus} /></button>
      </span>
      {/if}
      <TimelineLayout value={shownAs.is} onPick={shownAs.set} />
      {#if shownAs.is !== 'board'}<TimelineView {canPlay} {caption} {onCaption} shape={readOnly ? undefined : upright ? 'upright' : 'wide'} {onShape} {onNotice} />{/if}
    {/if}
    <!-- Said to a screen reader from here: inside the bar's button a status isn't read out. Only there while loading,
         as before: the page's other status (Saved) is looked for alone. -->
    {#if !hidden && kept.slow}<span class="said" role="status">{keeping}</span>{/if}
    <!-- Fold sits at the far right, after zoom and View (#238, board 80); the bar still folds too. -->
    {#if !shownAs.filling}<button class="fold" aria-expanded={!hidden} onclick={() => fold(!hidden)}>{hidden ? 'Unfold' : 'Fold'}</button>{/if}
  </div>

  {#if !hidden}
  <div {@attach glide} class="body" transition:slide={{ duration: 150 }}>
    {#if !total}
      <p class="empty help">The timeline fills in as rows get dialogue or a take.</p>
    {:else}
      <TimelineTracks {onUndo} {insets} {laid} {byId} {numbers} {span} {widen} {zoom} {zoomBy} {fit} small={{ ...small, ...splats.small }} {waves} {dir} {root} {here} {voice} {player} {canPlay} {upright} {head} {scroll}
        docked={dockedPreview} bind:selected bind:pacing bind:pointed bind:pickedLine bind:insetPicked bind:place bind:lit {layers} {onLayers} {readOnly} {onTimeline} {onFiles} {onRemoveAfter} {onShow} {onComment} {onStill} {onPlayFrom} {onNotice} {swapsFor} onSwap={swapClip} layout={shownAs.is === 'board' ? 'full' : shownAs.is} onFull={() => shownAs.set('full')} />
    {/if}
  </div>
  {#if shownAs.is === 'board' && total}
    <!-- BD-2: a double click on a frame goes there: back to the drawer (which shows the playhead's row), its row picked. -->
    <TimelineBoard {script} {dir} {laid} {lengths} {player} {canPlay} time={head.headTime} onGo={(id) => (shownAs.set('drawer'), id && !readOnly && (selected = id))} onPrint={onPrintBoard} />
  {/if}
  {/if}
</section>

<!-- The preview while playing (#226, board 85): docked in the open drawer, right of the tracks; folded, above the
     drawer's right end; big, floating where it was left. -->
{#snippet preview(docked: boolean)}
  <TimelinePreview insets={host.insets} coming={host.coming} pointed={outlined} {grabs} {grabbed} onGrab={grab} onPlace={moveGrab} onHover={(key) => (lit = key.startsWith('place:') ? Number(key.slice(6)) : -1)} paths={host.showing.paths} edits={host.showing.edits} boxes={host.showing.boxes} at={host.onScreen.at} ats={host.onScreen.ats} next={host.upcoming} urls={playUrls} card={host.showing.card} placeholder={head.now?.kind === 'placeholder'} tag={host.showing.tag} said={host.words} title={host.title}
    time={head.headTime} total={player.started ? player.total : total} on={player.on} onPlay={() => player.playPause()} draws={plugging.at?.all ?? []} onDraw={pencil} {upright} {docked} drawer={drawerH} end={() => section?.getBoundingClientRect().right ?? innerWidth} bind:big={() => big && !shownAs.filling, (v) => (big = v)} filling={shownAs.filling} onClose={() => showPreview(false)} />
{/snippet}

{#snippet dockedPreview()}
  {#if head.now && (shownAs.filling || (previewOn && !big))}{@render preview(true)}{/if}
{/snippet}

<style>
  /* The drawer (SB-4): sticks to the bottom of the screen; at the end of the script it rests under the last row, so
     that row is never hidden behind it. Open, as tall as its tracks (at most half the screen): the rest scrolls inside .body (not the
     section, which would clip the preview above it). A page shorter than the window adds --pin above it (lib/pindown.ts),
     or it would sit right under the last row. */
  .timeline { position: sticky; bottom: 0; z-index: var(--z-drawer); margin-top: calc(32px + var(--pin, 0px)); padding: 0 16px; border: 1px solid var(--line); border-bottom: 0; border-radius: var(--radius-2xl) var(--radius-2xl) 0 0; background: var(--ground); box-shadow: var(--drawer-shadow); }
  .body { max-height: calc(50vh - 48px); overflow-y: auto; padding-bottom: 16px; }
  /* TL-1: filling the window (--z-full); !important beats use:fullWidth's and use:pinDown's inline margins. */
  .timeline.full { position: fixed; inset: 0; z-index: var(--z-full); display: flex; flex-direction: column; margin: 0 !important; border: 0; border-radius: 0; box-shadow: none; } .timeline.full .body { flex: 1; height: auto; max-height: none; min-height: 0; overscroll-behavior: contain; }
  /* BD-2: the storyboard takes the window; the tracks stay laid out under it, unseen, so every layout keeps one timeline. */
  .timeline.board .body { position: absolute; inset: 0; visibility: hidden; pointer-events: none; }
  .timeline.board { padding-bottom: 16px; }
  .foldbar { flex: 1 1 320px; display: flex; align-items: center; gap: 12px; min-width: 0; min-height: 44px; padding: 0; border: 0; background: none; font: inherit; color: inherit; text-align: left; cursor: pointer; }
  /* Open, its controls (Speed, Wide / Upright, Text, zoom) need the room for Fold to stay on the line at 1280 px (SB-23); BD-2: from its words, not the strip's 320 px. */
  .timeline:not(.folded) .foldbar { flex-basis: auto; }
  .foldbar :global(.chev) { color: var(--accent); transform: rotate(180deg); }
  .folded :global(.chev) { transform: none; }
  .title { font-size: var(--text-l); font-weight: 600; }
  .top { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; padding: 2px 0; }
  .timeline:not(.folded) .top { margin-bottom: 6px; }
  .sum { font-size: var(--text-m); color: var(--muted); font-variant-numeric: tabular-nums; }
  /* The bubble: the Add button's look (AddMenu.svelte), small, with a point towards the length beside it. */
  .watch { position: relative; flex: none; display: inline-flex; align-items: center; gap: 5px; height: 24px; margin-left: -4px; padding: 0 8px; border: 1px solid var(--accent); border-radius: var(--radius-m); background: var(--ground); color: var(--accent); font-size: var(--text-s); font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .watch::before { content: ''; position: absolute; left: -5px; top: 50%; width: 8px; height: 8px; border-left: 1px solid var(--accent); border-bottom: 1px solid var(--accent); background: var(--ground); transform: translateY(-50%) rotate(45deg); }
  .grow { flex: 1; }
  /* HP-5: basis 0, so the words take only room that is free and never wrap the line or push − +. */
  .wheel-words { flex: 1 1 0; text-align: right; min-width: 0; margin-right: -8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--text-s); color: var(--muted); }
  .zoom { display: inline-flex; gap: 2px; }
  .zoom button { width: 32px; height: 32px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); font-size: var(--text-l); }
  .zoom button:disabled { opacity: 0.4; }
  .show { flex: none; display: inline-flex; align-items: center; gap: 5px; min-height: 44px; padding: 0 4px; border: 0; background: none; font-size: var(--text-m); color: var(--accent); cursor: pointer; }
  .fold { flex: none; min-height: 44px; padding: 0 4px; border: 0; background: none; font-size: var(--text-m); color: var(--accent); cursor: pointer; }
  .empty { margin: 0; font-size: var(--text-m); color: var(--muted); }
  .keeping { display: inline-flex; align-items: center; gap: 6px; min-width: 0; overflow: hidden; color: var(--muted); font-size: var(--text-s); font-weight: 400; white-space: nowrap; }
  .said { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
