<script lang="ts">
  import IcMaximize2 from '@lucide/svelte/icons/maximize-2';
  import IcMinimize2 from '@lucide/svelte/icons/minimize-2';
  import Icon from './Icon.svelte';
  import IcGripVertical from '@lucide/svelte/icons/grip-vertical';
  import IcX from '@lucide/svelte/icons/x';
  import IcPencil from '@lucide/svelte/icons/pencil';
  import AddMenu from './AddMenu.svelte';
  import IcVolume2 from '@lucide/svelte/icons/volume-2';
  import IcVolumeX from '@lucide/svelte/icons/volume-x';
  import { docked as sides } from '../lib/docked.svelte';
  import { fitBox, readBox, startBox, type Box } from '../lib/floatbox';
  import { clock } from '../lib/time';
  import { keep, recall } from '../lib/remember';
  import PlayIcon from './PlayIcon.svelte';
  import PreviewShot from './PreviewShot.svelte';
  import type { Part, Shown } from '../lib/caption';
  import { texImage } from '../lib/texpicture';
  import type { ClipEdit } from '../lib/clipedit';
  import { heldOver, insetKey, type InsetNow } from '../lib/onscreen';
  import { SvelteSet } from 'svelte/reactivity';
  import { untrack } from 'svelte';
  import { collageBoxes, insetBox, type Box as Place } from '../lib/collage';
  import { placeKey, type FreeBox } from '../lib/timeline';
  import { isSplat, isVideo } from '../lib/filekinds';
  import SplatStill from './SplatStill.svelte';
  import SplatShot from './SplatShot.svelte';
  import type { Grab } from '../lib/boxsnap';
  import PreviewBoxes from './PreviewBoxes.svelte';
  import type { Outline } from '../lib/insetstack';
  import { playback, setMuted } from '../lib/speed.svelte';
  import MediaPlayer from './MediaPlayer.svelte';
  import { seeThrough } from '../lib/seethrough';

  // The storyboard timeline's preview while playing (#226, board 85). Three places: docked in the open drawer, right
  // of the tracks; above the folded drawer's right end; or big (⤢), floating over the script, moved by its bar and
  // resized by its corner, where it was left kept in this browser (one box for wide, one for upright).
  let {
    insets = [], coming = [], pointed = null, grabs = [], grabbed = '', onGrab, onPlace, onHover, paths, edits = {}, boxes, at, ats, next = null, urls, card, placeholder, tag, said = null, title = null, time, total, on, onPlay, draws = [], onDraw, upright, docked, drawer, end, big = $bindable(), onClose, filling = false, grown, onGrow,
  }: {
    paths: string[]; urls: Record<string, string>;
    insets?: InsetNow[]; // AS-22, AS-25: the inset clips of the moment, bottom to top, each in its box over the picture, muted
    coming?: InsetNow[]; // the inset clips due next, made ready hidden so each cuts in on time (lib/onscreen.ts `insetsSoon`)
    pointed?: Outline | null; // AS-29: the place pointed at or picked in the tracks: its box outlined, dashed if not on show now
    // Step 7 (AS-23): the boxes that can be grabbed here (clips on top on show, the picked collage row's places), the one
    // picked, and what a click, a drag and pointing do (PreviewBoxes.svelte).
    grabs?: Grab[]; grabbed?: string; onGrab?: (key: string) => void; onPlace?: (key: string, box: FreeBox) => void; onHover?: (key: string) => void;
    edits?: Record<string, ClipEdit | null>; // each video's edit (AS-5)
    boxes?: Place[]; // a collage's places once a layout is picked or one is set by hand (step 3)
    at?: number; // seconds into the shot, for a video: it shows that moment and plays only while `on` (SB-25)
    ats?: number[]; // each picture's own seconds, in a collage whose pictures take turns (AS-12)
    next?: { paths: string[]; edits: Record<string, ClipEdit | null>; boxes?: Place[]; at?: number; ats?: number[] } | null; // the shot after it, made ready (PB-1)
    card: string; placeholder: boolean; tag: string; // a card in place of a picture; the label over it
    said?: Shown | null; // over the picture's foot (SB-23): the dialogue's words, one lit
    title?: Part[] | null; // at the picture's top (SB-26): the on-screen text, its equations drawn (EQ-2)
    time: number; total: number; upright: boolean;
    on: boolean; onPlay: () => void; // ▶ / ❚❚ beside the time (AU-13), the script's own
    // DR-2: the plugins this picture can be drawn on in (the ones added), and the pencil's doing: the picture's element
    // goes with it, to be copied (lib/framegrab.ts). With none, no pencil.
    draws?: { id: string; name: string }[]; onDraw?: (plugin: string, screen: HTMLElement) => void;
    docked: boolean; // in the open drawer, beside the tracks
    drawer: number; // the drawer's height, px: big stays above it
    end: () => number; // the drawer's right end, px from the window's left: big starts above it
    big: boolean;
    onClose: () => void;
    filling?: boolean; // TL-1: the timeline fills the window, where the preview is always there: no ✕, and ⤢ only in Full
    grown?: boolean; onGrow?: (on: boolean) => void; // TL-3: in Full, ⤢ grows the preview above the tracks (lib/shownas.svelte.ts)
  } = $props();

  let screen = $state<HTMLDivElement>(); // the picture, without its bar: what the pencil copies (DR-2)
  const pen = $derived(!!onDraw && draws.length > 0); // the pencil is on the bar
  const BAR = 40; // the big preview's bar, px
  const GAP = 12; // from the top bar, the drawer and the window's sides
  const ratio = $derived(upright ? 16 / 9 : 9 / 16);
  const key = $derived(upright ? 'timeline-preview-upright' : 'timeline-preview-wide');
  let vw = $state(innerWidth), vh = $state(innerHeight);
  let stamp = $state(0); // bumped when a box is kept, so `kept` reads it again
  const kept = $derived.by(() => (void stamp, readBox(recall(key))));
  const room = $derived.by(() => {
    const barH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) || 0;
    // Clear of the side docks too (Kiva's pick 2026-12-14): an open panel, or its folded tabs (lib/docked.svelte.md).
    return { left: sides.left + GAP, top: barH + GAP, right: vw - sides.right - GAP, bottom: vh - drawer - GAP };
  });
  let live = $state<Box | null>(null); // while it's being moved or resized
  const box = $derived(fitBox(live ?? kept ?? startBox({ ...room, right: Math.min(room.right, end() - 16) }, ratio, BAR, upright ? 405 : 720), room, ratio, BAR));

  let held: { size: boolean; x: number; y: number; from: Box } | null = null;
  function press(e: PointerEvent, size: boolean) {
    if (e.button !== 0 || (!size && (e.target as Element).closest('button:not(.grip)'))) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    held = { size, x: e.clientX, y: e.clientY, from: box };
  }
  function drag(e: PointerEvent) {
    if (!held) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y, f = held.from;
    const by = Math.abs(dx) >= Math.abs(dy / ratio) ? dx : dy / ratio; // the corner follows whichever way it went further
    live = held.size ? { ...f, w: f.w + by } : { ...f, x: f.x + dx, y: f.y + dy };
  }
  const save = (b: Box) => (keep(key, JSON.stringify(b)), stamp++);
  function letGo() {
    if (!held) return;
    held = null;
    if (live) save(fitBox(live, room, ratio, BAR));
    live = null;
  }
  // From the keyboard: the grip's arrows move it, the corner's arrows resize it, 20 px a press.
  function nudge(e: KeyboardEvent, size: boolean) {
    const [dx, dy] = ({ ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] } as Record<string, number[]>)[e.key] ?? [0, 0];
    if (!dx && !dy) return;
    e.preventDefault();
    save(fitBox(size ? { ...box, w: box.w + dx - dy } : { ...box, x: box.x + dx, y: box.y + dy }, room, ratio, BAR));
  }

  // Step 7: the box being dragged, so the picture in it goes with it (PreviewBoxes.svelte).
  let dragged = $state<{ key: string; box: FreeBox } | null>(null);
  const shown = (key: string, b: Place): Place => (dragged?.key === key ? { x: dragged.box.x / 100, y: dragged.box.y / 100, w: dragged.box.w / 100, h: dragged.box.w / 100 } : b);
  // A collage in its first layout has no `boxes` yet: one of its places dragged starts from that layout's boxes, or the
  // picture stood still until letting go (found 2026-12-18).
  const moving = $derived(dragged?.key.startsWith('place:') ? (boxes ?? collageBoxes(paths.length, upright)).map((b, i) => shown(`place:${i}`, b)) : undefined);

  // Inset cuts (2026-12-17): one player per clip on top, kept from the moment it is due (`coming`, hidden, paused on
  // its first frame) through its turn on show, so a cut needs no new player. A clip on show whose player has no frame
  // yet (a seek, a slow file) leaves the clip it follows in its place, standing on its last frame (`standing`), for at
  // most HOLD ms: never an empty, black box.
  const HOLD = 600;
  const ready = new SvelteSet<string>(); // `key\nurl` of each player with its frame: a new URL loads it again
  const isReady = (i: InsetNow) => ready.has(`${insetKey(i.clip)}\n${urls[i.clip.path]}`);
  const readyKeys = $derived(new Set(insets.filter(isReady).map((i) => insetKey(i.clip))));
  const once = (list: InsetNow[]) => list.filter((p, i) => list.findIndex((q) => insetKey(q.clip) === insetKey(p.clip)) === i);
  // Worked out before the page is drawn, from the clips on show the frame before (`last`, set after each draw), so the
  // clip that stands never leaves the list of players across the cut (gone for a frame, its player was made again,
  // with no frame: black).
  let last: InsetNow[] = [];
  let stood = $state<InsetNow[]>([]);
  const timedOut = new SvelteSet<string>();
  const standing = $derived(on ? heldOver(once([...last, ...stood]), insets, readyKeys).filter((i) => !timedOut.has(insetKey(i.clip))) : []);
  const keys = (l: InsetNow[]) => l.map((i) => insetKey(i.clip)).join('\n');
  $effect(() => {
    const now = insets, hold = standing;
    untrack(() => {
      last = now;
      if (keys(hold) !== keys(stood)) stood = hold; // set only when which clips stand changes: HOLD starts once
    });
  });
  $effect(() => {
    if (!stood.length) return;
    const k = stood.map((i) => insetKey(i.clip));
    const t = setTimeout(() => { for (const x of k) timedOut.add(x); }, HOLD);
    return () => clearTimeout(t);
  });
  // A clip let go after HOLD may stand again later (a new cut after it played again), once it is off the list.
  $effect(() => {
    const held = new Set(stood.map((i) => insetKey(i.clip)));
    untrack(() => { for (const x of [...timedOut]) if (!held.has(x) && !on) timedOut.delete(x); });
  });
  $effect(() => { if (!on) untrack(() => timedOut.clear()); });
  // One player per clip, whatever lists it is in (KP-66 review: a clip held and coming at once was there twice).
  const players = $derived.by(() => {
    const seen = new Set<string>();
    const list = [
      ...insets.map((inset) => ({ inset, as: 'on' as const })),
      ...standing.map((inset) => ({ inset, as: 'held' as const })),
      ...coming.map((inset) => ({ inset, as: 'soon' as const })),
    ].filter(({ inset }) => !seen.has(insetKey(inset.clip)) && !!seen.add(insetKey(inset.clip)));
    return [...list.filter((p) => p.as === 'held'), ...list.filter((p) => p.as !== 'held')]; // held under the rest
  });
  // DR-3b: the addresses of the clips on top that are see-through videos (lib/seethrough.ts): no box, no edge.
  const clear = new SvelteSet<string>();
  $effect(() => {
    for (const { inset } of players) {
      const url = urls[inset.clip.path];
      if (url && isVideo(inset.clip.path)) void seeThrough(url, inset.clip.path).then((yes) => yes && clear.add(url));
    }
  });
  // A player gone from the list (its clip over, or the script changed) is ready no longer.
  $effect(() => {
    const on = new Set(players.map((p) => `${insetKey(p.inset.clip)}\n${urls[p.inset.clip.path]}`));
    untrack(() => { for (const k of [...ready]) if (!on.has(k)) ready.delete(k); });
  });
