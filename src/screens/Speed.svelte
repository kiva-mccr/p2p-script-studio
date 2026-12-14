<script lang="ts">
  import { placeOf, playback, rateText, readRate, release, setRate, STOPS, stopAt } from '../lib/speed.svelte';

  // Playback speed (AU-15, mock-up agreed by the user): a slider with a stop at each of STOPS, and the value, which a
  // double-click turns into a box to type any speed from `min` to `max` (0.25 to 4, unless a clip's own). onNotice says why a typed speed wasn't taken.
  // rate and onRate (AS-5): a speed of its own, such as one video's edit, instead of the script's playback speed.
  let { onNotice, rate, onRate, label = 'Playback speed', named = true, min, max }: { onNotice: (message: string) => void; rate?: number; onRate?: (rate: number) => void; label?: string; named?: boolean; min?: number; max?: number } = $props();
  const current = $derived(rate ?? playback.rate);
  const change = (r: number, holding = false) => (onRate ? onRate(r) : setRate(r, holding));

  let held = false; // the slider is being dragged: the top bar's badge waits for the release
  let editing = $state(false);

  // The thumb is put on the stop at once (issue #422): left where the mouse is, it followed the mouse between stops
  // and jumped to one only when the speed changed, so a drag jittered.
  function slide(e: Event & { currentTarget: HTMLInputElement }) {
    const rate = stopAt(Number(e.currentTarget.value));
    e.currentTarget.value = String(placeOf(rate));
    change(rate, held);
  }
  function letGo() {
    if (!held) return;
    held = false;
    if (!onRate) release();
  }
  // Enter, Tab or a click away keeps what was typed; Esc keeps the speed as it was.
  function done(input: HTMLInputElement, keepIt: boolean) {
    if (!editing) return;
    editing = false;
    if (!keepIt) return;
    const got = readRate(input.value, min, max);
    if (typeof got === 'number') change(got);
    else onNotice(got);
  }
  function keys(e: KeyboardEvent & { currentTarget: HTMLInputElement }) {
    if (e.key === 'Enter') done(e.currentTarget, true);
    else if (e.key === 'Escape') done(e.currentTarget, false);
  }
  const focus = (node: HTMLInputElement) => (node.focus(), node.select());
</script>

<span class="speed">
  <label class="slider">
    {#if named}<span>Speed</span>{/if}
    <span class="track">
      <input type="range" aria-label={named ? undefined : label} min="0" max={STOPS.length - 1} step="any" value={placeOf(current)} aria-valuetext={rateText(current)}
        oninput={slide} onpointerdown={() => (held = true)} onpointerup={letGo} onchange={letGo} onblur={letGo} />
      {#each STOPS as stop, i (stop)}
        <span class="tick" class:at={stop === current} style:left="calc(7px + (100% - 14px) * {i / (STOPS.length - 1)})" aria-hidden="true">{String(stop).replace(/^0/, '')}</span>
      {/each}
    </span>
  </label>
  {#if editing}
    <input class="value" aria-label={label} value={rateText(current).slice(0, -1)} use:focus onkeydown={keys} onblur={(e) => done(e.currentTarget, true)} />
  {:else}
    <button class="value" class:off={current !== 1} title="Double-click to type a speed" aria-label="{label} {rateText(current)}, double-click to type one"
      ondblclick={() => (editing = true)}>{rateText(current)}</button>
  {/if}
</span>

<style>
  .speed { display: inline-flex; align-items: center; gap: 6px; font-size: var(--text-m); color: var(--muted); }
  .slider { display: inline-flex; align-items: center; gap: 8px; }
  .track { position: relative; display: block; width: 200px; padding-bottom: 14px; margin-top: 14px; }
  .track input { display: block; width: 100%; margin: 0; accent-color: var(--accent); }
  .tick { position: absolute; top: 18px; transform: translateX(-50%); font-size: var(--text-xs); font-variant-numeric: tabular-nums; color: var(--muted); pointer-events: none; }
  .tick.at { color: var(--accent); font-weight: 600; }
  /* Always two places and even-width digits (the user's pick A): the value never changes width. */
  .value { box-sizing: border-box; width: 60px; height: 30px; padding: 0 6px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white);
    font: inherit; font-size: var(--text-l); font-weight: 600; font-variant-numeric: tabular-nums; text-align: left; color: var(--muted); cursor: text; }
  .value.off { color: var(--accent); }
  /* A clip's speed past 99.99× (Kiva: "uncap the speed") widens the value rather than spill out of it. */
  button.value { width: auto; min-width: 60px; }
  input.value { border-color: var(--accent); color: var(--ink); }
</style>
