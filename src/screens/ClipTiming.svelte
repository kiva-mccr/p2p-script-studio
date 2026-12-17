<script lang="ts">
  import { NO_EDIT, roundSpeed, speedOf, type ClipEdit } from '../lib/clipedit';
  import { secs, type InsetClip } from '../lib/timeline';

  // A clip on top's timing (clip unification step 4, Kiva's pick 2026-12-16; the same three as a row clip's Edit
  // window, AS-20): Speed (its own length at a speed), Length (played to last exactly this long) or Fit its turn (until
  // the next clip in its place starts, else its row's end, Kiva 15:49Z). It keeps nothing: each choice goes out through
  // `onTiming`. `raw`: the video's own length, for the speed it plays at; a picture has no speed.
  type Timing = { by: 'speed'; speed: number } | { by: 'length'; seconds: number } | { by: 'fit' };
  // `held` (SW-1b): its end is stitched, so its stitches time it and these are greyed out; the speed is as it plays.
  let { clip, edit, raw, number, onTiming, held = false }: {
    clip: InsetClip; edit: ClipEdit | null; raw?: number; number: number; onTiming: (t: Timing) => void; held?: boolean;
  } = $props();

  const by = $derived(clip.turnEnd !== undefined ? 'fit' : clip.for || !clip.video ? 'length' : 'speed');
  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
  // As it plays (lib/stitched.ts `topEdit`): a fitted stitch fits it, an end stitch keeping its speed drops its own fit.
  const fit = $derived(clip.held && (held || clip.held.pace !== 1) ? clip.held.pace !== 1 : !!edit?.fit);
  const speed = $derived(raw ? roundSpeed(speedOf({ ...(edit ?? NO_EDIT), fit, slot: clip.seconds + clip.cut }, raw)) : edit?.speed ?? 1);
  const speeds = $derived(SPEEDS.includes(speed) ? SPEEDS : [...SPEEDS, speed].sort((a, b) => a - b));
  const ends = $derived(clip.turnBy === 'row' ? `at row ${number}’s end` : clip.turnBy === 'next' ? 'where the next clip in its place starts' : 'at the script’s end');
  const note = $derived(held ? `Its end is stitched: ${secs(clip.seconds)}${clip.video ? ` at ${speed}×` : ''}` : by === 'fit' ? `Ends ${ends}: ${secs(clip.seconds)}${clip.video ? ` at ${speed}×` : ''}`
    : by === 'length' ? `Lasts exactly this long${clip.video ? ` (${speed}×)` : ''}` : `Its own length at this speed: ${secs(clip.seconds)}`);
  const seconds = (e: Event) => Number((e.currentTarget as HTMLInputElement).value);
</script>

<span class="timing">
  <fieldset class="segs" aria-label="Timing" disabled={held}>
    <button aria-pressed={by === 'speed'} class:on={by === 'speed'} disabled={!clip.video} title={clip.video ? undefined : 'A picture has no speed'} onclick={() => onTiming({ by: 'speed', speed: by === 'speed' ? speed : 1 })}>Speed</button>
    <button aria-pressed={by === 'length'} class:on={by === 'length'} onclick={() => onTiming({ by: 'length', seconds: Math.round(clip.seconds * 10) / 10 })}>Length</button>
    <button aria-pressed={by === 'fit'} class:on={by === 'fit'} onclick={() => onTiming({ by: 'fit' })}>Fit its turn</button>
  </fieldset>
  {#if held}<!-- its stitches time it -->{:else if by === 'speed' && clip.video}
    <select aria-label="Speed" value={speed} onchange={(e) => onTiming({ by: 'speed', speed: Number(e.currentTarget.value) })}>
      {#each speeds as s (s)}<option value={s}>{s}×</option>{/each}
    </select>
  {:else if by === 'length'}
    <label><input type="number" min="0.1" step="0.1" value={Math.round(clip.seconds * 10) / 10} aria-label="Length in seconds"
      onchange={(e) => seconds(e) > 0 && onTiming({ by: 'length', seconds: Math.round(seconds(e) * 10) / 10 })} />s</label>
  {/if}
  <span class="note" title={note}>{note}</span>
</span>

<style>
  .timing { display: inline-flex; align-items: center; gap: 6px; font-size: var(--text-s); min-width: 0; }
  .segs { margin: 0; padding: 0; min-width: 0; display: inline-flex; overflow: hidden; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); }
  .segs button { height: 26px; padding: 0 9px; border: 0; background: none; font-size: var(--text-s); font-weight: 500; }
  .segs button.on { background: var(--accent); color: var(--on-dark); }
  .segs button:disabled { opacity: 0.45; cursor: default; }
  select { height: 28px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); font: inherit; }
  input { width: 56px; height: 26px; padding: 0 4px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; }
  label { display: inline-flex; align-items: center; gap: 2px; }
  .note { max-width: 280px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); }
</style>