</script>

<svelte:window bind:innerWidth={vw} bind:innerHeight={vh} />

{#snippet buttons()}
  <span class="time">{clock(time)}{#if !(docked && pen)}{' / '}{clock(total)}{/if}</span>
  <button class="mute" class:off={playback.muted} aria-pressed={playback.muted} aria-label={playback.muted ? 'Sound on' : 'Mute'} title={playback.muted ? 'Sound on' : 'Mute'} onclick={() => setMuted(!playback.muted)}><Icon of={playback.muted ? IcVolumeX : IcVolume2} /></button>
  <button class="pp" aria-label={on ? 'Pause' : 'Play'} title={on ? 'Pause' : 'Play'} onclick={onPlay}><PlayIcon pause={on} /></button>
  {#if onDraw && screen && draws.length === 1}
    <button aria-label="Draw on this frame" title="Draw on this frame, for a comment (in {draws[0].name})" onclick={() => onDraw(draws[0].id, screen!)}><Icon of={IcPencil} /></button>
  {:else if onDraw && screen && draws.length}
    <AddMenu plain small label="Draw on this frame" icon={IcPencil} what="(pick the plugin)" head="Draw on this frame, for a comment" ways={draws.map((p) => ({ name: `Draw in ${p.name}`, icon: IcPencil, run: () => onDraw(p.id, screen!) }))} />
  {/if}
  {#if !filling}
  <button aria-label={big ? 'Make the preview small' : 'Make the preview big'} title={big ? 'Make the preview small' : 'Make the preview big'} onclick={() => (big = !big)}><Icon of={big ? IcMinimize2 : IcMaximize2} /></button>
  <button aria-label="Close the preview" title="Close the preview" onclick={onClose}><Icon of={IcX} /></button>
  {:else if grown !== undefined && onGrow}
  <button aria-label={grown ? 'Make the preview small' : 'Make the preview big'} title={grown ? 'Make the preview small (Esc)' : 'Make the preview big'} onclick={() => onGrow(!grown)}><Icon of={grown ? IcMinimize2 : IcMaximize2} /></button>
  {/if}
{/snippet}

<div class="preview" class:big class:docked class:upright class:pen role="img" aria-label="Preview: {tag}"
  style:left={big ? `${box.x}px` : null} style:top={big ? `${box.y}px` : null} style:width={big ? `${box.w}px` : null}>
  {#if big}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="pbar move" onpointerdown={(e) => press(e, false)} onpointermove={drag} onpointerup={letGo} onpointercancel={letGo}>
      <button class="grip" aria-label="Move the preview" title="Drag to move (or use the arrow keys)" onkeydown={(e) => nudge(e, false)}><Icon of={IcGripVertical} /></button>
      {@render buttons()}
    </div>
  {/if}
  <div class="screen" bind:this={screen}>
    <PreviewShot {paths} {edits} {boxes} {moving} {urls} {upright} {at} {ats} {next} playing={on} />
    {#if card}<span class="pcard" class:ph={placeholder} data-hide data-frame-words>{card}</span>{/if}
    <!-- AS-22: after the card (a placeholder's or a row's words), so they show over it as in the video. AS-25: one box for each place in use, bottom to top. One player per clip (keyed by its row and place in the row's line), following the script's clock. -->
    {#each players as { inset, as } (insetKey(inset.clip))}
      {#if urls[inset.clip.path]}
        {@const b = shown(placeKey(inset.clip), insetBox(inset.clip.corner, inset.clip.size, inset.clip.box))}
        {@const k = insetKey(inset.clip)}
        <div class="inset" class:clear={clear.has(urls[inset.clip.path])} class:soon={as === 'soon' || (as === 'on' && !isReady(inset) && standing.some((h) => placeKey(h.clip) === placeKey(inset.clip)))} data-inset={as === 'soon' ? undefined : inset.clip.path} data-coming={as === 'soon' ? inset.clip.path : undefined}
          data-held={as === 'held' ? '' : undefined} style:left="{b.x * 100}%" style:top="{b.y * 100}%" style:width="{b.w * 100}%" style:height="{b.h * 100}%">
          {#if isVideo(inset.clip.path)}
            <MediaPlayer url={urls[inset.clip.path]} edit={inset.edit} follow={!inset.edit} at={as === 'held' ? undefined : inset.at} start={inset.edit ? inset.at : undefined} playing={on && as === 'on'} rate={playback.rate} muted onReady={() => ready.add(`${k}\n${urls[inset.clip.path]}`)} />
          {:else if isSplat(inset.clip.path) && inset.edit?.end}
            <!-- GS-2: a splat on top with a camera move glides over its turn, as a row's own splat does. -->
            <SplatShot url={urls[inset.clip.path]} name={inset.clip.path} view={inset.edit.view ?? null} end={inset.edit.end} seconds={inset.edit.slot ?? 0} at={as === 'held' ? undefined : inset.at}
              playing={on && as === 'on'} rate={playback.rate} onCanvas={() => {}} onReady={() => ready.add(`${k}\n${urls[inset.clip.path]}`)} />
          {:else if isSplat(inset.clip.path)}
            <SplatStill fill url={urls[inset.clip.path]} name={inset.clip.path} view={inset.edit?.view ?? null} width={320} height={180} onDrawn={() => ready.add(`${k}\n${urls[inset.clip.path]}`)} />
          {:else}
            <img src={urls[inset.clip.path]} alt="" onload={() => ready.add(`${k}\n${urls[inset.clip.path]}`)} onerror={() => ready.add(`${k}\n${urls[inset.clip.path]}`)} />
          {/if}
        </div>
      {/if}
    {/each}
    {#if pointed}
      {@const p = pointed.place}
      {@const b = shown(pointed.key, insetBox(p.corner, p.size, p.box))}
      {@const here = insets.some((i) => (pointed.clip ? `${i.clip.id}/${i.clip.n}` === pointed.clip : placeKey(i.clip) === pointed.key))}
      <span class="ring" class:away={!here} data-outline={here ? 'on' : 'away'} data-stack-keeps
        style:left="{b.x * 100}%" style:top="{b.y * 100}%" style:width="{b.w * 100}%" style:height="{b.h * 100}%"></span>
    {/if}
    {#if grabs.length && onGrab && onPlace}<PreviewBoxes items={grabs} picked={grabbed} bind:live={dragged} onPick={onGrab} {onPlace} {onHover} />{/if}
    <span class="tag">{tag}</span>
    <!-- SB-23 / SB-26: the row's words, the on-screen text at the top and the dialogue at the foot. Script words, so
         covered by Feedback (data-hide). -->
    {#if title?.length}<p class="cap os" data-hide data-frame-skip>{#each title as p, i (i)}{#if 'tex' in p}{#key p.tex}<span class="eq" {@attach texImage(p.tex)}></span>{/key}{:else}{p.text}{/if}{/each}</p>{/if}
    {#if said}
      <p class="cap" data-hide data-frame-skip>{#each said.words as w, i (i)}{#if i}{' '}{/if}<span class:said={i < said.said} class:lit={i === said.lit}>{w}</span>{/each}</p>
    {/if}
  </div>
  {#if big}
    <button class="corner" aria-label="Resize the preview" title="Drag to resize (or use the arrow keys)"
      onpointerdown={(e) => press(e, true)} onpointermove={drag} onpointerup={letGo} onpointercancel={letGo} onkeydown={(e) => nudge(e, true)}></button>
  {:else}
    <div class="pbar">{@render buttons()}</div>
  {/if}
</div>

<style>
  .preview { border-radius: var(--radius-xl); overflow: hidden; background: var(--ink); }
  /* Folded: above the drawer's right end, never taller than the room between the top bar and the drawer (less its
     12 px gap, a 12 px margin and the 40 px bar under the picture), so upright never runs off the top. */
  .preview:not(.docked):not(.big) { --room: calc(100vh - var(--bar-h, 0px) - var(--drawer, 0px) - 64px); position: absolute; right: 16px; bottom: calc(100% + 12px); width: min(320px, calc(var(--room) * 16 / 9)); box-shadow: var(--window-shadow); }
  .preview.upright:not(.docked):not(.big) { width: min(180px, calc(var(--room) * 9 / 16)); }
  /* Open: in the drawer, right of the tracks. */
  .docked { flex: none; align-self: flex-start; width: 220px; }
  .docked.upright { width: 140px; }
  /* Big: floating over the script, where it was left (left, top and width set from the kept box). */
  .big { position: fixed; z-index: var(--z-preview); box-shadow: var(--window-shadow); }
  .upright .screen { aspect-ratio: 9 / 16; }
  .screen { position: relative; aspect-ratio: 16 / 9; display: flex; container-type: inline-size; }
  .pcard { position: relative; flex: 1; display: flex; align-items: center; justify-content: center; padding: 12px; color: var(--line-strong); font-size: var(--text-m); text-align: center; background: var(--ink); }
  .pcard.ph { background: repeating-linear-gradient(135deg, var(--ink-2) 0 10px, var(--ink-2) 10px 20px); }
  /* AS-22: the inset box, over the picture and under the tag and words; the picture fits inside it on black. */
  .inset.soon { opacity: 0; }
  .inset.clear { border: 0; background: none; } /* DR-3b: a see-through clip lies over the picture, no box, no edge */
  .inset { position: absolute; box-sizing: border-box; border: 2px solid var(--white); background: var(--black); overflow: hidden; display: flex; pointer-events: none; }
  /* AS-29: the pointed clip's box, over the pictures; dashed when it isn't on show at this moment. */
  .ring { position: absolute; box-sizing: border-box; border: 3px solid var(--accent); box-shadow: 0 0 0 2px var(--white); pointer-events: none; }
  .ring.away { border-style: dashed; }
  .inset :global(video), .inset img { width: 100%; height: 100%; object-fit: contain; }
  .tag { position: absolute; left: 8px; top: 8px; pointer-events: none; padding: 2px 6px; border-radius: var(--radius-s); background: var(--black-a60); color: var(--white); font-size: var(--text-xs); }
  /* SB-23: the caption, in the picture's lower part; at most three lines. Before the word being said is white, it is
     yellow, after it grey; with no heard times every word is white (all "said"). */
  .cap { position: absolute; left: 50%; bottom: 6%; transform: translateX(-50%); width: max-content; max-width: 88%; box-sizing: border-box; margin: 0; padding: 4px 10px; border-radius: var(--radius-m); background: var(--black-a72); color: var(--faint); font-size: clamp(10px, 2.6cqw, 28px); line-height: 1.35; transition: opacity 0.15s; text-align: center; display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; pointer-events: none; }
  .cap .said { color: var(--white); }
  /* PB-28 (issue #848, Kiva 2026-12-17: "What about just when hovering over the preview?"): the words step aside while
     the pointer is over the picture, so a clip or place can be seen and arranged; they come back when it leaves. Their
     size follows the preview's width (2.6 % of it, 10 to 28 px), smaller than the 4 % they were. */
  .screen:hover .cap { opacity: 0; }
  @media (prefers-reduced-motion: reduce) { .cap { transition: none; } }
  /* SB-26: the on-screen text as a title at the top (under the row's tag), dark on light, so it reads as the video's own words. */
  .cap.os { top: 30px; bottom: auto; max-width: 80%; background: var(--white-a92); color: var(--ink); font-weight: 600; -webkit-line-clamp: 2; line-clamp: 2; padding-bottom: 0; border-bottom: 4px solid transparent; }
  /* EQ-2: its foot is a border, not padding, so what is cut is cut at the words: a tall equation on a third line
     showed its top in the padding. */
  /* In the small preview there's room for one line of it above three of dialogue. */
  @container (max-width: 400px) { .cap.os { display: block; white-space: nowrap; text-overflow: ellipsis; } }
  .cap .lit { color: var(--lit); }
  .pbar { display: flex; align-items: center; gap: 6px; padding: 6px 8px; color: var(--line-strong); font-size: var(--text-s); font-variant-numeric: tabular-nums; }
  .pbar.move { box-sizing: border-box; height: 40px; cursor: move; touch-action: none; user-select: none; }
  /* The time never wraps: in a narrow preview it ellipsizes (a wrapped bar made the preview taller). */
  .time { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pbar :global(button) { flex: none; min-width: 32px; height: 28px; padding: 0; line-height: 1; border: 1px solid var(--muted); border-radius: var(--radius-m); background: none; color: var(--tray); font-size: var(--text-s); }
  .docked .pbar { gap: 4px; padding: 4px 6px; }
  .pbar .mute { display: inline-flex; align-items: center; justify-content: center; }
  .pbar .mute.off { border-color: var(--danger-tint); background: var(--danger-tint); color: var(--danger); }
  .pbar .pp { display: inline-flex; align-items: center; justify-content: center; }
  .docked .pbar :global(button) { min-width: 28px; height: 26px; }
  /* Big or upright, with the speaker (AU-16): narrower buttons, so the big bar's ✕ is never cut off at its 200 px
     least and the time keeps the room it had; the 140 px docked upright bar has no room for the time at all (the top
     bar's Play shows it), so it isn't drawn there. */
  .big .pbar, .upright .pbar { gap: 4px; }
  .big .pbar :global(button), .upright .pbar :global(button) { min-width: 26px; }
  .docked.upright .time { display: none; }
  /* DR-2: with the pencil the docked bar has a fifth button: the wide one shows the time without the total (the
     top bar's Play shows both; left out above, not hidden), the upright one's buttons are narrower. The menu's own button (several plugins) is
     AddMenu's, so the bar's look is put on it from here. */
  .docked.upright.pen .pbar :global(button) { min-width: 22px; }
  .pbar :global(button[aria-haspopup]) { display: inline-flex; align-items: center; justify-content: center; }
  .docked.upright .pbar { justify-content: flex-end; }
  .pbar .grip { border: 0; font-size: var(--text-l); cursor: move; }
  /* The resize corner: a 24 px target in the bottom right, drawn as two short lines. */
  .corner { position: absolute; right: 0; bottom: 0; width: 24px; height: 24px; padding: 0; border: 0; background: none; cursor: nwse-resize; touch-action: none; }
  .corner::after { content: ''; position: absolute; right: 4px; bottom: 4px; width: 10px; height: 10px; border-right: 2px solid var(--tray); border-bottom: 2px solid var(--tray); }
</style>
