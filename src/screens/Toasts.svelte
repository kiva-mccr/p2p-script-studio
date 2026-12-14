<script lang="ts">
  import Notice from './Notice.svelte';
  import type { Offer } from '../lib/undo.svelte';
  import UndoMessage from './UndoMessage.svelte';
  import CopyDetails from './CopyDetails.svelte';

  // The script's messages, at the bottom of the window so they are seen wherever you have scrolled to, above the
  // timeline's drawer (--drawer): the Undo offer (UX-1, lib/undo.svelte.ts) and a notice (a problem), with OK.
  let { undoShown, onUndo, notice = $bindable() }: { undoShown: Offer | null; onUndo: () => void; notice: string } = $props();
</script>

<div class="toasts">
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
  .toasts { position: fixed; z-index: var(--z-toast); left: 50%; bottom: calc(24px + var(--drawer, 0px)); transform: translateX(-50%); width: min(720px, calc(100% - 32px));
    display: flex; flex-direction: column; gap: 8px; }
</style>
