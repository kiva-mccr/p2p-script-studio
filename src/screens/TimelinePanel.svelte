<script lang="ts">
  import IcPlay from '@lucide/svelte/icons/play';
  import Icon from './Icon.svelte';
  import IcCheck from '@lucide/svelte/icons/check';
  import IcCircle from '@lucide/svelte/icons/circle';
  import { untrack, type Snippet } from 'svelte';
  import { problem } from '../lib/problems';
  import { addAsset } from '../lib/folder';
  import { usable } from '../lib/usable';
  import { markTimelineOnly, withLine, type Row } from '../lib/script';
  import { changeChoices, writeChoices, cutPlace, cutPositions, cutWords, dialogueWords, cutLines, moveCut, editedClip, heardWords, isVideo, overrun, paceWarning, pictureFiles, picks, readChoices, rowPlaces, secs, STILL, type After, type Clip, type TimeBlock } from '../lib/timeline';
  import IcWarn from '@lucide/svelte/icons/triangle-alert';
  import { clipSeconds } from '../lib/cliplength.svelte';
  import { countWords, speaking } from '../lib/readtime.svelte';
  import { autoLength, lastsOf, silent, type VoiceOver } from '../lib/voice.svelte';
  import AfterEditor from './AfterEditor.svelte';
  import CollagePlaces from './CollagePlaces.svelte';
  import PictureLine from './PictureLine.svelte';
  import RunOn from './RunOn.svelte';
  import TimeCuts from './TimeCuts.svelte';
  import { frameCell, layoutsFor, movePicture, orderPictures, placeCells, placeColour, sameAfter, swapPlaces, type Cell, type Layout } from '../lib/collage';
  import { savedLayouts, saveLayout, type Saved } from '../lib/layouts';
  import { placeByHand } from '../lib/places';
  import { freeBox } from '../lib/timeline';
  import type { Offer } from '../lib/undo.svelte';
  import { who } from '../lib/who.svelte';
  import { swapActs, type SwapTo, type Way } from '../lib/swap';
  import UseAs from './UseAs.svelte';

  // The panel under the timeline's tracks (SB-1) for the block picked: a row's pictures, Sequence or Collage, its cuts
  // on a word, a clip longer than the row, + Hold or + Placeholder; or a hold's or placeholder's seconds and words.
  // Every choice goes into the row's Timeline line (onTimeline) or its Files (onFiles), as in Timeline.svelte.
  // picture: TimelineTracks' small picture of a file (a still, a stand-in), drawn with its styles. upright: the video's shape,
  // for the collage's arrange box.
  // root: the picked folder, where saved collage layouts are kept for everyone (step 3). onUndo: a saved layout deleted.
  // snaps: the timeline's snapping points (step 5, lib/snaps.ts), seconds from the script's start, for a cut at a time.
  let { block, byId, numbers, dir, root, snaps = [], voice, canPlay, picture, upright = false, selected = $bindable(), picked = $bindable(0), lit = $bindable(-1), onTimeline, onFiles, onRemoveAfter, onStill, onPlayFrom, onNotice, onUndo, waysOf = () => [], onSwap = () => {} }: {
    block: TimeBlock; byId: Map<string, Row>; numbers: Map<string, number>; dir: FileSystemDirectoryHandle; root?: FileSystemDirectoryHandle; snaps?: number[]; voice: VoiceOver; canPlay: boolean;
    picture: Snippet<[string]>; upright?: boolean; selected: string; picked?: number; lit?: number; onTimeline: (id: string, line: string) => void; onFiles: (id: string, files: string[], line?: string) => void;
    onRemoveAfter: (id: string) => void; onStill: (seconds: number) => void; onPlayFrom: (id: string) => void; onNotice: (message: string) => void;
    onUndo?: (offer: Offer) => void;
    waysOf?: (path: string) => Way[]; onSwap?: (path: string, to: SwapTo) => void; // a picture's Use as (lib/swap.ts)
  } = $props();

  const selRow = $derived(block.kind === 'row' ? byId.get(block.id) : undefined);
  // SB-30: a length set by hand on the voice lane (RowLength.svelte): what it overrides, and the way back.
  const lasts = $derived(selRow ? lastsOf(selRow) : null);
  const kind = $derived(!selRow ? 'silent' : voice.takes[selRow.id] ? 'take' : countWords(selRow.dialogue) ? 'read' : 'silent');
  const auto = $derived(selRow ? autoLength(voice.takes, speaking.wpm)(selRow).seconds : 0);
  const warning = $derived(paceWarning(kind, auto, lasts));
  const unset = () => selRow && onTimeline(selRow.id, changeChoices(selRow, (c) => (c.lasts = null)));
  const selAfter = $derived(block.kind !== 'row' ? readChoices(byId.get(block.after)?.timeline ?? '').after : null);

  // The row's pictures as one line (AS-31b, PictureLine): its places (a sequence is one), the pictures left out, and the
  // picture picked. The picked picture and the collage's place picked (`picked`, bound up to the preview) follow each
  // other: picking a chip picks its place; a place picked elsewhere (the preview, the spot card) picks its first picture.
  const rowNow = $derived(block.kind === 'row' && selRow ? { b: block, row: selRow, c: readChoices(selRow.timeline) } : null);
  const linePlaces = $derived(!rowNow ? [] : rowNow.c.collage ? rowPlaces(rowNow.row, rowNow.c, rowNow.b.picks) : rowNow.b.picks.length ? [rowNow.b.picks] : []);
  const leftOut = $derived(!rowNow ? [] : pictureFiles(rowNow.row).map((f) => f.path).filter((p) => rowNow.c.without.includes(p) && !rowNow.c.insets.some((i) => i.path === p)));
  let pickPath = $state('');
  const placeOf = (path: string) => linePlaces.findIndex((p) => p.includes(path));
  const shownPlace = $derived(Math.max(0, Math.min(picked, linePlaces.length - 1)));
  const chosen = $derived(leftOut.includes(pickPath) || (pickPath && placeOf(pickPath) === shownPlace) ? pickPath : (linePlaces[shownPlace]?.[0] ?? leftOut[0] ?? ''));
  $effect(() => {
    const k = placeOf(pickPath);
    if (k >= 0) untrack(() => picked !== k && (picked = k));
  });
  $effect(() => {
    const at = picked;
    untrack(() => {
      const p = linePlaces[at];
      if (p && !p.includes(pickPath)) pickPath = p[0];
    });
  });
  // What the picked picture is now, in the bar under the line.
  function whatIs(path: string, k: number, collage: boolean) {
    if (k < 0) return 'left out of the timeline';
    const g = linePlaces[k], j = g.indexOf(path) + 1;
    const turn = g.length > 1 ? `plays ${j} of ${g.length} in turn` : '';
    return collage && linePlaces.length > 1 ? `Place ${k + 1}, ${turn || 'its own place'}` : turn || 'fills the row';
  }
  // A chain in a place's box: the picture after it starts a place of its own. In a sequence that makes a collage.
  function split(row: Row, path: string) {
    if (readChoices(row.timeline).collage) return link(row, path);
    const all = linePlaces[0] ?? [], i = all.indexOf(path);
    if (i < 1) return;
    onTimeline(row.id, changeChoices(row, (c) => {
      c.collage = true;
      c.same = sameAfter(c.same, [all.slice(0, i), all.slice(i)]);
      // The cuts were the whole sequence's: kept, they would land on other pictures of the place that still turns.
      c.cuts = [];
      c.at = undefined;
      // A row with no words takes its length from its pictures: it keeps the length it had (as a swap does).
      if (block.kind === 'row' && !block.take && !row.dialogue.trim() && !row.onScreen.trim() && c.lasts === null) c.lasts = Math.round(block.seconds * 10) / 10;
    }));
  }
  // A sequence reordered: only its Files order. `clip runs` / `waits` is the last picture's, so another last picture
  // doesn't take it over (as lib/swap.ts and lib/addas.ts do).
  function reorder(row: Row, order: string[]) {
    const files = orderPictures(row.files, order), c = readChoices(row.timeline);
    if (c.clip === 'stops' || order.at(-1) === linePlaces.flat().at(-1)) return onFiles(row.id, files);
    onFiles(row.id, files, changeChoices({ ...row, files }, (x) => (x.clip = 'stops')));
  }

  // Where a row's cut times come from (SB-8): heard in its take, or estimated from the line.
  function timedBy(row: Row) {
    const take = voice.takes[row.id];
    if (!take) return 'Cuts estimated (no take).';
    if (take.words) return heardWords(row.dialogue, take.words, 0, take.seconds) ? 'Cuts timed from the take.' : 'Cuts estimated: the take’s words weren’t heard.';
    if (voice.hearing === row.id) return 'Cuts estimated until the take is heard…';
    return voice.failed ? 'Cuts estimated: the take couldn’t be heard.' : 'Cuts estimated until the take is heard.';
  }

  // A row whose last picture is a video longer than the row (SB-20): by how much, and the video.
  function longClip(b: TimeBlock & { kind: 'row' }): { path: string; over: number } | null {
    const last = b.shots.at(-1);
    if (!last || b.collage || !isVideo(last.path)) return null;
    const row = byId.get(b.id);
    const over = overrun({ ...last, seconds: 0 }, b.seconds, row ? editedClip(row, last.path, clipSeconds, last.seconds) : clipSeconds(last.path));
    return over ? { path: last.path, over } : null;
  }

  // Cut on a word (the user's pick on board 63): in a sequence, a click on a word starts the next picture just
  // before it (board 78). With every cut used, a click moves the nearest cut there; the first word takes none.
  function toggleCut(row: Row, at: number, room: number) {
    if (at === 0) return;
    const words = dialogueWords(row.dialogue);
    const c = readChoices(row.timeline);
    const on = cutPositions(words, c.cuts);
    let next = on.includes(at) ? on.filter((i) => i !== at) : [...on, at];
    // Cuts at a time (AS-28) count too: past the room, the latest of them go first.
    const times = (c.at ?? []).filter((t) => t < block.seconds); // past the row's end (it got shorter): dropped
    while (next.length + times.length > room && times.length) times.pop();
    // More cuts than there is room for (always one; more when pictures were left out or linked since, AS-12): the
    // nearest go, never the word just clicked.
    while (next.length > room && next.length > 1) {
      const near = next.filter((i) => i !== at).reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a));
      next = next.filter((i) => i !== near);
    }
    next.sort((a, b) => a - b);
    onTimeline(row.id, changeChoices(row, (x) => ((x.cuts = cutWords(words, next)), (x.at = times.length ? times : undefined))));
  }
  // AS-28: a line in the bar of a row's sequence dragged to `to` (a cut at a time), or a cut at a time taken off.
  function timeCut(row: Row, starts: number[], k: number, to: number) {
    const next = moveCut(readChoices(row.timeline), dialogueWords(row.dialogue), starts, k, to, block.seconds);
    onTimeline(row.id, changeChoices(row, (x) => ((x.cuts = next.cuts), (x.at = next.at))));
  }
  const dropTimeCut = (row: Row, t: number) =>
    onTimeline(row.id, changeChoices(row, (x) => { const at = (x.at ?? []).filter((y) => Math.abs(y - t) >= 0.001 && y < block.seconds); x.at = at.length ? at : undefined; }));
  let quiet = $state(-1); // the word just clicked: no "a cut would go here" line until the pointer leaves it

  // A picture left out of a collage leaves the others' places as they were (KP-14): places are counted over the shown
  // pictures, so the one after it, if it shared its place, would otherwise join the place before.
  function toggle(row: Row, path: string) {
    onTimeline(row.id, changeChoices(row, (c) => {
      if (c.without.includes(path)) return void (c.without = c.without.filter((p) => p !== path));
      const shown = picks(row), was = rowPlaces(row, c, shown);
      c.same = sameAfter(c.same, was.map((p) => p.filter((q) => q !== path)).filter((p) => p.length));
      c.without = [...c.without, path];
      handOn(c, was, rowPlaces(row, c, picks({ ...row, timeline: writeChoices(c) })));
    }));
  }
  const setClip = (row: Row, clip: Clip) => onTimeline(row.id, changeChoices(row, (c) => (c.clip = clip)));
  // A collage's places changed (AS-12): the order goes into the row's Files and who shares a place into its Timeline
  // line, as one change. A picture left out keeps its own mark.
  // A place set by hand keeps its box (step 3): the box is the place's, so the pictures now there take it.
  function setPlaces(row: Row, places: string[][], was: string[][]) {
    if (places === was) return; // put down where it was: nothing to save
    const files = orderPictures(row.files, places.flat()); // the line is written with the Files it goes with (step 6)
    onFiles(row.id, files, changeChoices({ ...row, files }, (c) => ((c.same = sameAfter(c.same, places)), handOn(c, was, places))));
  }
  // The places' boxes set by hand, handed on by place (place 2's box stays place 2's) after a swap, a move, a link or a
  // picture left out; a box on a picture that no longer starts a place goes.
  function handOn(c: ReturnType<typeof readChoices>, was: string[][], places: string[][]) {
    if (!c.boxes) return;
    const boxes = was.map((p) => c.boxes?.[p[0]]), shown = new Set(was.flat());
    const kept = Object.entries(c.boxes).filter(([path]) => !shown.has(path));
    const now = Object.fromEntries([...kept, ...places.flatMap((p, i) => (boxes[i] ? [[p[0], boxes[i]]] : []))]);
    c.boxes = Object.keys(now).length ? now : undefined;
  }

  // Step 3 (Kiva's go 2026-12-16): a collage's layout, a place set by hand, and the folder's saved layouts.
  let saved = $state<Saved[]>([]);
  let reading = 0; // only the newest read of the folder's layouts counts (a save and an Undo can overlap)
  function refresh() {
    if (!root) return;
    const n = ++reading;
    return savedLayouts(root).then((l) => void (n === reading && (saved = l)))
      .catch((e) => onNotice(problem("The saved layouts couldn't be read from the shared folder.", 'reading collage layouts', e)));
  }
  $effect(() => void refresh());
  const handOf = (c: ReturnType<typeof readChoices>, places: string[][]) => places.map((p) => c.boxes?.[p[0]]);
  const same = (a: Cell[], b: Cell[]) => a.length === b.length && a.every((x, i) => Math.abs(x.x - b[i].x) < 0.6 && Math.abs(x.y - b[i].y) < 0.6 && Math.abs(x.w - b[i].w) < 0.6);
  // The layout in use: a saved one whose boxes these are, else the ready-made one named (the app's own when none).
  function layoutOn(c: ReturnType<typeof readChoices>, places: string[][], cells: Cell[]) {
    const mine = saved.find((l) => l.cells.length === places.length && same(l.cells, cells.map(frameCell)));
    if (mine) return mine.id;
    const list = layoutsFor(places.length, upright);
    return (list.find((l) => l.name.toLowerCase() === c.layout) ?? list[0])?.name ?? '';
  }
  function useLayout(row: Row, places: string[][], l: Layout | Saved) {
    onTimeline(row.id, changeChoices(row, (c) => {
      const boxes = { ...c.boxes };
      for (const p of places.flat()) delete boxes[p];
      if ('id' in l) places.forEach((p, i) => (boxes[p[0]] = freeBox(l.cells[i].x, l.cells[i].y, l.cells[i].w)));
      c.boxes = Object.keys(boxes).length ? boxes : undefined;
      c.layout = 'id' in l || l === layoutsFor(places.length, upright)[0] ? undefined : l.name.toLowerCase();
    }));
  }
  async function keepLayout(name: string, cells: Cell[]) {
    if (!root) return;
    try {
      await saveLayout(root, { name, cells }, who.me);
      await refresh();
    } catch (e) {
      onNotice(problem("The layout couldn't be saved in the shared folder.", 'saving a collage layout', e));
    }
  }
  async function forget(l: Saved) {
    if (!root) return;
    const at = root;
    try {
      await saveLayout(at, l, who.me, true);
      await refresh();
      onUndo?.({ what: `Layout “${l.name}” deleted.`, back: async () => { await saveLayout(at, l, who.me); await refresh(); },
        again: async () => { await saveLayout(at, l, who.me, true); await refresh(); } });
    } catch (e) {
      onNotice(problem("The layout couldn't be deleted from the shared folder.", 'deleting a collage layout', e));
    }
  }
  const link = (row: Row, path: string) => onTimeline(row.id, changeChoices(row, (c) => {
    const shown = picks(row), was = rowPlaces(row, c, shown);
    c.same = c.same.includes(path) ? c.same.filter((p) => p !== path) : [...c.same, path];
    handOn(c, was, rowPlaces(row, c, shown));
  }));
  const setCollage = (row: Row, on: boolean) => onTimeline(row.id, changeChoices(row, (c) => (c.collage = on)));
  function addAfter(row: Row, kind: After['kind']) {
    onTimeline(row.id, changeChoices(row, (c) => (c.after = kind === 'hold' ? { kind, seconds: 2 } : { kind, seconds: 3, label: '' })));
    selected = `${kind}:${row.id}`;
  }
  const setAfter = (id: string, after: After) => {
    const row = byId.get(id);
    if (row) onTimeline(id, changeChoices(row, (c) => (c.after = after)));
  };

  let picker = $state<HTMLInputElement>();
  async function addPictures(row: Row) {
    const chosen = Array.from(picker?.files ?? []);
    if (picker) picker.value = '';
    try {
      let files = row.files;
      for (const one of chosen) {
        const { file, said } = await usable(one); // itself, or a JPEG for a phone's HEIC (lib/usable.md)
        if (said) onNotice(said);
        files = withLine(files, markTimelineOnly(await addAsset(dir, file)));
      }
      if (files !== row.files) onFiles(row.id, files);
    } catch (e) {
      onNotice(problem("The picture couldn't be copied into the script's folder.", 'adding a picture to the timeline', e));
    }
  }
