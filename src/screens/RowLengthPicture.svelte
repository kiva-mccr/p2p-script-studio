<script lang="ts">
  import IcMinus from '@lucide/svelte/icons/minus';
  import IcPencil from '@lucide/svelte/icons/pencil';
  import IcPlus from '@lucide/svelte/icons/plus';
  import Icon from './Icon.svelte';
  // The working picture of the `row-length` helper in Settings › Help and helpers (SB-30, mock-up
  // https://claude.ai/artifact/VSKfGPpZwV5PWF6vrYcJj8): a made-up voice lane whose boxes really change their row's
  // length, − and + by half seconds. `on`: a pencil takes the length's place under the pointer. Nothing here touches a
  // script. See HelperSettings.md.
  let { on }: { on: boolean } = $props();

  let rows = $state([5, 3, 3]);
  let open = $state(-1);
  const change = (i: number, by: number) => (rows[i] = Math.max(0.5, rows[i] + by));
</script>

<div class="lane thing" class:on>
  {#each rows as s, i (i)}
    <span class="row" style:flex-grow={s}>
      <span class="pic"></span>
      {#if open === i}
        <span class="pace"><button aria-label="Shorter" onclick={() => change(i, -0.5)}><Icon of={IcMinus} size={11} /></button><strong>{s} s</strong><button aria-label="Longer" onclick={() => change(i, 0.5)}><Icon of={IcPlus} size={11} /></button></span>
      {:else}
        <button class="box" onclick={() => (open = i)} aria-label="Row {i + 1} lasts {s} s. Change its length">
          {#if i === 0}<span class="say">no words · </span>{/if}<span class="dur"><span class="t">{s} s</span><span class="pen"><Icon of={IcPencil} size={12} /></span></span>
        </button>
      {/if}
    </span>
  {/each}
</div>
<span class="say-help help">{on ? 'Point at a box under the pictures: a pencil says it can be changed. Click it.' : 'Click a box under the pictures to change its length. Nothing says so.'}</span>

<style>
  .lane { align-self: stretch; display: flex; gap: 3px; padding: 8px; border: 1px solid var(--line); border-radius: var(--radius-l); background: var(--ground); }
  .row { flex: 1 0 0; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .pic { height: 34px; border-radius: var(--radius-s); background: color-mix(in srgb, var(--accent) 22%, var(--ground)); }
  .box, .pace { height: 24px; box-sizing: border-box; display: flex; align-items: center; justify-content: center; border-radius: var(--radius-s); font-size: var(--text-xs); white-space: pre; }
  .box { min-height: 0; padding: 0; border: 1px dashed var(--faint); background: var(--ground); color: var(--muted); cursor: pointer; }
  .box:hover { border-color: var(--accent); color: var(--accent-dark); }
  .pace { justify-content: space-between; padding: 0 2px; border: 2px solid var(--accent); }
  .pace button { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 18px; min-height: 0; padding: 0; border: 0; border-radius: var(--radius-s); background: var(--tray); }
  .dur { position: relative; font-variant-numeric: tabular-nums; }
  .pen { display: none; }
  .on .box:hover .t { visibility: hidden; }
  .on .box:hover .pen { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: var(--accent); }
  .say-help { margin-top: auto; font-size: var(--text-s); color: var(--muted); }
</style>
