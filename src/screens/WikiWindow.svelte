<script lang="ts">
  import { glide } from '../lib/glide';
  import Wiki from './Wiki.svelte';

  // The wiki from the script list (AP-69): the same Wiki as Write's panel, in a wide window over the list, so it
  // opens without a script.
  let { root, me, onClose }: { root: FileSystemDirectoryHandle; me: string; onClose: () => void } = $props();
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && !(e.target as Element).closest?.('textarea, input') && onClose()} />

<div {@attach glide} class="backdrop" role="presentation" onpointerdown={(e) => e.target === e.currentTarget && onClose()}>
  <div class="window" role="dialog" aria-modal="true" aria-labelledby="wiki-title" tabindex="-1">
    <div class="top">
      <h2 id="wiki-title">Wiki</h2>
      <button class="close" aria-label="Close" onclick={onClose}>×</button>
    </div>
    <div class="body"><Wiki {root} {me} /></div>
  </div>
</div>

<style>
  .backdrop { position: fixed; inset: 0; z-index: 20; display: flex; justify-content: center; align-items: flex-start;
    padding: 48px 16px; background: rgba(20, 20, 20, 0.25); overflow: auto; }
  .window { width: 100%; max-width: 820px; box-sizing: border-box; border-radius: 12px; background: var(--ground);
    box-shadow: 0 16px 48px rgba(0, 0, 0, 0.18); }
  .top { display: flex; align-items: center; justify-content: space-between; padding: 8px 8px 8px 20px; border-bottom: 1px solid #eee; }
  h2 { margin: 0; font-size: 17px; font-weight: 600; }
  .close { min-width: 44px; min-height: 44px; border: 0; border-radius: 8px; background: none; color: var(--muted); font-size: 20px; }
  .close:hover { background: #f2f2f2; }
  .body { padding: 12px 24px 24px; }
</style>
