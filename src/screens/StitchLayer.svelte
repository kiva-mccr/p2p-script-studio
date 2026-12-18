<script lang="ts">
  import IcTriangleAlert from '@lucide/svelte/icons/triangle-alert';
  import type { Anchor } from '../lib/stitch';
  import Icon from './Icon.svelte';
  import { endHeld } from '../lib/stitched';
  import type { Side, Spot } from '../lib/stitchspots';
  import { secs, type InsetClip } from '../lib/timeline';

  // The stitches drawn over the open stack (SW-1b, InsetStack.svelte; mock-up 4XF5PS6JqYzjVucGLGH5ek): a thread from
  // each stitched end down its cut to what it holds on to (faint, bold for the picked clip; SW-2: a ready-made end too), the spots an end can hold
  // on to while one is being picked or dragged (each row's edges, the words said), a red note where a stitch carries a
  // clip past the script's end, and the ring at the pointer while an end is dragged off its line. See StitchLayer.md.
  let { insets, spots, lit, picked, pct, topOf, lane, room, ring, hint, onSpot }: {
    insets: InsetClip[]; spots: Spot[]; lit: boolean; picked: string; pct: (s: number) => number; topOf: (c: InsetClip) => number;
    lane: number; room: number; ring: { t: number; y: number; dy: number } | null; hint: { name: string; side: Side } | null; onSpot: (s: Spot) => void;
  } = $props();

  const WORDS = $derived(lane - 22), MID = 12; // the words’ band on the tiles; a line’s middle, from its top
  const keyOf = (c: InsetClip) => `${c.id}/${c.n}`;
  // Where a stitch's thread ends: a word on the words' band, a row's edge on the tiles' top, a clip on its line.
  function yOf(c: InsetClip, a: Anchor): number {
    if (a.kind === 'word') return WORDS + 10;
    if (a.kind !== 'clip') return 0;
    const o = insets.find((x) => x.path === a.path && x !== c);
    return o ? topOf(o) + MID : lane / 2;
  }
  type Thread = { key: string; x: number; y1: number; y2: number; bold: boolean; lost: boolean; ready?: string };
  // SW-2: a ready-made end drawn as a stitch: Stop (when it cuts the clip) down to its row's end, Fit its turn to its
  // row's end or, on its own line, the next clip in its place.
  function ready(c: InsetClip, y1: number, bold: boolean): Thread[] {
    if (c.stitch?.to) return []; // a stitched end draws its own thread (red where it found nothing)
    const x = c.start + c.seconds, key = `${keyOf(c)} ready`;
    if (c.turnEnd !== undefined && (c.turnBy === 'row' || c.turnBy === 'next')) return [{ key, x, y1, y2: c.turnBy === 'row' ? 0 : y1, bold, lost: false, ready: 'fit' }];
    return c.stops && c.cut > 0.05 ? [{ key, x, y1, y2: 0, bold, lost: false, ready: 'stops' }] : [];
  }
  const threads = $derived(insets.flatMap((c): Thread[] => {
    const h = c.held, y1 = topOf(c) + MID, bold = picked === keyOf(c);
    if (!h || !c.stitch) return ready(c, y1, bold);
    const out: Thread[] = ready(c, y1, bold);
    for (const [side, a] of [['start', c.stitch.from], ['end', c.stitch.to]] as [Side, Anchor | undefined][]) {
      if (!a) continue;
      const lost = h.lost.includes(side) || h.looped.includes(side) || (side === 'end' && h.back);
      if (side === 'end' && !lost && !endHeld(c)) continue;
      const x = side === 'start' ? c.start : c.start + c.seconds;
      out.push({ key: `${keyOf(c)} ${side}`, x, y1, y2: lost ? y1 : yOf(c, a), bold, lost });
    }
    return out;
  }));
</script>

