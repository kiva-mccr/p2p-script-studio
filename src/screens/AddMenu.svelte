<script lang="ts">
  // An outlined button with its icon that opens a small menu: a grey line saying what it does, then each way with its
  // icon (AS-18, the Add on a note still to find and Find it… on a missing file in Assets; Kiva 2026-12-14: "I adore
  // the add dropdown style, we should use it more elsewhere", so it is its own part). Bits UI's DropdownMenu, as the
  // right-click menu (screens/ActMenu.md): arrow keys, a first letter, Esc, and it stays on screen.
  import { DropdownMenu } from 'bits-ui';
  import type { Component } from 'svelte';
  import { tick } from 'svelte';
  import { keys } from '../lib/keys';
  import '../menu.css';

  // `of`: a file the way is for, shown before it and hidden in Feedback's pictures (`data-hide`).
  export type Way = { name: string; icon: Component; run: () => void; of?: string };
  // `small`: a lower button, for a tight place (the timeline's inset track, AS-22).
  // `open` can be bound, for a place that must stay while its menu is up (InsetAdd's `busy`).
  // `align`: the menu's edge that lines up with the button's (a row's Images and files opens it from the left, AS-19).
  // `plain`: only the icon, in a grey outline, for a menu of more things than adding (the wiki page's ⋯, WK-2).
  let { label, icon: Icon, head, ways, what, small = false, plain = false, align = 'end', open = $bindable(false) }: { label: string; icon: Component; head: string; ways: Way[]; what: string; small?: boolean; plain?: boolean; align?: 'start' | 'end'; open?: boolean } = $props();

  // The way runs once the menu has gone, so a box it opens (a link's) or the file picker takes the focus itself.
  async function choose(way: Way) {
    open = false;
    await tick();
    way.run();
  }

  // While it is open, Esc closes only the menu (lib/keys.md).
  $effect(() => {
    if (open) return keys.on({ Escape: (e) => (e.stopPropagation(), e.preventDefault(), (open = false), true) }, { capture: true });
  });
</script>

<DropdownMenu.Root bind:open>
  <DropdownMenu.Trigger class="add-button{small ? ' small' : ''}{plain ? ' plain' : ''}" aria-label="{label} {what}"><Icon aria-hidden="true" size={small ? 12 : 16} />{#if !plain}{label}{/if}</DropdownMenu.Trigger>
  <DropdownMenu.Portal>
    <DropdownMenu.Content class="act-menu add-menu" side="bottom" {align} sideOffset={4} collisionPadding={8} aria-label={label}>
      <p class="act-head" data-hide>{head}</p>
      {#each ways as way, i (i)}
        <DropdownMenu.Item class="act" onSelect={() => void choose(way)}><span class="way"><way.icon aria-hidden="true" size={16} />{#if way.of}<span data-hide>{way.of}</span>:&nbsp;{/if}{way.name}</span></DropdownMenu.Item>
      {/each}
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>

<style>
  :global(.add-button) { display: inline-flex; align-items: center; gap: 6px; min-height: 32px; padding: 0 10px; border: 1px solid var(--accent);
    border-radius: var(--radius-m); background: var(--ground); color: var(--accent); font-size: var(--text-m); font-weight: 600; white-space: nowrap; }
  :global(.add-button:hover), :global(.add-button[data-state='open']) { background: var(--accent-tint); }
  :global(.add-button.plain) { padding: 0 8px; border-color: var(--line-strong); color: var(--ink); }
  :global(.add-button.small) { min-height: 22px; gap: 3px; padding: 0 6px; font-size: var(--text-xs); }
  .way { display: inline-flex; align-items: center; gap: 10px; }
</style>
