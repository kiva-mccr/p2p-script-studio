<script lang="ts">
  import Icon from './Icon.svelte';
  import IcX from '@lucide/svelte/icons/x';
  // The first-open welcome (HP-7, mock-up https://claude.ai/artifact/UoNmEWwQrZPFUYrLCei2vy): a small card in the
  // bottom right corner the very first time the app opens, and, with Learning mode on, again after a long break
  // (lib/learning.md). It never blocks: the page under it works, and × closes it. Also the Undo bar after Turn helpers
  // off, from here or from the example's bar. One for the whole app, in App.svelte. See Welcome.md.
  import { helpers } from '../lib/helpers.svelte';

  let { onTour, onMeet }: { onTour: () => void; onMeet: () => void } = $props();
</script>

{#if helpers.welcome}
  <section class="welcome" aria-label="Welcome">
    <button class="x" aria-label="Close" title="Close" onclick={() => helpers.welcomed()}><Icon of={IcX} /></button>
    <strong>{helpers.welcome === 'back' ? 'Welcome back' : 'Welcome to Script Studio'}</strong>
    <p>{helpers.welcome === 'back'
      ? 'It has been a while. The small grey signs are back to show what you can do.'
      : 'The small grey signs you will see are helpers: they show what you can do, and they fade as you learn.'}</p>
    <button class="dark" onclick={() => (helpers.welcomed(), onTour())}>Take the tour</button>
    <button class="outline" onclick={() => (helpers.welcomed(), onMeet())}>Meet the helpers</button>
    <button class="link" onclick={() => (helpers.welcomed(), helpers.setAll(false, true))}>Turn helpers off</button>
  </section>
{/if}
{#if helpers.undo}
  <div class="undo" aria-live="polite">
    <p>Helpers are off. Everything they pointed at still works.</p>
    <button class="outline" onclick={() => helpers.setAll(true)}>Undo</button>
  </div>
{/if}

<style>
  /* Over the page and the timeline's drawer, under the windows and menus. */
  .welcome { position: fixed; z-index: var(--z-helper); right: 16px; bottom: calc(16px + var(--drawer, 0px)); width: 270px; max-width: calc(100% - 32px); box-sizing: border-box;
    display: flex; flex-direction: column; gap: 8px; padding: 14px 16px; border: 1px solid var(--line); border-radius: var(--radius-2xl); background: var(--ground);
    box-shadow: var(--lift-shadow); font-size: var(--text-l); }
  .welcome strong { font-size: var(--text-2xl); font-weight: 600; }
  .welcome p { margin: 0; font-size: var(--text-m); color: var(--muted); }
  .x { position: absolute; top: 4px; right: 6px; min-height: 0; padding: 2px 6px; border: 0; background: none; color: var(--muted); font-size: var(--text-3xl); line-height: 1; }
  .x:hover { color: var(--ink); }
  .link { align-self: center; min-height: 0; padding: 2px; border: 0; background: none; color: var(--accent-dark); font-size: var(--text-m); }
  .link:hover { text-decoration: underline; }
  .undo { position: fixed; z-index: var(--z-toast); left: 50%; bottom: calc(24px + var(--drawer, 0px)); transform: translateX(-50%); width: min(560px, calc(100% - 32px));
    box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 10px 16px;
    border-radius: var(--radius-xl); background: var(--ground); border: 1px solid var(--line); box-shadow: var(--lift-shadow); }
  .undo p { margin: 0; flex: 1 1 240px; font-size: var(--text-l); }
</style>
