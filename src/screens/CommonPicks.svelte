<script lang="ts">
  // A small info button that opens a list of the usual choices, each with a line on what it is for; clicking one
  // picks it (EX-37, Kiva 2026-12-23: "a lil info icon ... see the common formats ... click them to quick select",
  // mock-up https://claude.ai/artifact/TWw1LKL7pebkH2NNDUYugz). Bits UI's DropdownMenu, styled as the right-click menu
  // (src/menu.css): arrow keys, Esc, click outside, and it stays on screen.
  import { DropdownMenu } from 'bits-ui';
  import IcInfo from '@lucide/svelte/icons/info';
  import { keys } from '../lib/keys';
  import '../menu.css';

  // `shape`: a width and height, drawn as a small outline before the name.
  export type Pick = { name: string; note: string; size: string; shape?: [number, number]; on: boolean; run: () => void };
  let { label, picks, foot }: { label: string; picks: Pick[]; foot: string } = $props();
  let open = $state(false);

  // The outline's size: its longer side 20 px.
  const box = ([w, h]: [number, number]) => `width: ${Math.round((w / Math.max(w, h)) * 20)}px; height: ${Math.round((h / Math.max(w, h)) * 20)}px`;

  // While it is open, Esc closes only the menu (lib/keys.md), never the export window behind it.
  $effect(() => {
    if (open) return keys.on({ Escape: (e) => (e.stopPropagation(), e.preventDefault(), (open = false), true) }, { capture: true });
  });
</script>

<DropdownMenu.Root bind:open>
  <DropdownMenu.Trigger class="common-button" aria-label={label} title={label}><IcInfo aria-hidden="true" size={16} /></DropdownMenu.Trigger>
  <DropdownMenu.Portal>
    <DropdownMenu.Content class="act-menu common-picks" side="bottom" align="start" sideOffset={4} collisionPadding={8} aria-label={label}>
      <p class="act-head">{label}</p>
      {#each picks as p (p.name)}
        <DropdownMenu.Item class="act common-pick{p.on ? ' on' : ''}" onSelect={p.run}>
          {#if p.shape}<span class="shape" aria-hidden="true"><span style={box(p.shape)}></span></span>{/if}
          <span class="what"><span>{p.name}</span><small>{p.note}</small></span>
          <span class="size">{p.size}</span>
        </DropdownMenu.Item>
      {/each}
      <p class="act-foot">{foot}</p>
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>

<style>
  :global(.common-button) { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0;
    border: 0; border-radius: var(--round); background: none; color: var(--muted); cursor: pointer; }
  :global(.common-button:hover), :global(.common-button[data-state='open']) { background: var(--tray); color: var(--ink); }
  /* Drawn at the end of <body> by Bits UI, outside this screen: :global. */
  :global(.common-picks) { width: min(320px, 92vw); max-width: none; }
  :global(.common-picks .common-pick) { justify-content: flex-start; gap: 10px; min-height: 44px; padding: 4px 10px; }
  :global(.common-picks .common-pick.on) { background: var(--accent-tint); }
  :global(.common-picks .common-pick.on[data-highlighted]) { background: var(--accent-tint-strong); }
  :global(.common-picks .shape) { flex: none; display: flex; align-items: center; justify-content: center; width: 24px; height: 24px; }
  :global(.common-picks .shape span) { box-sizing: border-box; border: 1.5px solid var(--ink-2); border-radius: var(--radius-s); }
  :global(.common-picks .what) { flex: 1; display: flex; flex-direction: column; font-weight: 500; }
  :global(.common-picks .what small) { font-size: var(--text-s); font-weight: 400; color: var(--muted); }
  :global(.common-picks .size) { font-size: var(--text-s); color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; }
</style>
