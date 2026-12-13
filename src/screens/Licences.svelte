<script lang="ts">
  import { onMount } from 'svelte';
  import { opens } from '../lib/opening.svelte';
  import HelpMenu from './HelpMenu.svelte';
  import built from 'virtual:licences';

  // Licences (LI-1): ? › Licences (#licences, App.svelte), the open-source pieces the app is built with and each one's
  // licence, as plain text. The website reads licences.txt beside it; the sealed file carries the same text inside
  // (lib/licences.ts).
  let { onBack }: { onBack: () => void } = $props();
  opens('screen: licences');

  let text = $state<string | null>(built);
  let failed = $state(false);
  onMount(() => {
    window.scrollTo(0, 0);
    if (text === null)
      fetch('licences.txt')
        .then((r) => (r.ok ? r.text() : Promise.reject()))
        .then((t) => (text = t), () => (failed = true));
  });
</script>

<header>
  <button class="link back" onclick={onBack}>← Back</button>
  <h1>Licences</h1>
  <HelpMenu />
</header>

<main class="licences">
  {#if text !== null}
    <pre>{text}</pre>
  {:else if failed}
    <p>The licences list couldn't be loaded. It's made when the site is built, and is also in the code on GitHub.</p>
  {/if}
</main>

<style>
  header { display: flex; align-items: center; gap: 8px; padding: 12px 24px; border-bottom: 1px solid var(--line); }
  header h1 { flex: 1; margin: 0; font-size: var(--text-l); font-weight: 600; }
  .back { margin-left: -12px; }
  main { max-width: 820px; margin: 0 auto; padding: 28px 24px 96px; }
  pre { margin: 0; font: 12px/1.55 ui-monospace, Consolas, monospace; color: var(--ink-2); white-space: pre-wrap; overflow-wrap: anywhere; }
  p { color: var(--ink-2); }
</style>
