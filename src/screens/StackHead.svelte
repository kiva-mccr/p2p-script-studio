<script lang="ts">
  import IcPin from '@lucide/svelte/icons/pin';
  import IcPlus from '@lucide/svelte/icons/plus';
  import IcUp from '@lucide/svelte/icons/chevron-up';
  import IcDown from '@lucide/svelte/icons/chevron-down';
  import IcX from '@lucide/svelte/icons/x';
  import Icon from './Icon.svelte';
  import InsetAdd from './InsetAdd.svelte';
  import { keep, recall } from '../lib/remember';
  import type { StackLine } from '../lib/insetstack';

  // The open stack's header (AS-29, InsetStack.svelte): "+ Line placed by hand" and the chosen line with ↑ ↓ (× when
  // it holds no clips) at the left; Pin, Add and × Close at the right. `pinned` is remembered on this computer.
  let { lines, chosen, empty, hidden, readOnly, pinned = $bindable(), adding = $bindable(false), onAddLine, onShift, onDropEmpty, onAdd, onReuse, onClose }: {
    lines: StackLine[]; chosen: StackLine | undefined; empty: boolean; hidden: boolean; readOnly: boolean; pinned?: boolean; adding?: boolean;
    onAddLine: () => void; onShift: (key: string, by: number) => void; onDropEmpty: (key: string) => void;
    onAdd: (files: File[]) => void; onReuse: () => void; onClose: () => void;
  } = $props();

  const PIN = 'inset-stack-pinned';
  pinned = recall(PIN) === '1';
  function pin() {
    pinned = !pinned;
    keep(PIN, pinned ? '1' : '');
  }
</script>

<!-- Add stays on the page while the stack is closed (hidden): its menu is drawn on <body>, and the file it asks for
     comes back to its hidden input after the stack may have closed. -->
<div class="head" class:hidden>
  {#if !readOnly}
    <button class="tool left" title="An empty line on top, in front of the rest: drag its box on the preview" onclick={onAddLine}><Icon of={IcPlus} /> Line placed by hand</button>
    <!-- The chosen line's order: the picked line's, else the picked clip's (a clip can cover a line's name). -->
    {#if chosen}
      {@const i = lines.indexOf(chosen)}
      <span class="chosen left" role="group" aria-label="Line {chosen.words}">
        <span class="cname">{chosen.words}</span>
        <button class="step" aria-label="Move {chosen.words} up a line, further in front" disabled={i === lines.length - 1} onclick={() => onShift(chosen.key, 1)}><Icon of={IcUp} /></button>
        <button class="step" aria-label="Move {chosen.words} down a line, further back" disabled={i === 0} onclick={() => onShift(chosen.key, -1)}><Icon of={IcDown} /></button>
        {#if empty}<button class="step" aria-label="Take off the empty line {chosen.words}" title="No clips: take the line off" onclick={() => onDropEmpty(chosen.key)}><Icon of={IcX} /></button>{/if}
      </span>
    {/if}
    <button class="tool pin" class:pinned aria-pressed={pinned} title={pinned ? 'Pinned: stays open while you work' : 'Keep it open while you work'} onclick={pin}><Icon of={IcPin} on={pinned} /> {pinned ? 'Pinned' : 'Pin'}</button>
    <span class="add"><InsetAdd what="a clip on top" {onAdd} {onReuse} bind:busy={adding} /></span>
  {/if}
  <button class="tool" aria-label="Close the clips on top" title="Close (Esc)" onclick={onClose}><Icon of={IcX} /> Close</button>
</div>

<style>
  .head { position: absolute; top: 0; left: 0; right: 0; height: 24px; display: flex; justify-content: flex-end; align-items: center; gap: 6px; pointer-events: none; }
  .head.hidden { visibility: hidden; }
  .head > * { pointer-events: auto; position: sticky; right: 0; }
  .head > .left { left: 0; right: auto; }
  .pin { margin-left: auto; }
  .add { z-index: 6; display: inline-flex; padding: 0 2px; background: var(--surface); }
  .tool { flex: none; display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 8px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); color: var(--ink-2); font-size: var(--text-xs); font-weight: 600; }
  .tool.pinned { border-color: var(--accent); background: var(--accent); color: var(--white); }
  .chosen { display: inline-flex; align-items: center; gap: 1px; padding: 0 4px; border-radius: var(--radius-m); background: var(--surface); font-size: var(--text-xs); color: var(--ink-2); }
  .cname { padding: 0 4px; }
  .step { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 20px; padding: 0; border: 0; border-radius: var(--radius-s); background: none; color: var(--muted); }
  .step:disabled { opacity: 0.3; }
</style>
