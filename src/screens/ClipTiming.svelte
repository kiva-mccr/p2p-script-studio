<script lang="ts">
  import { roundSpeed, speedOf, NO_EDIT, type ClipEdit } from '../lib/clipedit';
  import { END_WAYS, endWay, MORE_SPEEDS, QUICK_SPEEDS, type EndWay } from '../lib/readymade';
  import { strained } from '../lib/stitch';
  import { endHeld } from '../lib/stitched';
  import { anchorText, type Side } from '../lib/stitchspots';
  import { secs, type InsetClip } from '../lib/timeline';
  import RunOn from './RunOn.svelte';

  // A clip on top's timing as one list (SW-2, Kiva's go 2026-12-18 15:05Z, mock-up FPe3m7qF8nQ27iANwCNP7L): Its start
  // (With its row, After the clip running on, plus a delay, or Stitch to…) and Its end (the ready-mades, today's
  // switches by today's names, or Stitch to…). It keeps nothing: every choice goes out through a handler, and each
  // ready-made writes today's words (lib/readymade.ts). See ClipTiming.md.
  let { clip, edit, raw, number, runOn, numbers, picking = $bindable(null), onEnd, onDelay, onOver, onStops, onLetGo, onFits, onGap }: {
    clip: InsetClip; edit: ClipEdit | null; raw?: number; number: number; runOn: boolean; numbers: Map<string, number>;
    picking?: { key: string; side: Side } | null; onEnd: (way: Exclude<EndWay, 'stitch'>, o?: { seconds?: number; speed?: number }) => void;
    onDelay: (from: number) => void; onOver: (over: boolean) => void; onStops: (stops: boolean) => void;
    onLetGo: (side: Side) => void; onFits: (fits: boolean) => void; onGap: (side: Side, by: number) => void;
  } = $props();

  const key = $derived(`${clip.id}/${clip.n}`);
  const h = $derived(clip.held);
  const way = $derived(endWay(clip));
  const startSewn = $derived(!!clip.stitch?.from);
  // As it plays (lib/stitched.ts `topEdit`): a fitted stitch fits it, an end stitch keeping its speed drops its own fit.
  const fit = $derived(h && (endHeld(clip) || h.pace !== 1) ? h.pace !== 1 : !!edit?.fit);
  const speed = $derived(raw ? roundSpeed(speedOf({ ...(edit ?? NO_EDIT), fit, slot: clip.seconds + clip.cut }, raw)) : edit?.speed ?? 1);
  const more = $derived(MORE_SPEEDS.includes(speed) ? MORE_SPEEDS : [...MORE_SPEEDS, speed].sort((a, b) => a - b));
  const ends = $derived(clip.turnBy === 'row' ? `at row ${number}’s end` : clip.turnBy === 'next' ? 'where the next clip in its place starts' : 'at the script’s end');
  const note = $derived(way === 'own' ? `${secs(clip.seconds)}${clip.past > 0.05 ? `, running on ${secs(clip.past)} past row ${number}’s end` : ''}`
    : way === 'stops' ? (clip.cut > 0.05 ? `Shows ${secs(clip.seconds)}, its last ${secs(clip.cut)} cut at row ${number}’s end` : `${secs(clip.seconds)}, over before row ${number} ends`)
    : way === 'fit' ? `Ends ${ends}: ${secs(clip.seconds)}${clip.video ? ` at ${speed}×` : ''}`
    : way === 'exact' ? (clip.video ? `s, at ${speed}× to last exactly this long` : 's on screen') : '');
  // A stitch's trouble, its gap (SW-4: typed seconds, before or after what it holds on to, before until set otherwise).
  function trouble(side: Side): string {
    if (!h) return '';
    if (h.lost.includes(side)) return 'Found nothing to hold on to: it stays where it was';
    if (h.looped.includes(side)) return 'Leads back to itself: left out';
    return side === 'end' && h.back ? 'Comes before its start: left out' : '';
  }
  const pace = $derived(h?.pace ?? 1);
  const fits = $derived(!!clip.stitch?.fits);
  let after = $state<Record<Side, boolean>>({ start: false, end: false });
  const isAfter = (side: Side, by?: number) => (by ? by > 0 : after[side]);
  function typedGap(side: Side, e: Event, by?: number) {
    const v = Math.max(0, Number((e.currentTarget as HTMLInputElement).value) || 0);
    onGap(side, isAfter(side, by) ? v : -v);
  }
  function flip(side: Side, by?: number) {
    after[side] = !isAfter(side, by);
    if (by) onGap(side, -by);
  }
  const isPicking = (side: Side) => picking?.key === key && picking.side === side;
  const toggle = (side: Side) => (picking = isPicking(side) ? null : { key, side });
  const typed = (e: Event) => Number((e.currentTarget as HTMLInputElement).value);
  // A ready-made picked: Exactly… starts from the length it plays now.
  const choose = (w: Exclude<EndWay, 'stitch'>) => { picking = null; if (w !== way) onEnd(w, w === 'exact' ? { seconds: way === 'stitch' ? clip.seconds + clip.cut : clip.for ?? clip.seconds + clip.cut } : {}); };
  const startOn = (over: boolean) => { picking = null; if (startSewn) onLetGo('start'); else if (runOn && over !== !!clip.over) onOver(over); };
