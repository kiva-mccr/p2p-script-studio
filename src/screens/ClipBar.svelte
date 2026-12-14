<script lang="ts">
  import { secs, type Clip, type ClipBar } from '../lib/timeline';
  import { outside } from '../lib/outside';

  // A row's clip longer than the row, drawn on the video's own tile (SB-21, the user's mock-up): its ▶ grows into a
  // see-through dark bar to where the clip ends, finished by a white box with an icon and a word for what it does.
  // Running on, a faded, hatched tail of the video lies over the start of what follows, joined to the tile in one
  // outline (SB-29); stopping, a red dashed cut at the row's end. A click on the bar opens the three choices there (also in the row's panel). Read only: no menu.
  let { bar, pct, still, on, number, readOnly, onChoose }: {
    bar: ClipBar; pct: (seconds: number) => number; still: string | undefined; on: boolean; number: number | undefined;
    readOnly: boolean; onChoose: (clip: Clip) => void;
  } = $props();

  const WORD: Record<Clip, string> = { runs: 'under next', waits: 'waits', stops: 'cut' };
  const NAME: Record<Clip, string> = { runs: 'Run on under the next row', waits: 'The row waits for it', stops: 'Stop at the row’s end' };
  // Running on with nothing after it, the clip plays out at the end like a wait: it says so.
  const word = $derived(bar.how === 'waits' && bar.choice === 'runs' ? 'plays on' : WORD[bar.how]);
  const label = $derived(`Row ${number}’s clip: ${word}, ${secs(bar.over)} past the row`);

  let open = $state(false);
  let at = $state({ left: 0, bottom: 0 });
  let button = $state<HTMLButtonElement>();
  let menu = $state<HTMLDivElement>();
  function toggle() {
    if (open) return (open = false);
    // Fixed, above the bar: the tracks' box scrolls and would clip it, and the drawer sits at the screen's bottom.
    const r = button!.getBoundingClientRect();
    at = { left: Math.max(8, Math.min(r.left, innerWidth - 268)), bottom: innerHeight - r.top + 6 };
    open = true;
    queueMicrotask(() => menu?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus());
  }
  function choose(clip: Clip) {
    open = false;
    button?.focus();
    if (clip !== bar.choice) onChoose(clip);
  }
</script>

<svelte:window onresize={() => (open = false)} />

