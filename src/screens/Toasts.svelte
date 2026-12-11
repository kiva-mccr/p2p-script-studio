<script lang="ts">
  import type { Offer } from '../lib/undo.svelte';
  import UndoMessage from './UndoMessage.svelte';
  import CopyDetails from './CopyDetails.svelte';

  // The script's messages, at the bottom of the window so they are seen wherever you have scrolled to, above the
  // timeline's drawer (--drawer): the Undo offer (UX-1, lib/undo.svelte.ts) and a notice (a problem), with OK.
  let { undoShown, onUndo, notice = $bindable() }: { undoShown: Offer | null; onUndo: () => void; notice: string } = $props();
</script>

<div class="toasts">
  {#if undoShown}
    <div class="banner quiet" aria-live="polite" data-undo>
      <UndoMessage offer={undoShown} {onUndo} />
    </div>
  {/if}
  {#if notice}
    <div class="banner" role="alert">
      <p>{notice}<CopyDetails message={notice} /></p>
      <button class="link" onclick={() => (notice = '')}>OK</button>
    </div>
  {/if}
</div>

<style>
  .toasts { position: fixed; z-index: 10; left: 50%; bottom: calc(24px + var(--drawer, 0px)); transform: translateX(-50%); width: min(720px, calc(100% - 32px));
    display: flex; flex-direction: column; gap: 8px; }
  .banner { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 10px 16px; border-radius: var(--radius-xl);
    background: var(--orange-02); border: 1px solid var(--orange-10); box-shadow: var(--shadow-7); }
  .banner.quiet { background: var(--ground); border-color: var(--line); }
  .banner :global(p) { margin: 0; flex: 1 1 300px; font-size: var(--text-l); }
</style>
