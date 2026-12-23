<script lang="ts">
  import Icon from './Icon.svelte';
  import IcChevronDown from '@lucide/svelte/icons/chevron-down';
  import { keys } from '../lib/keys';
  import { outside } from '../lib/outside';
  import { tabMenu } from '../lib/tabgrid';
  import { exampleBar } from '../lib/examplebar.svelte';

  // "Example ▾" beside the name in the top bar (RM-1, Kiva's Go 2026-12-23): the example's blue strip, folded into a
  // tag. Its menu says what the strip said and holds its three buttons; nothing shows outside the example.
  let open = $state(false);
  let button = $state<HTMLButtonElement>();
  const pick = (act: () => void) => () => ((open = false), act());

  // Esc closes the menu (lib/keys.ts: a layer on top while it is open), the focus back on the tag.
  $effect(() => {
    if (open) return keys.on({ Escape: () => (button?.focus(), (open = false), true) });
  });
</script>

{#if exampleBar.on}
  <span class="example-tag" {@attach outside(() => (open = false))}>
    <button class="tag" aria-haspopup="menu" aria-expanded={open} title="You are in the example: your changes stay in this browser" bind:this={button} onclick={() => (open = !open)}>
      {exampleBar.big ? 'Big example' : 'Example'}<Icon of={IcChevronDown} size={14} />
    </button>
    {#if open}
      <div class="list" role="menu" aria-label="Example" {@attach tabMenu(true)}>
        <p>Try anything: your changes stay in this browser and are never shared.</p>
        {#if exampleBar.inScript}<button role="menuitem" onclick={pick(exampleBar.tour)}>Take the tour</button>{/if}
        <button role="menuitem" onclick={pick(exampleBar.restart)}>Start over</button>
        <button role="menuitem" onclick={pick(exampleBar.leave)}>Open your scripts folder</button>
      </div>
    {/if}
  </span>
{/if}

<style>
  .example-tag { position: relative; flex: none; display: inline-flex; }
  .tag { display: inline-flex; align-items: center; gap: 2px; min-height: 24px; padding: 1px 6px 1px 10px; border: 0; border-radius: var(--pill);
    background: var(--accent-tint); color: var(--accent-dark); font: inherit; font-size: var(--text-s); font-weight: 600; cursor: pointer; white-space: nowrap; }
  .tag:hover, .tag[aria-expanded='true'] { background: var(--accent-line); }
  .list { position: absolute; z-index: var(--z-pop); top: calc(100% + 8px); left: 0; width: 280px; padding: 6px; box-sizing: border-box; border: 1px solid var(--line);
    border-radius: var(--radius-xl); background: var(--white); box-shadow: var(--pop-shadow); display: flex; flex-direction: column; }
  .list p { margin: 4px 10px 6px; font-size: var(--text-s); font-weight: 400; color: var(--muted); white-space: normal; }
  .list button { display: flex; align-items: center; min-height: 40px; padding: 0 10px; border: 0; border-radius: var(--radius-m); background: none;
    font: inherit; font-size: var(--text-l); font-weight: 400; color: var(--ink); text-align: left; cursor: pointer; }
  .list button:hover { background: var(--surface-sunken); }
</style>
