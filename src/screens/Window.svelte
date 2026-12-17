<script lang="ts">
  import Icon from './Icon.svelte';
  import IcX from '@lucide/svelte/icons/x';
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { glide } from '../lib/glide';
  import { keys } from '../lib/keys';
  import { toBody } from '../lib/tobody';
  import { behind } from '../lib/behind';

  // The one window (CR-8): a box over the dimmed page, on the browser's own <dialog>, with its title bar and ×.
  // It closes with ×, Esc, or a press on the dimmed page around it, each only when `canClose`. `top` is the title and
  // anything beside it (its own <h2 id={labelledby}>, so each window keeps its heading's look); the window's other
  // attributes (a data mark, a handler) go on the box.
  let {
    labelledby, width, gap = 64, canClose = true, escape = (e: KeyboardEvent) => !e.defaultPrevented, closeRef = $bindable(),
    onClose, top, children, ...box
  }: {
    labelledby: string; width: number; gap?: number; canClose?: boolean; escape?: (e: KeyboardEvent) => boolean;
    closeRef?: HTMLButtonElement; onClose: () => void; top: Snippet; children: Snippet;
  } & HTMLAttributes<HTMLDivElement> = $props();

  // Esc closes the window on top (lib/keys.ts): the layers under it (a menu, the player) don't hear it.
  $effect(() => keys.on({ Escape: (e) => canClose && escape(e) && (onClose(), true) }));
</script>

<!-- At the page's top level wherever it was opened (lib/tobody.md, Kiva's pick 2026-12-14): opened inside the
     timeline's drawer it sat in the drawer's layer, under the big preview and the top bar. -->
<div class="at-top">
<dialog open {@attach toBody} {@attach behind} {@attach glide} aria-modal="true" aria-labelledby={labelledby} style:padding="{gap}px 16px"
  onpointerdown={(e) => e.target === e.currentTarget && canClose && onClose()}>
  <div {...box} class="window {box.class ?? ''}" style:max-width="{width}px" tabindex="-1">
    <div class="top">
      {@render top()}
      <button class="close" aria-label="Close" bind:this={closeRef} disabled={!canClose} onclick={onClose}><Icon of={IcX} /></button>
    </div>
    {@render children()}
  </div>
</dialog>
</div>

<style>
  .at-top { display: contents; }
  dialog { position: fixed; inset: 0; z-index: var(--z-window); display: flex; justify-content: center; align-items: flex-start; width: auto; height: auto;
    max-width: none; max-height: none; margin: 0; box-sizing: border-box; border: 0; background: var(--ink-a25); color: inherit; overflow: auto; }
  .window { position: relative; width: 100%; box-sizing: border-box; border-radius: var(--radius-2xl); background: var(--ground); box-shadow: var(--window-shadow); }
  .top { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 8px 8px 8px 20px; border-bottom: 1px solid var(--tray); }
  /* Every window's title, the same size and weight. */
  .top :global(h2) { margin: 0; font-size: var(--text-4xl); font-weight: 600; }
  .close { margin-left: auto; min-width: 44px; min-height: 44px; border: 0; border-radius: var(--radius-l); background: none; color: var(--muted); font-size: var(--text-4xl); }
  .close:hover { background: var(--tray); }
</style>
