<script lang="ts">
  // The card a click on an underlined word opens (SP-1, mock-up https://claude.ai/artifact/74PbNpdVP8Kv4vyXxaBN2F):
  // a grey line with the word, up to three fixes, then Ignore and Add to the script's words. Bits UI's DropdownMenu
  // in the add menu's style (screens/AddMenu.md; Kiva: "I adore the add dropdown style"): arrow keys, Esc, on screen.
  import { DropdownMenu } from 'bits-ui';
  import { tick } from 'svelte';
  import IcEyeOff from '@lucide/svelte/icons/eye-off';
  import IcBookPlus from '@lucide/svelte/icons/book-plus';
  import Icon from './Icon.svelte';
  import { keys } from '../lib/keys';
  import type { Miss, Picked } from '../lib/spell';
  import '../menu.css';

  // `at`: where it opens, under the word (window coordinates). `onDone` runs once it has gone, with what was picked:
  // a fix, Ignore, Add, or null (closed with Esc or a click elsewhere).
  let { miss, at, canAdd, onDone }: {
    miss: Miss; at: { x: number; y: number }; canAdd: boolean; onDone: (picked: Picked) => void;
  } = $props();
  let open = $state(true);
  let picked: Picked = null;
  const anchor = { getBoundingClientRect: () => DOMRect.fromRect({ x: at.x, y: at.y, width: 0, height: 0 }) };

  async function close() {
    await tick();
    onDone(picked);
  }
  $effect(() => {
    if (!open) void close();
  });
  // While it is open, Esc closes only the card (lib/keys.md).
  $effect(() => {
    if (open) return keys.on({ Escape: (e) => (e.stopPropagation(), e.preventDefault(), (open = false), true) }, { capture: true });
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
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>

<style>
  :global(.spell-menu .fix) { font-weight: 600; }
  :global(.spell-menu .none) { border: 0; margin: 0; }
  .way { display: inline-flex; align-items: center; gap: 10px; }
</style>
