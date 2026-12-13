<script lang="ts">
  // A button that is an icon (AS-17, Kiva's pick 2026-12-13: Lucide icons with tooltips): the icon is Lucide's (ISC),
  // its name shows as a tooltip on the pointer or the keyboard (Bits UI's Tooltip, MIT), and is its `aria-label`.
  // The screen styles it by its own class, through `:global`; anything else given goes on the button.
  import { Tooltip } from 'bits-ui';
  import type { Component } from 'svelte';
  import '../tip.css';

  let { icon: Icon, label, keyName = '', side = 'bottom', ...rest }: {
    icon: Component; label: string; keyName?: string; side?: 'top' | 'bottom';
  } & Omit<Tooltip.TriggerProps, 'children' | 'child'> = $props();
</script>

<Tooltip.Provider delayDuration={300}>
  <Tooltip.Root>
    <Tooltip.Trigger {...rest} class="icon-button {rest.class ?? ''}" aria-label={label}><Icon aria-hidden="true" /></Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Content class="tip" {side} sideOffset={6} collisionPadding={8}>{label}{keyName ? ` · ${keyName}` : ''}</Tooltip.Content>
    </Tooltip.Portal>
  </Tooltip.Root>
</Tooltip.Provider>
