<script lang="ts">
  import Icon from './Icon.svelte';
  import IcArrowRightToLine from '@lucide/svelte/icons/arrow-right-to-line';
  import IcRepeat from '@lucide/svelte/icons/repeat';
  import IcCheck from '@lucide/svelte/icons/check';
  import { secs, type ClipEnd } from '../lib/timeline';
  import { outside } from '../lib/outside';

  // A video that ends before its turn does (Kiva, 2026-12-10, option A of the mock-up): a dashed line where it ends, a
  // white box like ClipBar's ("ends · 1.5 s early") just before it, and the rest of its turn hatched, where Play and
  // the video export hold its last frame. AS-21 (Kiva's pick, both places): the box opens Hold the last frame / Repeat;
  // repeating, a ↻ mark where each round starts again, and no hatching. Read only: a picture, clicks go to the tile.
  let { end, pct, number, readOnly, onRepeat }: {
    end: ClipEnd; pct: (seconds: number) => number; number: number | undefined; readOnly: boolean; onRepeat: (repeats: boolean) => void;
  } = $props();

  const rounds = $derived.by(() => {
    const out: number[] = [];
    if (end.repeats) for (let t = end.at; t < end.end - 0.05 && out.length < 200; t += end.once) out.push(t);
    return out;
  });
  const words = $derived(end.repeats ? `repeats · ${secs(end.early)}` : `ends · ${secs(end.early)} early`);
  const label = $derived(end.repeats ? `Row ${number}’s clip repeats for the ${secs(end.early)} after it ends` : `Row ${number}’s clip ends ${secs(end.early)} before its line`);

  let open = $state(false);
  let at = $state({ left: 0, bottom: 0 });
  let button = $state<HTMLButtonElement>();
  let menu = $state<HTMLDivElement>();
  function toggle() {
    if (open) return (open = false);
    // Fixed, above the box (as ClipBar's): the tracks' box scrolls and would clip it.
    const r = button!.getBoundingClientRect();
    at = { left: Math.max(8, Math.min(r.left, innerWidth - 268)), bottom: innerHeight - r.top + 6 };
    open = true;
    queueMicrotask(() => menu?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus());
  }
  function choose(repeats: boolean) {
    open = false;
    button?.focus();
    if (repeats !== end.repeats) onRepeat(repeats);
  }
</script>

<svelte:window onresize={() => (open = false)} />

{#if end.repeats}
  {#each rounds as t (t)}<span class="round" style:left="{pct(t)}%" aria-hidden="true"><Icon of={IcRepeat} size={10} /></span>{/each}
{:else}
  <span class="held" style:left="{pct(end.at)}%" style:width="{pct(end.end - end.at)}%" aria-hidden="true"></span>
  <span class="line" style:left="{pct(end.at)}%" aria-hidden="true"></span>
{/if}
{#if readOnly}
  <span class="box" role="img" aria-label={label} style:left="{pct(end.at)}%" style:max-width="calc({pct(end.at - end.from)}% - 8px)">
    <Icon of={end.repeats ? IcRepeat : IcArrowRightToLine} size={12} /><span class="words">{words}</span>
  </span>
{:else}
  <button class="box" bind:this={button} aria-label={label} aria-haspopup="menu" aria-expanded={open} title="What the clip does once it ends"
    style:left="{pct(end.at)}%" style:max-width="calc({pct(end.at - end.from)}% - 8px)" onclick={toggle}>
    <Icon of={end.repeats ? IcRepeat : IcArrowRightToLine} size={12} /><span class="words">{words}</span>
  </button>
{/if}
{#if open}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div class="menu" role="menu" tabindex="-1" aria-label="Row {number}’s clip" bind:this={menu} {@attach outside(() => (open = false), () => button)} style:left="{at.left}px" style:bottom="{at.bottom}px"
    onkeydown={(e) => e.key === 'Escape' && ((open = false), button?.focus())}>
    <p>Row {number}’s clip ends {secs(end.early)} before its turn</p>
    {#each [false, true] as repeats (repeats)}
      <button role="menuitemradio" aria-checked={end.repeats === repeats} onclick={() => choose(repeats)}>
        <span class="tick">{#if end.repeats === repeats}<Icon of={IcCheck} />{/if}</span><Icon of={repeats ? IcRepeat : IcArrowRightToLine} size={12} />{repeats ? 'Repeat' : 'Hold the last frame'}
      </button>
    {/each}
  </div>
{/if}

<style>
  .held { position: absolute; top: 1.5px; bottom: 1.5px; border-radius: 0 var(--radius-m) var(--radius-m) 0; background: var(--clip-hatch), var(--white-a25); z-index: 2; pointer-events: none; }
  .line { position: absolute; top: -3px; bottom: -3px; width: 0; margin-left: -1px; border-left: 2px dashed var(--flag-mark); z-index: 3; pointer-events: none; }
  .round { position: absolute; top: 2px; bottom: 2px; width: 0; margin-left: -1px; border-left: 2px solid var(--white); z-index: 3; pointer-events: none; color: var(--white); }
  .round :global(svg) { position: absolute; top: 2px; left: 2px; filter: drop-shadow(0 0 1px var(--black-a45)); }
  .box { position: absolute; bottom: 8px; z-index: 3; display: flex; align-items: center; gap: 4px; height: 18px; box-sizing: border-box; padding: 0 6px; margin-left: -4px; border: 1px solid var(--line-strong); border-radius: var(--radius-s); background: var(--ground); color: var(--ink); font: inherit; font-size: var(--text-xs); line-height: 1; white-space: nowrap; overflow: hidden; transform: translateX(-100%); }
  span.box { pointer-events: none; }
  button.box { cursor: pointer; }
  button.box:hover { background: var(--accent-tint); }
  button.box:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  .words { overflow: hidden; text-overflow: ellipsis; } /* a short clip keeps the icon, the words go first */
  .menu { position: fixed; z-index: var(--z-menu); width: 260px; box-sizing: border-box; padding: 6px; border: 1px solid var(--line, var(--line-strong)); border-radius: var(--radius-l); background: var(--white); box-shadow: var(--pop-shadow); font-size: var(--text-m); }
  .menu p { margin: 2px 8px 4px; color: var(--muted); font-size: var(--text-s); }
  .menu button { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 34px; padding: 6px 8px; border: 0; border-radius: var(--radius-m); background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .menu button:hover, .menu button:focus-visible { background: var(--accent-tint); outline: none; }
  .tick { flex: none; width: 12px; color: var(--accent); font-weight: 600; }
</style>