{#each threads as t (t.key)}
  <span class="thread" class:bold={t.bold} style:left="{pct(t.x)}%" style:top="{Math.min(t.y1, t.y2)}px" style:height="{Math.abs(t.y2 - t.y1)}px"></span>
  <span class="knot" class:lost={t.lost} class:bold={t.bold} data-ready={t.ready} style:left="{pct(t.x)}%" style:top="{t.y2}px" title={t.lost ? 'This stitch found nothing to hold on to: the clip stays where it was' : undefined}></span>
{/each}
{#each insets.filter((c) => (c.beyond ?? 0) > 0.05) as c (keyOf(c))}
  <span class="beyond" style:right="0" style:top="{topOf(c) + 25}px"><Icon of={IcTriangleAlert} size={12} /> <span data-hide>{c.path.split('/').at(-1)}</span> runs {secs(c.beyond!)} past the end</span>
{/each}
{#if lit}
  {#each spots as s (s.id)}
    {#if s.kind !== 'word'}
      <button class="spot edge" class:half={s.kind === 'part'} data-spot={s.id} style:left="{pct(s.t)}%" aria-label="Stitch to: {s.text}" title={s.text} onclick={() => onSpot(s)}></button>
    {:else}
      <button class="spot word" data-spot={s.id} style:left="{pct(s.t)}%" style:top="{WORDS}px" aria-label="Stitch to the word {s.text}" onclick={() => onSpot(s)}><span data-hide>{s.text}</span></button>
    {/if}
  {/each}
{/if}
{#if ring && Math.abs(ring.dy) > MID + 4}
  {@const y = Math.max(-room + 8, Math.min(lane - 8, ring.y + ring.dy))}
  <span class="drawn" style:left="{pct(ring.t)}%" style:top="{Math.min(ring.y, y)}px" style:height="{Math.abs(y - ring.y)}px"></span>
  <span class="ring" style:left="{pct(ring.t)}%" style:top="{y}px"></span>
{/if}
{#if hint}<span class="hint" style:top="{-room + 4}px">Click what <span data-hide>{hint.name}</span>’s {hint.side} holds on to: a word, a row’s edge or another clip’s end. Esc stops.</span>{/if}

<style>
  /* Threads ease only when a stitch moves them (a re-timed clip, an end locking on), each by its own key. */
  .thread { position: absolute; width: 0; margin-left: -1px; border-left: 2px dashed color-mix(in srgb, var(--stitch) 45%, transparent); pointer-events: none; z-index: 3; transition: left 0.12s ease-out, top 0.12s ease-out, height 0.12s ease-out; }
  .thread.bold { border-left-color: var(--stitch); }
  .knot { position: absolute; width: 8px; height: 8px; margin: -4px 0 0 -4px; box-sizing: border-box; border-radius: var(--round); border: 1.5px solid var(--white); background: color-mix(in srgb, var(--stitch) 55%, transparent); pointer-events: none; z-index: 4; transition: left 0.12s ease-out, top 0.12s ease-out; }
  .knot.bold { background: var(--stitch); }
  .knot.lost { background: var(--danger); width: 10px; height: 10px; margin: -5px 0 0 -5px; pointer-events: auto; }
  .beyond { position: absolute; padding: 0 4px; border-radius: var(--radius-s); background: var(--white); color: var(--danger); font-size: var(--text-xs); font-weight: 600; white-space: nowrap; pointer-events: none; z-index: 6; }
  .spot { position: absolute; padding: 0; cursor: pointer; z-index: 6; }
  .spot.edge { top: -6px; width: 11px; height: 11px; margin-left: -5px; box-sizing: border-box; border: 1.5px solid var(--stitch); border-radius: var(--radius-s); background: var(--stitch-tint); transform: rotate(45deg); }
  .spot.edge.half { border-radius: var(--round); transform: none; }
  .spot.word { height: 20px; padding: 0 3px 0 2px; border: 0; border-left: 1.5px solid var(--stitch); border-radius: 0 var(--radius-s) var(--radius-s) 0; background: var(--stitch-tint); color: var(--stitch-dark); font-size: var(--text-xs); line-height: 20px; white-space: nowrap; }
  .spot:hover, .spot:focus-visible { background: var(--stitch); color: var(--on-dark); }
  .drawn { position: absolute; width: 0; margin-left: -1px; border-left: 2px dotted var(--stitch); pointer-events: none; z-index: 6; }
  .ring { position: absolute; width: 14px; height: 14px; margin: -7px 0 0 -7px; box-sizing: border-box; border: 2px solid var(--stitch); border-radius: var(--round); background: var(--white); pointer-events: none; z-index: 6; }
  .hint { position: absolute; left: 50%; transform: translateX(-50%); max-width: 60%; overflow: hidden; text-overflow: ellipsis; padding: 2px 8px; border-radius: var(--radius-m); background: var(--stitch-tint); color: var(--stitch-dark); font-size: var(--text-xs); white-space: nowrap; pointer-events: none; z-index: 6; }
  @media (prefers-reduced-motion: reduce) {
    .thread, .knot { transition: none; }
  }
</style>
