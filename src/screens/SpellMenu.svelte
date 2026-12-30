<script lang="ts">
  // The card a click on an underlined word opens (SP-1, mock-up https://claude.ai/artifact/74PbNpdVP8Kv4vyXxaBN2F):
  // a grey line with the word, up to three fixes, then Ignore and Add to the script's words. Bits UI's DropdownMenu
  // in the add menu's style (screens/AddMenu.md; Kiva: "I adore the add dropdown style"): arrow keys, Esc, on screen.
  import { DropdownMenu } from 'bits-ui';
  import { tick } from 'svelte';
  import IcEyeOff from '@lucide/svelte/icons/eye-off';
  import IcBookPlus from '@lucide/svelte/icons/book-plus';
  import Icon from './Icon.svelte';
  import { menuOpen } from '../lib/menus';
  import type { Act } from '../lib/acts';
  import { show } from '../lib/shortcuts.svelte';
  import type { Miss, Picked } from '../lib/spell';
  import '../menu.css';

  // `at`: where it opens, under the word (window coordinates). `onDone` runs once it has gone, with what was picked:
  // a fix, Ignore, Add, or null (closed with Esc or a click elsewhere).
  // `acts`: from a right-click (KP-124), the text actions (Paste…) under the rest; one runs after `onDone(null)`.
  let { miss, at, canAdd, acts = [], onDone }: {
    miss: Miss; at: { x: number; y: number }; canAdd: boolean; acts?: Act[]; onDone: (picked: Picked) => void;
  } = $props();
  let open = $state(true);
  let picked: Picked = null;
  let then: (() => void) | undefined;
  let gone: (() => void) | undefined;
  const anchor = { getBoundingClientRect: () => DOMRect.fromRect({ x: at.x, y: at.y, width: 0, height: 0 }) };

  async function close() {
    await tick();
    onDone(picked);
    then?.();
    gone?.();
  }
  $effect(() => {
    if (!open) void close();
  });
  // While it is open, Esc closes only the card ; a right-click elsewhere closes it and waits until it has handed back (lib/menus.md).
  $effect(() => {
    if (open) return menuOpen(() => new Promise<void>((done) => ((gone = done), (open = false))));
  });
  const choose = (what: Picked) => ((picked = what), (open = false));
</script>

<DropdownMenu.Root bind:open>
  <DropdownMenu.Portal>
    <DropdownMenu.Content class="act-menu spell-menu" customAnchor={anchor} side="bottom" align="start" sideOffset={4} collisionPadding={8}
      aria-label="Spelling of {miss.word}" onCloseAutoFocus={(e) => e.preventDefault()}>
      <p class="act-head">Spelling: <span data-hide>{miss.word}</span></p>
      {#each miss.fixes as fix (fix)}
        <DropdownMenu.Item class="act fix" onSelect={() => choose({ fix })}><span data-hide>{fix}</span></DropdownMenu.Item>
      {:else}
        <p class="act-head none">No suggestions</p>
      {/each}
      <div class="act-line"></div>
      <DropdownMenu.Item class="act" onSelect={() => choose('ignore')}><span class="way"><Icon of={IcEyeOff} size={16} />Ignore</span></DropdownMenu.Item>
      {#if canAdd}
        <DropdownMenu.Item class="act" onSelect={() => choose('add')}><span class="way"><Icon of={IcBookPlus} size={16} />Add to the script's words</span></DropdownMenu.Item>
      {/if}
      {#if acts.length}
        <div class="act-line"></div>
        {#each acts as act (act.name)}
          <DropdownMenu.Item class="act" onSelect={() => ((then = act.run), choose(null))}>{act.name}{#if act.key}<kbd>{show(act.key)}</kbd>{/if}</DropdownMenu.Item>
        {/each}
      {/if}
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>

<style>
  /* In a low window it scrolls rather than runs off it: with Paste and Select all it is about 310 px. */
  :global(.spell-menu) { box-sizing: border-box; max-height: var(--bits-dropdown-menu-content-available-height); overflow-y: auto; }
  :global(.spell-menu .fix) { font-weight: 600; }
  :global(.spell-menu .none) { border: 0; margin: 0; }
  .way { display: inline-flex; align-items: center; gap: 10px; }
</style>
