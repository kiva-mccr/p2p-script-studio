<script lang="ts">
  import IcPause from '@lucide/svelte/icons/pause';
  import IcChevronLeft from '@lucide/svelte/icons/chevron-left';
  import IcChevronRight from '@lucide/svelte/icons/chevron-right';
  import IcImageOff from '@lucide/svelte/icons/image-off';
  import IcPencil from '@lucide/svelte/icons/pencil';
  import IcWarn from '@lucide/svelte/icons/triangle-alert';
  import Icon from './Icon.svelte';
  import IcPlay from '@lucide/svelte/icons/play';
  import type { Snippet } from 'svelte';
  import { acts } from '../lib/acts';
  import { clipSeconds } from '../lib/cliplength.svelte';
  import { plain } from '../lib/format';
  import type { Player } from '../lib/play.svelte';
  import type { Playhead } from '../lib/playhead.svelte';
  import { countWords, speaking } from '../lib/readtime.svelte';
  import type { Row } from '../lib/script';
  import { sense } from '../lib/sense';
  import { clock } from '../lib/time';
  import { changeChoices, readChoices, clipBars, clipEnds, editedClip, insetEdit, paceWarning, secs, type Clip, type Inset, type InsetClip, type Lane, type Pacing, type TimeBlock } from '../lib/timeline';
  import { isVideo } from '../lib/filekinds';
  import { changeInset, dropInset, placeInset, withInsetEdit, type InsetChange } from '../lib/insetedit';
  import { addAsset, assetFile } from '../lib/folder';
  import EditClip from './EditClip.svelte';
  import { NO_EDIT, type ClipEdit } from '../lib/clipedit';
  import { readyEnd, type EndWay } from '../lib/readymade';
  import { problem } from '../lib/problems';
  import { usable } from '../lib/usable';
  import { markTimelineOnly } from '../lib/script';
  import { shownFiles } from '../lib/shown';
  import InsetStack from './InsetStack.svelte';
  import NowBadge from './NowBadge.svelte';
  import { showingAt, type Outline } from '../lib/insetstack';
  import DrawerLine from './DrawerLine.svelte';
  import InsetPanel from './InsetPanel.svelte';
  import { fitsLine, gapLine, spotsOf, stitchLine, type Side } from '../lib/stitchspots';
  import type { Anchor } from '../lib/stitch';
  import type { Swapping, SwapTo, Way } from '../lib/swap';
  import { spotOnTop } from '../lib/addas';
  import type { TracksScroll } from '../lib/timelinescroll.svelte';
  import { kept } from '../lib/videokeep.svelte';
  import { autoLength, lastsOf, type VoiceOver } from '../lib/voice.svelte';
  import RowLength from './RowLength.svelte';
  import ClipBar from './ClipBar.svelte';
  import ClipEnd from './ClipEnd.svelte';
  import SharedFiles from './SharedFiles.svelte';
  import TimelinePanel from './TimelinePanel.svelte';
  import { snapPoints } from '../lib/snaps';
  import type { Offer } from '../lib/undo.svelte';
  import TimelineStrip from './TimelineStrip.svelte';
  import { wheelZoom } from '../lib/wheelzoom';
  import { helpers } from '../lib/helpers.svelte';
  import { evenBars, wavePath } from '../lib/waveform';

  // The open drawer's tracks and lanes (RL-3, out of Timeline.svelte): the ruler, the sections, the blocks with their
  // pictures, the playhead, the voice-over, the strip under them with ◀ ▶, the docked preview beside them (`docked`,
  // the Timeline's) and the picked block's panel. The Timeline keeps what must outlive folding (zoom, the scroll, the
  // pictures and waveforms) and passes it in. `fit` sets the zoom the first time the tracks show (issue #243); the wheel zooms through `zoomBy` (lib/wheelzoom.md).
  let { insets, laid, byId, numbers, span, widen, zoom, zoomBy, fit, small, waves, dir, root, here, voice, player, canPlay, upright, head, scroll, docked,
    selected = $bindable(), pacing = $bindable(), pointed = $bindable(null), pickedLine = $bindable(''), insetPicked = $bindable(''), place = $bindable(0), lit = $bindable(-1), layers, onLayers, readOnly, onTimeline, onFiles, onRemoveAfter, onShow, onComment, onStill, onPlayFrom, onNotice, onUndo, swapsFor = () => [], onSwap = () => {}, layout = 'drawer', onFull = () => {} }: {
    insets: InsetClip[]; laid: { blocks: TimeBlock[]; lanes: Lane[] }; byId: Map<string, Row>; numbers: Map<string, number>; span: number; widen: number; zoom: number; zoomBy: (f: number) => boolean;
    fit: (node: HTMLElement) => { destroy: () => void } | void; small: Record<string, string>; waves: Record<string, number[]>; dir: FileSystemDirectoryHandle; root?: FileSystemDirectoryHandle; here: string;
    voice: VoiceOver; player: Player; canPlay: boolean; upright: boolean; head: Playhead; scroll: TracksScroll; docked: Snippet;
    selected: string; pacing: { id: string; seconds: number } | null; pointed?: Outline | null; pickedLine?: string; insetPicked?: string; place?: number; lit?: number; layers: string[]; onLayers: (keys: string[]) => void; readOnly: boolean; onTimeline: (id: string, line: string) => void; onFiles: (id: string, files: string[], line?: string) => void;
    onRemoveAfter: (id: string) => void; onShow?: (id: string) => void; onComment?: (row: string) => void; onStill: (seconds: number) => void;
    onPlayFrom: (id: string) => void; onNotice: (message: string) => void; onUndo?: (offer: Offer) => void; layout?: 'drawer' | 'full' | 'big'; onFull?: () => void;
    swapsFor?: (id: string, who: Swapping) => Way[]; onSwap?: (id: string, who: Swapping, to: SwapTo, stay?: boolean) => void; // a clip's Use as (lib/swap.ts); stay: its row stays picked
  } = $props();

  const pct = (seconds: number) => (span ? (seconds / span) * 100 : 0);
  const tracksId = $props.id();
  // A step by the wheel; Learning mode counts the ones that zoomed (HP-6: the `wheel-zoom` helper's gesture).
  const wheeled = (f: number) => zoomBy(f) && (helpers.used('wheel-zoom'), true);

  // Ruler marks: a round step giving about 12 marks across the width (more when zoomed in).
  const ticks = $derived.by(() => {
    const steps = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600];
    const step = steps.find((s) => span / widen / s <= 12 * zoom) ?? 600;
    const list: number[] = [];
    for (let t = 0; t < span - step / 3; t += step) list.push(t); // none squeezed in at the right end
    return list;
  });

  // SB-21: each row's clip longer than the row, drawn as a bar on the video's own tile.
  // A clip's length as the row uses it: its edited length (AS-5).
  const clipOf = (path: string, id: string, slot: number) => { const row = byId.get(id); return row ? editedClip(row, path, clipSeconds, slot) : clipSeconds(path); };
  const bars = $derived(sense('timeline: bars', () => clipBars(laid.blocks, (id) => byId.get(id)?.timeline ?? '', clipOf)));
  const barred = $derived(new Set(bars.map((b) => b.id)));
  // Kiva (2026-12-10): each video that ends before its turn, marked where it ends (ClipEnd.svelte).
  // AS-21: one that repeats goes round again instead; its box (and the Edit window) switch it.
  const repeatsIn = (path: string, id: string) => { const row = byId.get(id); return !!(row && insetEdit(row, path)?.repeats); };
  const ends = $derived(clipEnds(laid.blocks, clipOf, repeatsIn));
  const setRepeat = (id: string, path: string, repeats: boolean) => { const row = byId.get(id); if (row) onFiles(id, withInsetEdit(row, path, { ...(insetEdit(row, path) ?? NO_EDIT), repeats })); };
  const setClip = (id: string, clip: Clip) => { const row = byId.get(id); if (row) onTimeline(id, changeChoices(row, (c) => (c.clip = clip))); };

  const block = $derived(laid.blocks.find((b) => b.id === selected));

  // AS-22: the inset track. A picked clip (`<row id>/<n>`, `insetPicked`, bound with Timeline.svelte for the big preview) shows its panel in place of a block's; each change is its
  // row's Files and Timeline line together (two rows when a clip moves to another).
  let slotH = $state(0), tallest = $state(0); // the panel's height now, and the most it has been while the drawer is open
  $effect(() => { if (slotH > tallest) tallest = slotH; });
  let stackOpen = $state(false); // the stack of clips on top is open: no tile's hover text over its lines
  // The Now badge (AS-29c): on the ruler beside the playhead's dot, while the stack is closed (NowBadge.md).
  let stackBox = $state<InsetStack>();
  const nowClips = $derived(head.now && !stackOpen ? showingAt(insets, head.headTime, layers) : []);
  const pickedInset = $derived(insets.find((c) => `${c.id}/${c.n}` === insetPicked));
  $effect(() => { if (selected) insetPicked = ''; });
  $effect(() => { if (insetPicked) selected = ''; });
  const apply = (changes: InsetChange[]) => changes.forEach((x) => onFiles(x.id, x.files, x.line));
  const insetRow = (c: InsetClip) => byId.get(c.id);
  // Never past the script's end, where it would show for no time and leave no bar to pick.
  const ending = $derived(laid.blocks.reduce((t, b) => Math.max(t, b.start + b.seconds), 0));
  // `change`: what else changes with it (AS-29): its place (dragged onto another line), or its length (its left end
  // trimmed, so its start moves and its end stays).
  function moveInset(c: InsetClip, start: number, change: Partial<Inset> = {}) {
    const changes = placeInset(laid.blocks, byId, { ...c, ...change }, Math.min(start, Math.max(0, ending - 0.5)));
    if (!changes.length) return onNotice('That row already shows this file as one of its pictures.');
    apply(changes);
    const to = changes.at(-1);
    if (to && to.id !== c.id) insetPicked = `${to.id}/${readChoices(to.line).insets.length - 1}`; // it goes last in its new row
  }
  function trimInset(c: InsetClip, seconds: number) {
    const row = insetRow(c);
    // 0: back to its own length. A trim sets its length by hand, so it no longer `stops` at its row's end (AS-27).
    if (row) onTimeline(c.id, changeInset(row, c.n, { ...c, for: seconds || null, stops: false }));
  }
  function setInset(c: InsetClip, change: Partial<InsetClip>) {
    const row = insetRow(c);
    if (row) onTimeline(c.id, changeInset(row, c.n, { ...c, ...change }));
  }
  // SW-2: a ready-made end (lib/readymade.ts: today's words, an end stitch let go), and its speed or length, written
  // on its Files line and its Timeline part together, one Undo step.
  function endInset(c: InsetClip, way: Exclude<EndWay, 'stitch'>, o: { seconds?: number; speed?: number } = {}) {
    const row = insetRow(c);
    if (!row) return;
    const { inset, edit } = readyEnd(c, insetEdit(row, c.path), way, o.seconds);
    if (o.speed) edit.speed = o.speed;
    onFiles(c.id, withInsetEdit(row, c.path, edit), changeInset(row, c.n, inset));
  }
  // Stitches (SW-1b, lib/stitchspots.ts): an end stitched, let go (`keep`: by a drag, at that length) or a fit switched.
  let stitchPick = $state<{ key: string; side: Side } | null>(null);
  const spots = $derived(spotsOf(laid.blocks, numbers));
  function stitchInset(c: InsetClip, side: Side, a: Anchor | null, keep?: number) {
    const row = insetRow(c), b = laid.blocks.find((x) => x.kind === 'row' && x.id === c.id), line = row && b && stitchLine(row, b, insets, c, side, a, keep, laid.blocks.map((x) => x.id));
    if (row && b) line ? onTimeline(c.id, line) : onNotice('That would tie the clip to itself: the clip it would hold on to already follows it.');
  }
  function dropIt(c: InsetClip) {
    const row = insetRow(c);
    if (row) apply([dropInset(row, c.n)]);
    insetPicked = '';
  }
  // A file chosen for the inset track: copied into the script's folder (a phone's HEIC as a JPEG), then placed where
  // the playhead is, on the row under it; or (AS-29) dropped on the clips on top: where it was let go, in that line's place.
  async function addInset(picked: File, at?: number, place?: InsetPlace | null) {
    try {
      const { file, said } = await usable(picked);
      if (said) onNotice(said);
      putInset(await addAsset(dir, file), at, place ?? undefined);
    } catch (e) {
      onNotice(problem("The file couldn't be copied into the script's folder.", 'adding a clip to the inset track', e));
    }
  }
  // A Files line (a new file, or one from Reuse a file: Kiva, 2026-12-14) put on the inset track at the playhead.
  type InsetPlace = Pick<Inset, 'corner' | 'size' | 'box'>;
  function putInset(added: string, at = head.now ? head.headTime : 0, place: InsetPlace = { corner: 'bottom right', size: 'medium' }) {
    const line = markTimelineOnly(added);
    const path = shownFiles([line])[0].ref.target;
    const changes = placeInset(laid.blocks, byId, { path, from: 0, for: null, ...place, id: '', n: -1 }, Math.min(at, Math.max(0, ending - 0.5)), line);
    if (!changes.length) onNotice('That row already shows this file as one of its pictures.');
    apply(changes);
  }
  // One snapping rule (step 5, lib/snaps.ts): rows' edges, cut markers, where a clip running on ends, the playhead;
  // InsetStack adds the other clips on top's starts and ends, and a row's length and a cut at a time snap to them too.
  const snaps = $derived(snapPoints(laid.blocks, ending, head.now ? head.headTime : null));
  const allSnaps = $derived([...snaps, ...insets.flatMap((x) => [x.start, x.start + x.seconds])]);
  // Edit… on the inset panel (Kiva, 2026-12-14): the clip's own Edit window (cut, speed, crop), written on its Files line.
  let editingInset = $state<{ clip: InsetClip; url: string } | null>(null);
  async function editInset(c: InsetClip) {
    let url = '';
    if (c.video) {
      const file = await assetFile(dir, c.path);
      if (!file) return onNotice(`${c.path.split('/').at(-1)} isn't in the script's folder.`);
      url = URL.createObjectURL(file);
    }
    editingInset = { clip: c, url };
  }
  function insetEdited(c: InsetClip, edit: ClipEdit) {
    if (editingInset?.url) URL.revokeObjectURL(editingInset.url);
    editingInset = null;
    const row = insetRow(c);
    if (row) onFiles(c.id, withInsetEdit(row, c.path, edit));
  }
  // Reuse a file (SharedFiles): this script's files as they are, another's copied in; several at once (AS-32).
  let reusing = $state(false);
  // Several at once (AS-32, lib/addas.md `spotOnTop`): at the playhead, each in the first free small corner, a link left out.
  const spotOf = (n: number) => (n > 1 ? spotOnTop(laid.blocks, byId, head.now ? head.headTime : 0, onNotice) : undefined);
  const reusedInset = (added: { line: string }[]) => added.filter((a) => shownFiles([a.line])[0]?.ref.kind === 'path').forEach((a, _, all) => putInset(a.line, undefined, spotOf(all.length)));
  const addInsets = async (files: File[]) => { for (const f of files) await addInset(f, undefined, spotOf(files.length)); };
  // Each take's width on screen, so its waveform gets one bar every few pixels at any zoom (lib/waveform.ts evenBars).
  let voWidth = $state<Record<string, number>>({});

  // SB-30: a row's length set by hand, from its box in the voice lane (RowLength.svelte). `auto`: what each row would
  // last without it, and from what (its take, its read time, or the script's silent length).
  const autoOf = $derived(autoLength(voice.takes, speaking.wpm));
  const kindOf = (row: Row): Pacing => (voice.takes[row.id] ? 'take' : countWords(row.dialogue) ? 'read' : 'silent');
  let paced = $state(''); // the row whose length control is open
  let trackW = $state(0); // the tracks' width in pixels, for the control's place and its drag
  const pxPer = $derived(span ? trackW / span : 0);
  const voBox = (id: string) => () => document.querySelector(`.vo[data-row-length="${CSS.escape(id)}"]`);
  function setLasts(id: string, seconds: number | null) {
    const row = byId.get(id);
    if (row) onTimeline(id, changeChoices(row, (c) => (c.lasts = seconds)));
  }
  function openPace(id: string) {
    paced = paced === id ? '' : id;
    if (paced) helpers.used('row-length');
  }
  // The box's words: "no words · 3 s" where it all fits, else only "3 s" (Kiva, 2026-12-14: never a cut-off
  // "no word…"). Measured from a ResizeObserver's entries (rules/screens.md), the words' own width kept while shown.
  function fits(node: HTMLElement) {
    let need = 0;
    const words = node.querySelector<HTMLElement>('.say'), dur = node.querySelector<HTMLElement>('.dur');
    const look = new ResizeObserver(([entry]) => {
      if (!node.classList.contains('tight') && words && dur) need = words.offsetWidth + dur.offsetWidth;
      node.classList.toggle('tight', need + 14 > entry.contentRect.width);
    });
    look.observe(node);
    return () => look.disconnect();
  }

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
    paced = '';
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
      canPlay && { name: player.on && head.now?.id === b.id ? 'Pause' : 'Play from here', run: () => onPlayFrom(row) },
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

      <div class="beside" class:full={layout === 'full'} class:big={layout === 'big'}>
      <div class="lanes">
      <div class="scroll" id={tracksId} use:fit use:scroll.inView use:scroll.tracksBox use:wheelZoom={{ zoomIn: () => wheeled(2), zoomOut: () => wheeled(1 / 2) }}>
        <div class="tracks" style:width="{zoom * widen * 100}%" bind:clientWidth={trackW}>
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div class="ruler" class:grab={canPlay} aria-hidden="true" onpointerdown={head.grab} onpointermove={head.move} onpointerup={head.drop} onpointercancel={head.drop}>
            {#each ticks as t (t)}<span style:left="{pct(t)}%">{clock(t)}</span>{/each}
          </div>
          <div class="lane">
            {#each laid.lanes as lane (lane.start + lane.title)}
              <button class="sec" style:left="{pct(lane.start)}%" style:width="{pct(lane.seconds)}%" title="{lane.title} · {clock(lane.seconds)}"
                onclick={() => lane.first && onShow?.(lane.first)}><span class="name">{#if lane.title}<span data-hide>{lane.title}</span>{:else}Untitled section{/if} <span class="len">· {clock(lane.seconds)}</span></span></button>
            {/each}
          </div>
          <!-- AS-26: the inset clips lie on the Pictures track and open upward into a line for each place (InsetStack.svelte). -->
          <InsetStack {insets} {layers} {onLayers} {pct} {pxPer} {small} {readOnly} {snaps} end={ending} {spots} bind:picking={stitchPick} onStitch={stitchInset} lengthOf={(c) => (insetRow(c) && !insetEdit(insetRow(c)!, c.path)?.fit ? editedClip(insetRow(c)!, c.path, clipSeconds) : undefined)} bind:this={stackBox} bind:picked={insetPicked} bind:open={stackOpen} always={layout !== 'drawer'} {onFull} bind:pointed bind:pickedLine onPlace={moveInset} onTrim={trimInset} onDropFile={addInset} onDrop={dropIt} onAdd={addInsets} onReuse={() => (reusing = !!root)} onShow={(c) => onShow?.(c.id)} waysOf={(c) => swapsFor(c.id, { top: c.n })} onSwap={(c, to) => onSwap(c.id, { top: c.n }, to)}>
          <div class="lane blocks">
            {#each laid.blocks as b (b.id)}
              {@const row = b.kind === 'row' ? byId.get(b.id) : undefined}
              <button class="blk {b.kind}" class:on={(selected === b.id || (b.kind === 'hold' && !!b.clip && selected === b.after)) && !player.on} class:barred={barred.has(b.id)} class:wait={b.kind === 'hold' && !!b.clip} class:now={head.now?.id === b.id} style:left="{pct(b.start)}%" style:width="{pct(b.seconds)}%"
                aria-label={tip(b)} aria-pressed={selected === b.id} onclick={() => pick(b)} {@attach acts(blockActs(b))}
                onmouseenter={(e) => showTip(b, e)} onmouseleave={() => (tipFor = '')} onfocus={(e) => showTip(b, e)} onblur={() => (tipFor = '')}>
                {#if b.kind === 'row'}
                  {#if !b.picks.length}
                    {@const words = plain(row?.onScreen ?? '').trim()}
                    <span class="card">{#if words}<span data-hide>{words}</span>{:else}<Icon of={IcImageOff} class="none" />{/if}</span>
                  {:else if b.collage}
                    <!-- A place whose pictures take turns (AS-12) shows its first. -->
                    <span class="collage" class:grid={b.places.length === 4}>
                      {#each b.places as place (place[0].path)}{@render picture(place[0].path)}{/each}
                    </span>
                  {:else}
                    <span class="seq">
                      {#each b.shots as shot (shot.path)}
                        <span class="shot" style:width="{(Math.min(shot.seconds, b.seconds - shot.start) / b.seconds) * 100}%">{@render picture(shot.path)}</span>
                      {/each}
                    </span>
                  {/if}
                  <!-- SB-29: under an earlier row's clip running on, the number sits where this row's own picture starts. -->
                  <span class="n" style:left={b.covered && b.covered.seconds < b.seconds ? `min(calc(${(b.covered.seconds / b.seconds) * 100}% + 4px), calc(100% - 2.5em))` : null}>{numbers.get(b.id)}</span>
                  {#if b.picks.length > 1}<span class="mode">{b.collage ? `Collage${b.places.length < b.picks.length ? ` · ${b.picks.length}` : ''}` : `Sequence · ${b.picks.length}`}</span>{/if}
                {:else if b.kind === 'hold' && b.clip}
                  <span class="hold-in clip">{#if small[b.clip]}<img src={small[b.clip]} alt="" />{/if}</span>
                {:else if b.kind === 'hold'}
                  <span class="hold-in"><Icon of={IcPause} on /> Hold<small>{secs(b.seconds)}</small></span>
                {:else}
                  <span class="ph-in">Placeholder · {secs(b.seconds)}<small data-hide>{b.label}</small></span>
                {/if}
                {#if tipFor === b.id && !stackOpen}<span class="tip" class:end={tipEnd} aria-hidden="true" data-hide>{tip(b)}</span>{/if}
              </button>
            {/each}
            <!-- SB-21: a row's clip longer than the row, as a bar on its own tile (and a tail over what follows). -->
            {#each bars as bar (bar.id)}
              <ClipBar {bar} {pct} still={small[bar.path]} on={selected === bar.id && !player.on} number={numbers.get(bar.id)} {readOnly} onChoose={(clip) => setClip(bar.id, clip)} />
            {/each}
            {#each ends as end (end.id + end.from)}<ClipEnd {end} {pct} number={numbers.get(end.id)} {readOnly} onRepeat={(on) => setRepeat(end.id, end.path, on)} />{/each}
          </div>
          </InsetStack>
          {#if head.now}
            <span class="head" class:over={stackOpen} aria-hidden="true" style:left="{pct(head.headTime)}%"></span>
            <button class="grip" class:held={head.drag !== null} style:left="{pct(head.headTime)}%" aria-label="Playhead at {clock(head.headTime)}: drag to play from somewhere else"
              title="Drag to play from somewhere else" onpointerdown={head.grab} onpointermove={head.move} onpointerup={head.drop} onpointercancel={head.drop} onkeydown={head.nudge}></button>
            {#if nowClips.length}<NowBadge now={nowClips} at={pct(head.headTime)} {small} onPick={(c) => stackBox?.pickNow(c)} onPoint={(c) => stackBox?.pointNow(c)} />{/if}
          {/if}
          <div class="lane voice" class:penned={!readOnly && helpers.on('row-length')}>
            {#each laid.blocks as b (b.id)}
              {#if b.kind === 'row'}
                {@const row = byId.get(b.id)}
                {@const kind = row ? kindOf(row) : 'silent'}
                {@const auto = row ? autoOf(row).seconds : b.seconds}
                {@const warn = row ? paceWarning(kind, auto, lastsOf(row)) : ''}
                {#if readOnly || b.id === voice.recording}
                  <span class="vo" class:said={b.take} class:rec={b.id === voice.recording} style:left="{pct(b.start)}%" style:width="{pct(b.seconds)}%" bind:clientWidth={voWidth[b.id]}>
                    {@render said(b, kind, auto, warn)}
                  </span>
                {:else}
                  <button class="vo" class:said={b.take} class:open={paced === b.id} data-row-length={b.id} style:left="{pct(b.start)}%" style:width="{pct(b.seconds)}%" bind:clientWidth={voWidth[b.id]}
                    aria-label="Row {numbers.get(b.id)} lasts {secs(b.seconds)}{warn ? `: ${warn}` : ''}. Change its length" onclick={() => openPace(b.id)}>
                    {@render said(b, kind, auto, warn)}
                  </button>
                {/if}
              {/if}
            {/each}
            {#if paced && !readOnly}
              {@const b = laid.blocks.find((x) => x.id === paced)}
              {@const row = byId.get(paced)}
              {#if b && row}
                <RowLength start={b.start} seconds={b.seconds} {pxPer} snaps={allSnaps} warn={!!paceWarning(kindOf(row), autoOf(row).seconds, lastsOf(row))} box={voBox(b.id)}
                  onSet={(s) => setLasts(b.id, s)} onPreview={(s) => (pacing = s === null ? null : { id: b.id, seconds: s })} onClose={() => (paced = '')} />
              {/if}
            {/if}
          </div>
          {#if !readOnly}
            <!-- #845 (Kiva, 2026-12-17: "Just remove it"): no slim Inset line here any more; clips on top are added from the
                 row's picture line (Clips on top) or the open stack's corner. Reuse a file opened from that corner shows here. -->
            {#if reusing && root}<SharedFiles {root} {here} {dir} where="the clips on top" onAdd={reusedInset} onClose={() => (reusing = false)} />{/if}
          {/if}
        </div>
      </div>
      <!-- The tracks' scroll bar is the strip (#336, board 92), with ◀ ▶ at its ends. -->
      <div class="slider">
        <button class="step" aria-label="Scroll left" title="Scroll left" disabled={scroll.view.left <= 0.1} onclick={() => scroll.step(-0.5)}><Icon of={IcChevronLeft} size={12} /></button>
        <TimelineStrip open blocks={laid.blocks} lanes={laid.lanes} {pct} {selected} playing={player.on} {head} {scroll} {numbers} {tracksId} />
        <button class="step" aria-label="Scroll right" title="Scroll right" disabled={scroll.view.left + scroll.view.width >= 99.9} onclick={() => scroll.step(0.5)}><Icon of={IcChevronRight} size={12} /></button>
      </div>
      </div>
      {@render docked()}
      </div>

      {#if readOnly}
        <!-- In Review, only the tracks. Playing or not, the panel stays (SB-25). -->
      {:else if layout === 'drawer'}
        <!-- TL-2c (Kiva's pick 2026-12-21, "In Full only"): the drawer only follows along, at one height. What is
             picked gets one line; changing it happens in Full, a click away, with the same thing picked. -->
        {@const tops = block ? insets.filter((c) => c.id === block.id).length : 0}
        <DrawerLine what={pickedInset ? `Clip on top · ${pickedInset.path.split('/').at(-1)}` : block ? `${block.kind === 'row' ? `Row ${numbers.get(block.id)}` : block.kind === 'hold' ? 'Hold' : 'Placeholder'} · ${secs(block.seconds)}` : ''} tops={pickedInset ? 0 : tops} {onFull}
          onPlay={!pickedInset && block && canPlay ? () => onPlayFrom(block.kind === 'row' ? block.id : block.after) : null} />
      {:else}
      <!-- The panel's place keeps the tallest it has been while the drawer is open: a panel going, or a shorter one
           coming, never shrinks what the drawer's body scrolls over, so a body scrolled down to a panel doesn't spring
           back and move the tiles (Kiva's pick "Steady drawer", 2026-12-16). -->
      <div class="panelroom" style:min-height="{tallest}px"><div class="panelbox" bind:clientHeight={slotH}>
      {#if pickedInset}
        <div data-stack-keeps><InsetPanel clip={pickedInset} number={numbers.get(pickedInset.id) ?? 0} edit={insetRow(pickedInset) ? insetEdit(insetRow(pickedInset)!, pickedInset.path) : null}
          raw={pickedInset.video ? clipSeconds(pickedInset.path) : undefined} runOn={!!laid.blocks.find((x) => x.kind === 'row' && x.id === pickedInset.id)?.covered?.seconds} onEnd={(way, o) => endInset(pickedInset, way, o)} onPlace={(place) => setInset(pickedInset, place)}
          onEdit={() => editInset(pickedInset)}
          onDelay={(from) => setInset(pickedInset, { from })} onOver={(over) => setInset(pickedInset, { over })} onStops={(stops) => setInset(pickedInset, { stops })} onShow={() => onShow?.(pickedInset.id)} onDrop={() => dropIt(pickedInset)}
          ways={swapsFor(pickedInset.id, { top: pickedInset.n })} onSwap={(to) => onSwap(pickedInset.id, { top: pickedInset.n }, to)}
          {numbers} bind:picking={stitchPick} onLetGo={(side) => stitchInset(pickedInset, side, null)} onFits={(fits) => insetRow(pickedInset) && onTimeline(pickedInset.id, fitsLine(insetRow(pickedInset)!, pickedInset, fits))}
          onGap={(side, by) => insetRow(pickedInset) && onTimeline(pickedInset.id, gapLine(insetRow(pickedInset)!, pickedInset, side, by))} /></div>
      {:else if !block}
        <!-- The panel's place stays (Kiva's pick "Steady drawer", 2026-12-16): nothing moves when a row or a clip is picked. -->
        <p class="hint">Click a row or a clip on top to change it here.</p>
      {:else}
        <TimelinePanel snaps={allSnaps} {block} {byId} {numbers} {dir} {root} {here} {onUndo} {voice} {canPlay} {picture} {upright} bind:selected bind:picked={place} bind:lit {onTimeline} {onFiles} {onRemoveAfter} {onStill} {onPlayFrom} {onNotice}
          waysOf={(path) => swapsFor(block.id, { path })} onSwap={(path, to, stay) => onSwap(block.id, { path }, to, stay)} topWays={(n) => swapsFor(block.id, { top: n })} onSwapTop={(n, to) => onSwap(block.id, { top: n }, to, true)} onPickTop={(n) => insets.some((c) => c.id === block.id && c.n === n) && (insetPicked = `${block.id}/${n}`)} />
      {/if}
      </div></div>
      {/if}
      {#if editingInset}
        {@const e = editingInset}
        {@const row = insetRow(e.clip)}
        {#if row}
          <EditClip name={e.clip.path.split('/').at(-1) ?? ''} path={e.clip.path} url={e.url} picture={e.clip.video ? undefined : () => assetFile(dir, e.clip.path)} row={numbers.get(row.id) ?? 0}
            start={insetEdit(row, e.clip.path)} onDone={(edit) => insetEdited(e.clip, edit)} {onNotice} />
        {/if}
      {/if}

<!-- PF-22: a thin bar along a video's foot while it is copied into memory. -->
{#snippet copying(path: string)}
  {#if path in kept.loading}<span class="copying" aria-hidden="true"><span style:width="{kept.loading[path] * 100}%"></span></span>{/if}
{/snippet}

<!-- A row's box in the voice lane: its take's waveform (a row set longer than its take: a dotted line for the
     silence after it; shorter: cut at the row's end), or its read time or silent length; the warning when a length set
     by hand overrides a take or a read time (SB-30). -->
{#snippet said(b: Extract<TimeBlock, { kind: 'row' }>, kind: Pacing, auto: number, warn: string)}
  {#if b.id === voice.recording}
    <span class="recording" role="img" aria-label="Recording, {secs(b.seconds)}"></span>
  {:else if b.take}
    {#if waves[b.id]}
      {@const part = b.seconds ? auto / b.seconds : 1}
      <span class="wave" style:width="{part * 100}%"><svg viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="Take, {secs(auto)}"><path d={wavePath(evenBars(waves[b.id], (voWidth[b.id] ?? 0) * part))} /></svg></span>
    {/if}
    {#if auto < b.seconds - 0.05}<span class="hush" aria-hidden="true"></span>{/if}
    {#if warn}<span class="warn" title={warn}><Icon of={IcWarn} size={12} /></span>{/if}
    <span class="pen mid" aria-hidden="true"><Icon of={IcPencil} size={13} /></span>
  {:else}
    <span class="read" class:warned={!!warn} title={warn || null} {@attach fits}>
      {#if warn}<Icon of={IcWarn} size={11} />{/if}<span class="say">{kind === 'silent' ? 'no words · ' : 'no take · read time '}</span><span class="dur"><span class="t">{secs(b.seconds)}</span><span class="pen" aria-hidden="true"><Icon of={IcPencil} size={12} /></span></span>
    </span>
  {/if}
{/snippet}

{#snippet picture(path: string)}
  {#if isVideo(path) && small[path]}
    <span class="still"><img src={small[path]} alt="" /><span class="badge"><Icon of={IcPlay} on /></span>{@render copying(path)}</span>
  {:else if isVideo(path)}
    <span class="vid" aria-hidden="true"><span><Icon of={IcPlay} on /> <span data-hide>{path.split('/').at(-1)}</span></span>{@render copying(path)}</span>
  {:else if small[path]}
    <img src={small[path]} alt="" />
  {:else}
    <span class="gap" aria-hidden="true"></span>
  {/if}
{/snippet}

<style>
  .slider { display: flex; align-items: center; gap: 6px; margin: 8px 0 4px; }
  .step { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 22px; padding: 0; border: 1px solid var(--line-strong); border-radius: var(--radius-s); background: var(--white); color: var(--ink-2); }
  .step:disabled { opacity: 0.4; }
  .head { position: absolute; top: 7px; bottom: 0; width: 2px; margin-left: -1px; background: var(--flag-mark); pointer-events: none; z-index: 2; }
  /* AS-29 (Kiva, 2026-12-16: "the play head extend from the regular timeline up into the inset timeline all as one"):
     one line from the ruler down through the open stack's lines and the clips on them. */
  .head.over { z-index: 6; }
  /* The playhead's dot (#207): in the ruler's top band, above its times; the button round it is far bigger than the
     dot, so it's easy to catch. */
  .grip { position: absolute; top: -4px; z-index: 3; width: 32px; height: 26px; margin-left: -16px; padding: 0; border: 0; border-radius: var(--radius-m); background: none; cursor: grab; touch-action: none; }
  .grip::before { content: ''; position: absolute; left: 50%; top: 4px; width: 14px; height: 14px; margin-left: -7px; box-sizing: border-box; border: 2px solid var(--white); border-radius: var(--round); background: var(--flag-mark); box-shadow: var(--mark-shadow); }
  .grip:hover::before, .grip.held::before { transform: scale(1.2); }
  .grip.held { cursor: grabbing; }
  .blk.now { box-shadow: inset 0 0 0 2px var(--flag-mark); }
  /* Open, the preview sits right of the tracks (#226); the strip and tracks take the rest. */
  .beside { display: flex; gap: 14px; align-items: flex-start; }
  /* TL-1: filling the window, the docked preview grows beside the tracks (`full`) or above them (`big`; TimelineTracks.md). */
  .beside.full :global(.preview.docked) { width: min(34vw, 520px); } .beside.full :global(.preview.docked.upright) { width: min(20vw, 300px); }
  .beside.big { flex-direction: column-reverse; align-items: stretch; }
  .beside.big :global(.preview.docked) { align-self: center; width: min(100%, max(320px, calc((100vh - 470px) * 16 / 9))); } .beside.big :global(.preview.docked.upright) { width: max(180px, calc((100vh - 470px) * 9 / 16)); }
  .lanes { flex: 1 1 auto; min-width: 0; }
  .scroll { overflow-x: auto; padding-top: 4px; scrollbar-width: none; }
  .tracks { position: relative; min-width: 100%; }
  .ruler { position: relative; height: 32px; margin-bottom: 4px; border-bottom: 1px solid var(--line); touch-action: none; }
  .ruler.grab { cursor: pointer; }
  .ruler span { position: absolute; bottom: 2px; padding-left: 3px; border-left: 1px solid var(--line-strong); font-size: var(--text-xs); line-height: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .lane { position: relative; height: 30px; margin-bottom: 4px; }
  .lane.blocks { height: 92px; }
  .lane.voice { height: 34px; margin-bottom: 0; }
  .sec, .blk, .vo { position: absolute; top: 0; bottom: 0; box-sizing: border-box; border: 1.5px solid var(--ground); }
  /* #332: a section's name and length stay pinned to the left of the view while the section is in it, and slide out
     with its end. Sticky needs the button to clip without being a scroll box: overflow: clip, never hidden. */
  .sec { padding: 0 10px; border-radius: var(--radius-m); background: var(--tray); color: var(--ink-2); font-size: var(--text-m); font-weight: 600; text-align: left; white-space: nowrap; overflow: clip; }
  .sec .name { position: sticky; left: 10px; display: inline-block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; vertical-align: middle; }
  .sec .len { font-weight: 400; color: var(--muted); }
  .blk { padding: 0; border-radius: var(--radius-m); background: var(--white); box-shadow: inset 0 0 0 1px var(--line); overflow: visible; text-align: left; }
  .blk.on { box-shadow: inset 0 0 0 2px var(--accent); }
  .blk:hover { filter: brightness(0.97); }
  .seq, .collage, .card, .hold-in, .ph-in { position: absolute; inset: 1px; display: flex; overflow: hidden; border-radius: var(--radius-m); }
  .seq { gap: 2px; padding: 2px; }
  .shot { height: 100%; flex: none; overflow: hidden; border-radius: var(--radius-s); }
  .collage { align-items: center; justify-content: center; background: var(--surface-sunken); }
  .collage img, .collage .vid, .collage .gap, .collage .still { height: 62px; width: auto; max-width: 48%; margin: 0 1px; }
  .seq img, .seq .vid, .seq .gap, .seq .still { width: 100%; height: 100%; object-fit: cover; display: block; }
  .vid { display: flex; align-items: flex-end; box-sizing: border-box; padding: 4px; background: var(--ink-2); color: var(--tray); font-size: var(--text-xs); overflow: hidden; white-space: nowrap; }
  .gap { display: block; background: var(--line); min-width: 20px; }
  .card { align-items: center; justify-content: center; padding: 8px; background: var(--surface-sunken); color: var(--muted); font-size: var(--text-xs); line-height: 1.35; text-align: center; }
  /* #264: a row with no picture and no On screen words: a picture with a line through it, centred. */
  .card :global(.none) { width: 22px; height: 22px; flex: none; }
  .hold-in, .ph-in { flex-direction: column; align-items: center; justify-content: center; gap: 2px; padding: 6px; font-size: var(--text-xs); font-weight: 500; color: var(--ink-2); text-align: center; }
  .hold-in { background: repeating-linear-gradient(135deg, var(--surface-sunken) 0 6px, var(--line) 6px 12px); }
  /* SB-21: the row waiting for its clip is the video's tile carried on: its still, faded and hatched. */
  .hold-in.clip { padding: 0; background: var(--ink-2); }
  .hold-in.clip img { width: 100%; height: 100%; object-fit: cover; object-position: right; opacity: 0.55; filter: grayscale(0.3); }
  .hold-in.clip::after { content: ''; position: absolute; inset: 0; background: var(--clip-hatch); }
  .blk.barred .shot:last-child .badge { display: none; }
  /* SB-29: a clip's tile keeps its number and Sequence label over its run-on's outline (ClipBar's .whole). */
  .blk.barred .n, .blk.barred .mode { z-index: 4; }
  /* SB-20: a clip running on, a dark band along the foot of the blocks it covers; clicks go through to them. */
  .ph-in { border: 1px dashed var(--faint); background: var(--surface); }
  small { font-size: var(--text-xs); font-weight: 400; color: var(--muted); overflow: hidden; text-overflow: ellipsis; max-width: 100%; white-space: nowrap; }
  .n, .mode { position: absolute; top: 4px; padding: 1px 5px; border-radius: var(--radius-s); background: var(--white-a92); font-size: var(--text-xs); }
  .n { left: 4px; font-weight: 600; }
  .mode { right: 4px; font-size: var(--text-xs); color: var(--ink-2); }
  .tip.end { left: auto; right: 0; }
  .tip { position: absolute; left: 0; bottom: calc(100% + 8px); z-index: 6; width: 260px; padding: 8px 10px; border-radius: var(--radius-l); background: var(--ink); color: var(--surface-sunken); font-size: var(--text-s); line-height: 1.45; box-shadow: var(--lift-shadow); }
  .vo { display: flex; align-items: center; justify-content: center; border-radius: var(--radius-m); background: var(--surface); overflow: hidden; }
  .vo.said { justify-content: flex-start; }
  .vo.said { background: var(--accent-tint); }
  .vo.rec { background: var(--danger); box-shadow: inset 0 0 0 1px var(--danger); }
  .recording { width: 100%; height: 100%; }
  .vo svg { height: 30px; }
  .vo path { stroke: var(--accent); stroke-width: 2; vector-effect: non-scaling-stroke; fill: none; }
  .read { width: calc(100% - 12px); display: flex; align-items: center; justify-content: center; gap: 3px; box-sizing: border-box; padding: 3px 0; border: 1px dashed var(--faint); border-radius: var(--radius-s); color: var(--muted); font-size: var(--text-xs); white-space: pre; overflow: hidden; }
  /* SB-30: a box too narrow for all its words shows only the length (`fits`). */
  .read:global(.tight) .say { display: none; }
  .read.warned { border: 1px solid var(--flag-line); background: var(--flag-tint); color: var(--flag); }
  .dur { position: relative; font-variant-numeric: tabular-nums; }
  button.vo { padding: 0; cursor: pointer; font: inherit; }
  button.vo:hover .read { border-color: var(--accent); color: var(--accent-dark); }
  button.vo.open { box-shadow: inset 0 0 0 2px var(--accent); }
  .wave { flex: none; display: flex; align-self: stretch; align-items: center; overflow: hidden; }
  .wave svg { flex: none; width: 100%; }
  .hush { flex: 1; align-self: center; margin: 0 4px 0 2px; border-top: 2px dotted var(--flag-mark); }
  .warn { position: absolute; right: 3px; top: 50%; transform: translateY(-50%); display: inline-flex; padding: 1px; border-radius: var(--radius-s); background: var(--flag-tint); color: var(--flag-mark); }
  /* The `row-length` helper (Kiva's pick, 2026-12-14): on hover a pencil takes the length's place, or sits on the waveform. */
  .pen { display: none; }
  .penned button.vo:hover .dur .t { visibility: hidden; }
  .penned button.vo:hover .dur .pen { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: var(--accent); }
  .penned button.vo:hover .pen.mid { position: absolute; left: 50%; top: 50%; display: flex; padding: 2px 4px; transform: translate(-50%, -50%); background: var(--accent-tint); color: var(--accent); }
  /* A video's still (#205), with a small ▶ so it reads as a clip. */
  .copying { position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: var(--white-a20); }
  .copying span { display: block; height: 100%; background: var(--accent); }
  .vid { position: relative; }
  .still { position: relative; display: inline-block; overflow: hidden; }
  .still img { width: 100%; height: 100%; max-width: none; margin: 0; object-fit: cover; display: block; }
  .still .badge { position: absolute; left: 3px; bottom: 3px; padding: 0 4px; border-radius: var(--radius-s); background: var(--black-a55); color: var(--white); font-size: var(--text-xs); line-height: 14px; }
  .collage .still img { width: auto; }
  /* Four make a 2×2 grid, as in the preview and the exports (lib/collage.ts). */
  .hint { margin: 8px 0 0; color: var(--muted); font-size: var(--text-s); }
  /* Its own block, so a panel's margins count in its height (they would otherwise pass through it). */
  .panelbox { display: flow-root; }
  .collage.grid { display: grid; grid-template: 1fr 1fr / 1fr 1fr; gap: 2px; padding: 2px; }
  .collage.grid img, .collage.grid .vid, .collage.grid .gap, .collage.grid .still { width: 100%; height: 100%; max-width: none; margin: 0; object-fit: cover; min-height: 0; }
</style>