{#snippet icon(how: Clip)}
  <svg viewBox="0 0 14 14" aria-hidden="true">
    {#if how === 'runs'}<path d="M2 2v4a3 3 0 0 0 3 3h7M9.5 6.5L12 9l-2.5 2.5" />
    {:else if how === 'waits'}<path d="M3.5 1.5h7M3.5 12.5h7M4.5 1.5c0 3 5 3.5 5 5.5s-5 2.5-5 5.5M9.5 1.5c0 3-5 3.5-5 5.5s5 2.5 5 5.5" />
    {:else}<circle cx="3.5" cy="3.5" r="2" /><circle cx="3.5" cy="10.5" r="2" /><path d="M5.2 4.6L12.5 10.5M5.2 9.4L12.5 3.5" />{/if}
  </svg>
{/snippet}

{#if bar.under > 0}
  <!-- SB-29: the tail starts a few pixels back on the clip's own tile (never before the clip), so no seam splits them, and one outline holds both. -->
  <span class="tail" style:left="max(calc({pct(bar.from)}% + 1px), calc({pct(bar.row)}% - 6px))" style:right="{100 - pct(bar.row + bar.under)}%" aria-hidden="true">{#if still}<img src={still} alt="" />{/if}</span>
  <span class="whole" class:on style:left="calc({pct(bar.from)}% + 1px)" style:width="calc({pct(bar.end - bar.from)}% - 2px)" aria-hidden="true"></span>
{/if}
{#if bar.how === 'stops'}<span class="cut" style:left="{pct(bar.row)}%" aria-hidden="true"></span>{/if}
{#if readOnly}
  <span class="clipbar" role="img" aria-label={label} style:left="calc({pct(bar.from)}% + 4px)" style:width="calc({pct(bar.end - bar.from)}% - 8px)">
    <span class="play">▶</span><span class="end">{@render icon(bar.how)}<span class="words">{word} · {secs(bar.over)}</span></span>
  </span>
{:else}
  <button class="clipbar" bind:this={button} aria-label={label} aria-haspopup="menu" aria-expanded={open} title="What the rest of the clip does"
    style:left="calc({pct(bar.from)}% + 4px)" style:width="calc({pct(bar.end - bar.from)}% - 8px)" onclick={toggle}>
    <span class="play">▶</span><span class="end">{@render icon(bar.how)}<span class="words">{word} · {secs(bar.over)}</span></span>
  </button>
{/if}
{#if open}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div class="menu" role="menu" tabindex="-1" aria-label="Row {number}’s clip" bind:this={menu} {@attach outside(() => (open = false), () => button)} style:left="{at.left}px" style:bottom="{at.bottom}px"
    onkeydown={(e) => e.key === 'Escape' && ((open = false), button?.focus())}>
    <p>Row {number}’s clip is {secs(bar.over)} longer than its voice-over</p>
    {#each ['runs', 'waits', 'stops'] as const as clip (clip)}
      <button role="menuitemradio" aria-checked={bar.choice === clip} onclick={() => choose(clip)}>
        <span class="tick">{bar.choice === clip ? '✓' : ''}</span>{@render icon(clip)}{NAME[clip]}
      </button>
    {/each}
  </div>
{/if}

<style>
  .clipbar { position: absolute; bottom: 5px; height: 20px; box-sizing: border-box; display: flex; align-items: center; gap: 6px; padding: 0 2px; border: 0; border-radius: var(--radius-s); background: var(--black-a45); color: var(--white); font: inherit; overflow: hidden; z-index: 3; cursor: pointer; }
  span.clipbar { pointer-events: none; }
  .clipbar:hover { background: var(--black-a58); }
  .clipbar:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
  .play { flex: none; width: 16px; text-align: center; font-size: var(--text-xs); line-height: 16px; }
  .end { margin-left: auto; display: flex; align-items: center; gap: 4px; height: 16px; box-sizing: border-box; padding: 0 6px; border: 1px solid var(--faint); border-radius: var(--radius-s); background: var(--white); color: var(--ink); font-size: var(--text-xs); line-height: 1; white-space: nowrap; min-width: 0; overflow: hidden; }
  .words { overflow: hidden; text-overflow: ellipsis; } /* a short tile keeps the icon, the words go first */
  svg { flex: none; width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  .tail { position: absolute; top: 1.5px; bottom: 1.5px; overflow: hidden; border-radius: 0 var(--radius-m) var(--radius-m) 0; background: var(--ink-2); z-index: 2; pointer-events: none; }
  .tail img { width: 100%; height: 100%; object-fit: cover; object-position: right; opacity: 0.55; filter: grayscale(0.3); display: block; }
  .tail::after { content: ''; position: absolute; inset: 0; background: var(--clip-hatch); }
  .whole { position: absolute; top: 1px; bottom: 1px; box-sizing: border-box; border: 2px solid var(--ink-2); border-radius: var(--radius-m); z-index: 3; pointer-events: none; }
  .whole.on { border-color: var(--accent); }
  .cut { position: absolute; top: -3px; bottom: -3px; width: 0; margin-left: -1px; border-left: 2px dashed var(--danger); z-index: 3; pointer-events: none; }
  .menu { position: fixed; z-index: 30; width: 260px; box-sizing: border-box; padding: 6px; border: 1px solid var(--line, var(--line-strong)); border-radius: var(--radius-l); background: var(--white); box-shadow: var(--pop-shadow); font-size: var(--text-m); }
  .menu p { margin: 2px 8px 4px; color: var(--muted); font-size: var(--text-s); }
  .menu button { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 34px; padding: 6px 8px; border: 0; border-radius: var(--radius-m); background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .menu button:hover, .menu button:focus-visible { background: var(--accent-tint); outline: none; }
  .tick { flex: none; width: 12px; color: var(--accent); font-weight: 600; }
</style>
