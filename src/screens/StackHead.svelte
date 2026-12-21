<script lang="ts">
  import IcUp from '@lucide/svelte/icons/chevron-up';
  import IcDown from '@lucide/svelte/icons/chevron-down';
  import IcX from '@lucide/svelte/icons/x';
  import Icon from './Icon.svelte';
  import InsetAdd from './InsetAdd.svelte';
  import type { StackLine } from '../lib/insetstack';

  // The open stack's header (AS-29, InsetStack.svelte): the chosen line with ↑ ↓ (× when it holds no clips) at the
  // left; Add and × Close at the right (Pin went with the leave timer, Kiva's pick 2026-12-16; "+ Line placed by hand"
  // went on Kiva's ask, 2026-12-17).
  let { lines, chosen, empty, hidden, readOnly, always = false, adding = $bindable(false), onShift, onDropEmpty, onAdd, onReuse, onClose }: {
    lines: StackLine[]; chosen: StackLine | undefined; empty: boolean; hidden: boolean; readOnly: boolean; always?: boolean; adding?: boolean;
    onShift: (key: string, by: number) => void; onDropEmpty: (key: string) => void;
    onAdd: (files: File[]) => void; onReuse: () => void; onClose: () => void;
  } = $props();
</script>

<!-- Add stays on the page while the stack is closed (hidden): its menu is drawn on <body>, and the file it asks for
     comes back to its hidden input after the stack may have closed. -->
<div class="head" class:hidden>
  {#if !readOnly}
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
    <span class="add"><InsetAdd what="a clip on top" {onAdd} {onReuse} bind:busy={adding} /></span>
  {/if}
  <!-- TL-2b: always open (Full and Big preview) there is nothing to close; the room says what it is for. -->
  {#if always}{#if !chosen}<span class="what left">Clips on top</span>{/if}
  {:else}<button class="tool" aria-label="Close the clips on top" title="Close (Esc)" onclick={onClose}><Icon of={IcX} /> Close</button>{/if}
</div>

<style>
  .head { position: absolute; top: 0; left: 0; right: 0; height: 24px; display: flex; justify-content: flex-end; align-items: center; gap: 6px; pointer-events: none; }
  .head.hidden { visibility: hidden; }
  .head > * { pointer-events: auto; position: sticky; right: 0; }
  .head > .left { left: 0; right: auto; }
  .add { margin-left: auto; z-index: 6; display: inline-flex; padding: 0 2px; background: var(--surface); }
  .tool { flex: none; display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 8px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); background: var(--white); color: var(--ink-2); font-size: var(--text-xs); font-weight: 600; }
  .chosen { display: inline-flex; align-items: center; gap: 1px; padding: 0 4px; border-radius: var(--radius-m); background: var(--surface); font-size: var(--text-xs); color: var(--ink-2); }
  .cname { padding: 0 4px; }
  .what { order: -1; padding: 0 4px; font-size: var(--text-xs); color: var(--muted); }
  .step { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 18px; height: 20px; padding: 0; border: 0; border-radius: var(--radius-s); background: none; color: var(--muted); }
  .step:disabled { opacity: 0.3; }
</style>
