<script lang="ts">
  // The right-click menu (AR-7b, the user's pick 1C): the actions of the thing under the pointer and their keys, from
  // its own list (lib/acts.md). Shift+right-click gives the browser's menu, and so does a text box (spell-check).
  // Drawn by Bits UI's DropdownMenu (MIT; the user's pick): arrow keys, a first letter, Esc, and it stays on screen.
  // One for the whole app, in App.svelte.
  import { DropdownMenu } from 'bits-ui';
  import { tick } from 'svelte';
  import { actsAt, type Act } from '../lib/acts';
  import { keys } from '../lib/keys';
  import { show } from '../lib/shortcuts.svelte';

  let open = $state(false);
  let items = $state.raw<(Act | '-')[]>([]);
  let at = { x: 0, y: 0 };
  // Where the menu opens: the pointer, as a box with no size.
  const anchor = { getBoundingClientRect: () => DOMRect.fromRect({ x: at.x, y: at.y, width: 0, height: 0 }) };

  async function menu(e: MouseEvent) {
    if (e.shiftKey || e.defaultPrevented) return;
    const list = actsAt(e.target);
    if (!list) return;
    e.preventDefault();
    if (open) (open = false), await tick(); // open on another thing: it closes and opens there
    // From the keyboard's menu key there is no pointer: it opens under the thing itself.
    const box = (e.target as Element).getBoundingClientRect();
    at = e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : { x: box.left, y: box.bottom };
    items = list;
    open = true;
  }

  // Esc closes only the menu, not the window or screen under it (lib/keys.md).
  $effect(() => {
    if (open) return keys.on({ Escape: () => ((open = false), true) }, { capture: true });
  });
</script>

<svelte:window oncontextmenu={menu} />

<DropdownMenu.Root bind:open>
  <DropdownMenu.Portal>
    <DropdownMenu.Content class="act-menu" customAnchor={anchor} side="bottom" align="start" sideOffset={2} collisionPadding={8} aria-label="Actions">
      {#each items as item, i (i)}
        {#if item === '-'}
          <DropdownMenu.Separator class="act-line" />
        {:else}
          <DropdownMenu.Item class={item.danger ? 'act danger' : 'act'} onSelect={item.run}>{item.name}{#if item.key}<kbd>{show(item.key)}</kbd>{/if}</DropdownMenu.Item>
        {/if}
      {/each}
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>

<style>
  /* Bits UI draws the menu at the end of <body>, outside this file's own styles. */
  :global(.act-menu) { z-index: 1000; min-width: 200px; max-width: 320px; padding: 5px; border: 1px solid var(--line); border-radius: 10px; background: var(--ground);
    box-shadow: 0 10px 30px color-mix(in srgb, var(--ink) 18%, transparent); font-size: 14px; color: var(--ink); outline: 0; }
  :global(.act-menu .act) { display: flex; align-items: center; justify-content: space-between; gap: 20px; padding: 7px 10px; border-radius: 6px; cursor: default; user-select: none; outline: 0; }
  :global(.act-menu .act[data-highlighted]) { background: color-mix(in srgb, var(--line) 60%, var(--ground)); }
  :global(.act-menu .act.danger) { color: var(--danger); }
  :global(.act-menu kbd) { font: inherit; font-size: 12px; color: var(--muted); white-space: nowrap; }
  :global(.act-menu .act-line) { height: 1px; margin: 4px 0; background: var(--line); }
</style>
