<script lang="ts">
  import Icon from './Icon.svelte';
  import IcCheck from '@lucide/svelte/icons/check';
  // The speaker list (AR-7d, the user's pick 5C, mock-up https://claude.ai/artifact/FhrfW7uojamXXDRND9j3pq): a row's
  // speaker opens the cast as a list under it. Bits UI's DropdownMenu, as the right-click menu (screens/ActMenu.md):
  // the arrow keys, a first letter, Enter, Esc, focus and staying on screen are the library's. One for the whole app,
  // in App.svelte, loaded after the page is up; rows ask for it through lib/speakerlist.
  import { DropdownMenu } from 'bits-ui';
  import { onMount } from 'svelte';
  import { helpers } from '../lib/helpers.svelte';
  import { keys } from '../lib/keys';
  import { shown, speakerList } from '../lib/speakerlist.svelte';
  import '../menu.css';

  const ask = $derived(speakerList.ask);
  const open = $derived(!!ask);
  const anchor = { getBoundingClientRect: () => ask?.chip.getBoundingClientRect() ?? new DOMRect() };

  onMount(() => {
    speakerList.ready = true;
    return () => (speakerList.ready = false);
  });

  function close() {
    const chip = ask?.chip;
    speakerList.ask = null;
    if (chip?.isConnected) chip.focus();
  }

  // While it is open Esc closes only the list (lib/keys.md: a capture layer stops the key itself), as ActMenu's.
  $effect(() => {
    if (open) return keys.on({ Escape: (e) => (e.stopPropagation(), e.preventDefault(), close(), true) }, { capture: true });
  });
</script>

<DropdownMenu.Root bind:open={() => open, (v) => !v && close()}>
  <DropdownMenu.Portal>
    <DropdownMenu.Content class="act-menu speaker-list" customAnchor={anchor} side="bottom" align="start" sideOffset={4} collisionPadding={8}
      aria-label="Who says this row" onCloseAutoFocus={(e) => e.preventDefault()}>
      {#if ask}
        {#if ask.hint ?? helpers.on('speaker-list')}<p class="act-head">Type a letter to pick</p>{/if}
        <DropdownMenu.RadioGroup value={ask.current} onValueChange={(v) => (ask.pick(v), close())}>
          {#each ask.names as name, i (name)}
            <DropdownMenu.RadioItem class="act" value={name}>
              {#snippet children({ checked })}<span class="who"><span class="initial" aria-hidden="true" style:background={ask.tints[i]} data-hide={name ? true : undefined}>{shown(name)[0].toUpperCase()}</span><span
                data-hide={name ? true : undefined}>{shown(name)}</span></span>{#if checked}<span class="tick"><Icon of={IcCheck} /></span>{/if}{/snippet}
            </DropdownMenu.RadioItem>
          {/each}
        </DropdownMenu.RadioGroup>
      {/if}
    </DropdownMenu.Content>
  </DropdownMenu.Portal>
</DropdownMenu.Root>