</script>

{#if selRow && block.kind === 'row'}
  {@const c = readChoices(selRow.timeline)}
  <!-- AS-22: a clip on the inset track is the track's, not one of the row's pictures. -->
  {@const files = pictureFiles(selRow).filter((f) => !c.insets.some((i) => i.path === f.path))}
  {@const long = longClip(block)}
  {@const places = c.collage ? rowPlaces(selRow, c, block.picks) : []}
  {@const turn = c.collage ? cutPlace(places) : block.picks}
  <div class="panel">
    <div class="line">
      <strong>Row {numbers.get(selRow.id)} · {secs(block.seconds)}</strong>
      {#if lasts}
        <span class="muted">set by you</span>
        {#if warning}<span class="warning"><Icon of={IcWarn} size={12} /> {warning}</span>{/if}
        <button class="link back" onclick={unset}>Back to {kind === 'take' ? 'its take' : kind === 'read' ? 'its read time' : secs(auto)}</button>
        {#if kind === 'silent' && Math.abs(lasts - silent.seconds) >= 0.05}<button class="link back" onclick={() => onStill(lasts!)}>Use {secs(lasts)} for every silent row</button>{/if}
      {:else}
        <span class="muted">{block.take ? 'from its take' : countWords(selRow.dialogue) ? 'read time (no take yet)' : countWords(selRow.onScreen) ? 'On screen words’ reading time (no dialogue)' : silent.seconds !== STILL && Math.abs(block.seconds - silent.seconds) < 0.05 ? 'every silent row’s length' : 'a picture’s time (no dialogue)'}</span>
      {/if}
    </div>
    {#if files.length}
      <PictureLine places={linePlaces} out={leftOut} many={c.collage && linePlaces.length > 1} {picture} bind:pick={() => chosen, (v) => (pickPath = v)} bind:lit
        actsOf={(path) => swapActs(waysOf(path), (to) => onSwap(path, to))} onSplit={(path) => split(selRow, path)} onJoin={(path) => link(selRow, path)}
        onMove={(path, to) => (c.collage ? setPlaces(selRow, movePicture(linePlaces, path, to), linePlaces) : reorder(selRow, movePicture(linePlaces, path, to).flat()))}
        onInto={(path, i) => onSwap(path, { kind: 'join', place: i })} onOwn={(path) => onSwap(path, { kind: 'own' })} onAdd={() => picker?.click()} />
    {/if}
    <input type="file" accept="image/*,video/*" multiple hidden bind:this={picker} onchange={() => addPictures(selRow)} />
    <div class="line bar" role="group" aria-label="The picture picked">
      {#if chosen}
        {@const k = linePlaces.findIndex((p) => p.includes(chosen))}
        {@const f = files.find((x) => x.path === chosen)}
        <span class="dot" style:--place={k < 0 ? 'var(--line-strong)' : placeColour(k)}></span>
        <span><span class="named" data-hide>{chosen.split("/").at(-1)}</span> <span class="muted">· {whatIs(chosen, k, c.collage)}{f?.timelineOnly ? ' · timeline only' : ''}</span></span>
        <button class="shown" aria-pressed={k >= 0} onclick={() => ((pickPath = chosen), toggle(selRow, chosen))}><Icon of={k >= 0 ? IcCheck : IcCircle} /> In the timeline</button>
        <UseAs what={chosen.split('/').at(-1) ?? chosen} ways={k >= 0 ? waysOf(chosen) : []} onSwap={(to) => onSwap(chosen, to)} />
      {:else}
        <button class="add" onclick={() => picker?.click()}>+ Add a picture</button>
      {/if}
      <span class="grow"></span>
      {#if block.picks.length > 1}
        <span class="segs" role="group" aria-label="How the pictures show">
          <button aria-pressed={!c.collage} class:on={!c.collage} onclick={() => setCollage(selRow, false)}>Sequence</button>
          <button aria-pressed={c.collage} class:on={c.collage} onclick={() => setCollage(selRow, true)}>Collage</button>
        </span>
      {/if}
      {#if canPlay}<button class="play" onclick={() => onPlayFrom(selRow.id)}><Icon of={IcPlay} on /> Play from here</button>{/if}
    </div>
    {#if block.picks.length > 1 && c.collage && places.length > 1}
      {@const hand = handOf(c, places)}
      {@const cells = placeCells(places.length, c.layout, hand, upright)}
      <CollagePlaces {places} {cells} {upright} layouts={layoutsFor(places.length, upright)} saved={root ? saved.filter((l) => l.cells.length === places.length) : []}
        on={layoutOn(c, places, cells)} hand={hand.map(Boolean)} bind:picked bind:lit
        onLayout={(l) => useLayout(selRow, places, l)} onPlace={(i, box) => onTimeline(selRow.id, placeByHand(selRow, places, cells, i, box, upright))} onSwap={(a, b) => setPlaces(selRow, swapPlaces(places, a, b), places)}
        onSave={(name) => keepLayout(name, cells.map(frameCell))} onForget={forget} />
    {/if}
    {#if turn && turn.length > 1}
      {@const first = block.picks.indexOf(turn[0])}
      {@const words = dialogueWords(selRow.dialogue)}
      {@const cuts = cutPositions(words, c.cuts)}
      {@const turnShots = block.collage ? block.places.find((p) => p[0]?.path === turn[0] && p.length === turn.length) : block.shots}
      {@const lines = turnShots ? cutLines(turnShots.map((s) => s.start), c.at ?? [], cuts.length) : []}
      <div class="line words" role="group" aria-label="Cut on a word">
        <span class="muted">Cut on a word:</span>
        <span class="said">
          {#each words as w, i (i)}
            <!-- The picture a word cut starts: its line among every cut in time order (AS-28), else its rank. -->
            {@const n = lines.includes(cuts.filter((x) => x < i).length) ? lines.indexOf(cuts.filter((x) => x < i).length) : cuts.filter((x) => x <= i).length}
            {#if cuts.includes(i)}<span class="mark" aria-hidden="true"><span class="num">{first + n + 1}</span></span>{/if}
            <button class="word" class:cut={cuts.includes(i)} class:quiet={quiet === i} onmouseleave={() => (quiet = -1)}
              aria-pressed={cuts.includes(i)} disabled={i === 0}
              title={i === 0 ? `Picture ${first + 1} starts here` : cuts.includes(i) ? `Picture ${first + n + 1} starts just before “${w}”: click to take the cut off` : `Cut just before “${w}”`}
              onclick={() => { quiet = i; toggleCut(selRow, i, turn.length - 1); }}><span data-hide>{w}</span></button>
          {/each}
        </span>
        <span class="help">{turn.length} pictures{c.collage ? ' in one place' : ''}: up to {turn.length - 1} cuts. Each starts the next picture just before its word; without them they share the time equally.</span>
        <span class="timed">{timedBy(selRow)}</span>
      </div>
      {#if turnShots && turnShots.length > 1}
        {@const starts = turnShots.map((s) => s.start)}
        <div class="line" role="group" aria-label="Cut at a time">
          <span class="muted">Cut at a time:</span>
          <TimeCuts shots={turnShots} seconds={block.seconds} snaps={snaps.map((p) => p - block.start)} at={c.at ?? []} {first} onMove={(k, to) => timeCut(selRow, starts, k, to)} onDrop={(t) => dropTimeCut(selRow, t)} />
          <span class="help">Drag a line, or pick it and press ← →, to start the next picture at a time instead. A cut at a time has a dot; Delete takes it off.</span>
        </div>
      {/if}
    {/if}
    {#if long}
      <div class="line" role="group" aria-label="The clip is longer than the row">
        <span class="muted"><span data-hide>{long.path.split('/').at(-1)}</span> is {secs(long.over)} longer than this row:</span>
        <RunOn value={c.clip} ways={['runs', 'waits', 'stops']} onChoose={(w) => setClip(selRow, w)} />
        <span class="help">{c.clip === 'runs' ? 'The voice-over carries on; the next row’s pictures start when the clip ends.' : c.clip === 'waits' ? 'The take plays, then the row holds in silence until the clip ends.' : 'The rest of the clip isn’t shown.'}</span>
      </div>
    {/if}
    <p class="foot">
      {#if !c.after}After this row: <button class="link" onclick={() => addAfter(selRow, 'hold')}>+ Hold</button> · <button class="link" onclick={() => addAfter(selRow, 'placeholder')}>+ Placeholder</button> · {/if}
      <span class="help">{!files.length ? 'No pictures yet: its On screen words show instead.' : block.picks.length < 2 ? 'One picture fills the row’s time.' : c.collage ? (places.length < 2 ? 'All joined: one place, so they play as a sequence and fill the frame (no layout).' : `Collage: all at once, each in its place, for the whole row.${places.length < block.picks.length ? ' Pictures that share a place take turns there.' : ''}`) : 'Sequence: one after another, sharing the row’s time.'}</span>
    </p>
  </div>
{:else if selAfter && block.kind !== 'row'}
  <div class="panel">
    <div class="line">
      <strong>{block.kind === 'hold' ? 'Hold' : 'Placeholder'} after row {numbers.get(block.after)}</strong>
      <AfterEditor after={selAfter} n={numbers.get(block.after) ?? 0} onSet={(a) => setAfter(block.after, a)} />
      <span class="grow"></span>
      <button class="remove" onclick={() => { onRemoveAfter(block.after); selected = block.after; }}>✕ Remove</button>
    </div>
  </div>
{/if}

<style>
  .panel { margin-top: 14px; padding: 12px 14px; border-radius: var(--radius-xl); background: var(--surface-sunken); display: flex; flex-direction: column; gap: 10px; }
  .line { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; font-size: var(--text-m); }
  .muted { color: var(--muted); }
  .warning { display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px; border: 1px solid var(--flag-line); border-radius: var(--pill); background: var(--flag-tint); color: var(--flag); font-size: var(--text-s); }
  .back { font-size: var(--text-s); }
  .grow { flex: 1; }
  /* The picked picture's bar under the line (AS-31b): its place's colour, what it is, In the timeline, Use as. */
  .bar { padding-top: 8px; border-top: 1px solid var(--line); }
  .named { font-weight: 600; }
  .dot { flex: none; width: 10px; height: 10px; border-radius: var(--round); background: var(--place); }
  .shown { display: inline-flex; align-items: center; gap: 6px; min-height: 28px; padding: 0 10px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); font-size: var(--text-s); }
  .add { min-height: 40px; padding: 0 12px; border: 1px dashed var(--line-strong); border-radius: var(--radius-l); background: none; font-size: var(--text-m); color: var(--ink-2); }
  .segs { display: inline-flex; gap: 2px; padding: 3px; border-radius: var(--radius-xl); background: var(--line); }
  .segs button { min-height: 34px; padding: 0 12px; border: 0; border-radius: var(--radius-l); background: none; font-size: var(--text-m); font-weight: 500; }
  .segs button.on { background: var(--white); box-shadow: var(--shadow-1); }
  .play, .remove { min-height: 40px; padding: 0 14px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); background: var(--white); font-size: var(--text-m); font-weight: 500; }
  .words { gap: 4px; }
  /* A cut is a line with the next picture's number before its word (board 78, option B). */
  .said { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 4px; }
  .word { position: relative; min-height: 28px; padding: 2px 6px; border: 1px solid transparent; border-radius: var(--radius-m); background: var(--white); font-size: var(--text-m); color: inherit; }
  .word.cut { border-color: var(--accent); background: var(--accent-tint); color: var(--accent); }
  .word:disabled { cursor: default; opacity: 1; }
  .word:not(:disabled):not([aria-pressed='true']):not(.quiet):hover::before { content: ''; position: absolute; left: -2px; top: -3px; bottom: -3px; border-left: 2px dashed var(--accent); }
  .mark { display: inline-flex; align-items: center; align-self: stretch; gap: 3px; margin-left: 4px; }
  .mark::before { content: ''; align-self: stretch; width: 2px; border-radius: var(--radius-s); background: var(--accent); }
  .num { min-width: 16px; height: 16px; padding: 0 3px; box-sizing: border-box; border-radius: var(--radius-l); background: var(--accent); color: var(--white); font-size: var(--text-xs); font-weight: 600; display: inline-flex; align-items: center; justify-content: center; }
  .words .help, .words .timed { flex-basis: 100%; font-size: var(--text-s); color: var(--muted); }
  .foot { margin: 0; font-size: var(--text-s); color: var(--muted); }
  .foot .link { font-size: var(--text-s); }
</style>