</script>

{#snippet sew(side: Side, words: string)}
  {@const a = clip.stitch?.[side === 'start' ? 'from' : 'to']}
  <button class="chip stitch" class:on={!!a || isPicking(side)} aria-pressed={isPicking(side)} title="Click, then click what it holds on to on the timeline" onclick={() => toggle(side)}>
    {#if isPicking(side)}Click a word…{:else if a}On <span data-hide>{anchorText(a, numbers)}</span>{:else}Stitch to…{/if}
  </button>
  {#if a}
    <span class="gap" title="A gap between this end and what it holds on to">
      <input type="number" min="0" step="0.1" value={Math.abs(a.by ?? 0)} aria-label="{words}: gap in seconds" onchange={(e) => typedGap(side, e, a.by)} />s
      <button class="link" aria-label="{words}: gap {isAfter(side, a.by) ? 'after' : 'before'}, click to switch" onclick={() => flip(side, a.by)}>{isAfter(side, a.by) ? 'after' : 'before'}</button>
    </span>
    <button class="link small" onclick={() => onLetGo(side)}>Let go</button>
  {/if}
  {#if trouble(side)}<span class="bad">{trouble(side)}</span>{/if}
{/snippet}

<div class="timing" role="group" aria-label="Timing">
  <span class="head">Timing</span>
  <div class="line" role="group" aria-label="Its start">
    <span class="label">Its start</span>
    <button class="chip" class:on={!startSewn && (clip.over || !runOn)} aria-pressed={!startSewn && (!!clip.over || !runOn)} onclick={() => startOn(true)}>With its row</button>
    {#if runOn}<button class="chip" class:on={!startSewn && !clip.over} aria-pressed={!startSewn && !clip.over} title="Waits for the clip running on under its row to end" onclick={() => startOn(false)}>After the clip running on</button>{/if}
    {#if !startSewn}
      <label class="muted">+ <input class="num" type="number" min="0" step="0.1" aria-label="Delay in seconds" value={clip.from}
        onchange={(e) => { const v = typed(e); if (Number.isFinite(v) && v >= 0) onDelay(Math.round(v * 10) / 10); }} /> s</label>
    {/if}
    {@render sew('start', 'Its start')}
  </div>
  <div class="line" role="group" aria-label="Its end">
    <span class="label">Its end</span>
    {#each END_WAYS as [w, name] (w)}
      <button class="chip" class:on={way === w && !isPicking('end')} aria-pressed={way === w} onclick={() => choose(w)}>{name}</button>
    {/each}
    {@render sew('end', 'Its end')}
  </div>
  {#if way === 'own' || (way === 'stops' && !clip.for)}
    <div class="sub">
      {#if clip.video}
        <span class="segs" role="group" aria-label="Speed">
          {#each QUICK_SPEEDS as s (s)}<button class:on={speed === s} aria-pressed={speed === s} onclick={() => onEnd(way === 'stops' ? 'stops' : 'own', { speed: s })}>{s}×</button>{/each}
        </span>
        <select aria-label="Other speed" value={speed} onchange={(e) => onEnd(way === 'stops' ? 'stops' : 'own', { speed: Number(e.currentTarget.value) })}>
          {#each more as s (s)}<option value={s}>{s}×</option>{/each}
        </select>
      {/if}
      <span class="note">{note}</span>
    </div>
  {:else if way === 'exact' || way === 'stops'}
    <div class="sub">
      <input class="num" type="number" min="0.1" step="0.1" value={Math.round((clip.for ?? clip.seconds) * 10) / 10} aria-label="Length in seconds"
        onchange={(e) => typed(e) > 0 && onEnd(way === 'stops' ? 'stops' : 'exact', { seconds: typed(e) })} />
      <span class="note">{way === 'stops' ? `s, ${note}` : note}</span>
    </div>
  {:else if way === 'fit'}
    <div class="sub">
      <span class="note">{note}</span>
      {#if clip.past > 0.05 || clip.stops}<RunOn value={clip.stops ? 'stops' : 'runs'} ways={['runs', 'stops']} onChoose={(w) => onStops(w === 'stops')} />{/if}
    </div>
  {:else if clip.video}
    <div class="sub">
      <span class="muted">In between it</span>
      <span class="segs" role="group" aria-label="Between its stitches">
        <button class:on={!fits} aria-pressed={!fits} onclick={() => fits && onFits(false)}>Keeps its speed</button>
        <button class:on={fits} aria-pressed={fits} onclick={() => !fits && onFits(true)}>Fits: faster or slower</button>
      </span>
      <span class="speed" class:slow={pace < 0.95} class:fast={pace > 1.05} class:bad={strained(pace)}>plays at {pace.toFixed(2)}×{pace < 0.95 ? ', slower' : pace > 1.05 ? ', faster' : ''}{strained(pace) ? ': far from its own speed' : ''}</span>
    </div>
  {/if}
  {#if (clip.beyond ?? 0) > 0.05}<span class="bad">A stitch carries it {secs(clip.beyond!)} past the script’s end</span>{/if}
  <span class="help">{picking?.key === key ? 'Now click a word, a row’s edge or another clip’s end on the timeline. Esc stops.'
    : 'Pick a ready-made, or Stitch to… a word, a row’s edge or another clip’s end: a stitched end follows it when the script changes.'}</span>
</div>

<style>
  .timing { display: flex; flex-direction: column; gap: 8px; padding-top: 8px; border-top: 1px solid var(--line); font-size: var(--text-s); }
  .head { font-size: var(--text-xs); font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.05em; }
  .line, .sub { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .sub { padding-left: 76px; }
  .label { flex: none; width: 70px; color: var(--muted); }
  .muted { color: var(--muted); }
  /* Chips as the mock-up: purple when on, and the purple outline for Stitch to…. */
  .chip { flex: none; height: 28px; padding: 0 11px; border: 1px solid var(--line-strong); border-radius: var(--pill); background: var(--white); font-size: var(--text-s); }
  .chip.on { border-color: var(--stitch); background: var(--stitch); color: var(--on-dark); font-weight: 600; }
  .chip.stitch:not(.on) { border-color: var(--stitch); color: var(--stitch-dark); }
  .num { width: 56px; height: 26px; padding: 0 4px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; }
  label { display: inline-flex; align-items: center; gap: 3px; }
  .gap { display: inline-flex; align-items: center; gap: 3px; color: var(--muted); }
  .gap input { width: 48px; height: 24px; padding: 0 4px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; }
  .link { min-height: 0; padding: 0; font-size: var(--text-s); }
  .segs { display: inline-flex; overflow: hidden; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); }
  .segs button { height: 26px; padding: 0 9px; border: 0; background: none; font-size: var(--text-s); font-weight: 500; }
  .segs button.on { background: var(--stitch); color: var(--on-dark); }
  select { height: 28px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); font: inherit; }
  .note { color: var(--muted); }
  .speed { font-weight: 600; }
  .speed.slow { color: var(--accent-dark); }
  .speed.fast { color: var(--flag); }
  .bad { color: var(--danger); font-weight: 600; }
  .help { color: var(--muted); }
</style>
