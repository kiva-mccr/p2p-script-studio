<script lang="ts">
  import Notice from './Notice.svelte';
  import type { Offer } from '../lib/undo.svelte';
  import UndoMessage from './UndoMessage.svelte';
  import CopyDetails from './CopyDetails.svelte';

  // The script's messages, at the bottom of the window so they are seen wherever you have scrolled to, above the
  // timeline's drawer (--drawer): the Undo offer (UX-1, lib/undo.svelte.ts) and a notice (a problem), with OK.
  // `left`, `right`: the room the side panels take, so they sit over the script, never over a panel (KP-116).
  let { undoShown, onUndo, notice = $bindable(), left = 0, right = 0 }: { undoShown: Offer | null; onUndo: () => void; notice: string; left?: number; right?: number } = $props();
</script>

<div class="toasts" style:--l="{left}px" style:--r="{right}px">
  {#if undoShown}
    <Notice kind="note" lifted row aria-live="polite" data-undo>
      <UndoMessage offer={undoShown} {onUndo} />
    </Notice>
  {/if}
  {#if notice}
    <Notice lifted row>
      <p>{notice}<CopyDetails message={notice} /></p>
      <button class="link" onclick={() => (notice = '')}>OK</button>
    </Notice>
  {/if}
</div>

<style>
  .toasts { position: fixed; z-index: var(--z-toast); left: var(--l); right: var(--r); margin-inline: auto; bottom: calc(24px + var(--drawer, 0px));
    width: min(720px, calc(100vw - var(--l) - var(--r) - 32px));
    display: flex; flex-direction: column; gap: 8px; }
</style>
