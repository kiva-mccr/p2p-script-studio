<script lang="ts">
  import { strained } from '../lib/stitch';
  import { endHeld } from '../lib/stitched';
  import { anchorText, type Side } from '../lib/stitchspots';
  import { secs, type InsetClip } from '../lib/timeline';

  // A clip on top's stitches in its panel (SW-1b, mock-up 4XF5PS6JqYzjVucGLGH5ek): what each end holds on to (a button
  // that starts picking a new one on the timeline, shared with the end handles through `picking`), Let go, keeping its
  // speed or fitting between them, and what is wrong: a stitch that lost what it held, a loop, an end before its
  // start, a pace far from its own, a clip carried past the script's end. See ClipStitches.md.
  let { clip, numbers, picking = $bindable(null), onLetGo, onFits, onGap }: {
    clip: InsetClip; numbers: Map<string, number>; picking?: { key: string; side: Side } | null; onLetGo: (side: Side) => void; onFits: (fits: boolean) => void;
    onGap: (side: Side, by: number) => void;
  } = $props();

  const key = $derived(`${clip.id}/${clip.n}`);
  const SIDES = [['start', 'from', 'Its start on', 'its own time'], ['end', 'to', 'Its end on', 'its own length']] as const;
  const h = $derived(clip.held);
  function trouble(side: Side): string {
    if (!h) return '';
    if (h.lost.includes(side)) return 'Found nothing to hold on to: it stays where it was';
    if (h.looped.includes(side)) return 'Leads back to itself: left out';
    return side === 'end' && h.back ? 'Comes before its start: left out' : '';
  }
  const pace = $derived(h?.pace ?? 1);
  const fits = $derived(!!clip.stitch?.fits);
  const speed = $derived(`plays at ${pace.toFixed(2)}×${pace < 0.95 ? ', slower' : pace > 1.05 ? ', faster' : ''}`);
  // A gap on a stitched end (SW-4): typed seconds, before or after what it holds on to (before until set otherwise).
  let after = $state<Record<Side, boolean>>({ start: false, end: false });
  const gapOf = (by?: number) => Math.abs(by ?? 0);
  const isAfter = (side: Side, by?: number) => (by ? by > 0 : after[side]);
  function typedGap(side: Side, e: Event, by?: number) {
    const v = Math.max(0, Number((e.currentTarget as HTMLInputElement).value) || 0);
    onGap(side, isAfter(side, by) ? v : -v);
  }
  function flip(side: Side, by?: number) {
    after[side] = !isAfter(side, by);
    if (by) onGap(side, -by);
  }
  const toggle = (side: Side) => (picking = picking?.key === key && picking.side === side ? null : { key, side });
</script>

<div class="stitches" role="group" aria-label="Stitches">
  <span class="head">Stitches</span>
  {#each SIDES as [side, k, words, none] (side)}
    {@const a = clip.stitch?.[k]}
    <span class="side">
      <span class="muted">{words}</span>
      <button class="pick" class:on={picking?.key === key && picking.side === side} class:sewn={!!a} aria-pressed={picking?.key === key && picking.side === side}
        title="Click, then click what it holds on to on the timeline" onclick={() => toggle(side)}><span data-hide>{a ? anchorText(a, numbers) : none}</span></button>
      {#if a}
        <span class="gap" title="A gap between this end and what it holds on to">
          <input type="number" min="0" step="0.1" value={gapOf(a.by)} aria-label="{words}: gap in seconds" onchange={(e) => typedGap(side, e, a.by)} />s
          <button class="link" aria-label="{words}: gap {isAfter(side, a.by) ? 'after' : 'before'}, click to switch" onclick={() => flip(side, a.by)}>{isAfter(side, a.by) ? 'after' : 'before'}</button>
        </span>
        <button class="link letgo" onclick={() => onLetGo(side)}>Let go</button>
      {/if}
      {#if trouble(side)}<span class="bad">{trouble(side)}</span>{/if}
    </span>
  {/each}
  {#if clip.video && clip.stitch}
    <span class="segs" role="group" aria-label="Between its stitches">
      <button class:on={!fits} aria-pressed={!fits} onclick={() => fits && onFits(false)}>Keeps its speed</button>
      <button class:on={fits} aria-pressed={fits} onclick={() => !fits && onFits(true)}>Fits</button>
    </span>
    <span class="speed" class:slow={pace < 0.95} class:fast={pace > 1.05} class:bad={strained(pace)}>{speed}{strained(pace) ? ': far from its own speed' : ''}</span>
  {/if}
  {#if (clip.beyond ?? 0) > 0.05}<span class="bad">A stitch carries it {secs(clip.beyond!)} past the script’s end</span>{/if}
  <span class="help">{picking?.key === key ? 'Now click a word, a row’s edge or another clip’s end on the timeline. Esc stops.'
    : 'A stitched end follows what it holds on to when the script changes. Word times are a guess until the row is recorded.'}{endHeld(clip) ? ' Its length is its stitches’ now.' : ''}</span>
</div>

<style>
  .stitches { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; padding-top: 8px; border-top: 1px solid var(--line); font-size: var(--text-s); }
  .head { font-size: var(--text-xs); font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.05em; }
  .side { display: inline-flex; align-items: center; gap: 6px; }
  .muted { color: var(--muted); }
  .pick { flex: none; min-width: 120px; height: 28px; padding: 0 8px; border: 1px solid var(--stitch); border-radius: var(--radius-m); background: var(--white); color: var(--stitch-dark); font: inherit; text-align: left; }
  .pick.sewn { font-weight: 600; }
  .pick.on { background: var(--stitch); color: var(--on-dark); }
  .gap { display: inline-flex; align-items: center; gap: 3px; color: var(--muted); }
  .gap input { width: 48px; height: 24px; padding: 0 4px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; }
  .gap .link { min-height: 0; padding: 0; font-size: var(--text-s); }
  .letgo { flex: none; min-height: 0; padding: 0; font-size: var(--text-s); }
  .segs { display: inline-flex; overflow: hidden; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); }
  .segs button { height: 26px; padding: 0 9px; border: 0; background: none; font-size: var(--text-s); font-weight: 500; }
  .segs button.on { background: var(--stitch); color: var(--on-dark); }
  .speed { font-weight: 600; }
  .speed.slow { color: var(--accent-dark); }
  .speed.fast { color: var(--flag); }
  .bad { color: var(--danger); font-weight: 600; }
  .help { flex-basis: 100%; color: var(--muted); }
</style>
