<script lang="ts">
  import type { Offer } from '../lib/undo.svelte';
  import BroomIcon from './BroomIcon.svelte';
  import CopyDetails from './CopyDetails.svelte';

  // The script's messages, at the bottom of the window so they are seen wherever you have scrolled to, above the
  // timeline's drawer (--drawer): the Undo offer (UX-1, lib/undo.svelte.ts) and a notice (a problem), with OK.
  let { undoShown, onUndo, notice = $bindable() }: { undoShown: Offer | null; onUndo: () => void; notice: string } = $props();
</script>

<div class="toasts">
  {#if undoShown}
    <div class="banner quiet" aria-live="polite" data-undo>
      <p>{#if undoShown.icon === 'broom'}<BroomIcon />{' '}{/if}{#if undoShown.name}<span data-hide>{undoShown.name}</span>{/if}{undoShown.what}</p>
      <button class="outline" onclick={onUndo}>{undoShown.label ?? 'Undo'}</button>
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
  .banner { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 10px 16px; border-radius: 10px;
    background: #fff7ed; border: 1px solid #f5d9b5; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08); }
  .banner.quiet { background: var(--ground); border-color: var(--line); }
  .banner p { margin: 0; flex: 1 1 300px; font-size: 14px; }
</style>
