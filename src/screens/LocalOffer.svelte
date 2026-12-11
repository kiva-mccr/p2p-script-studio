<script lang="ts">
  // The offer of a folder on this computer (LF-1), shown once after the team's folder opens: Choose a folder… or
  // Skip for now. Settings › This computer has it afterwards.
  import { chooseLocal, skipLocal } from '../lib/localfolder.svelte';
  import { problem } from '../lib/problems';
  import CopyDetails from './CopyDetails.svelte';
  import LocalWhy from './LocalWhy.svelte';

  let { team, onDone }: { team: FileSystemDirectoryHandle; onDone: () => void } = $props();
  let error = $state('');

  async function choose() {
    error = '';
    try {
      error = await chooseLocal(team);
      if (!error) onDone();
    } catch (e) {
      error = problem("That folder couldn't be opened. Try again, or pick a different folder.", 'opening the folder on this computer', e);
    }
  }

  function skip() {
    skipLocal();
    onDone();
  }
</script>

<main>
  <div class="box">
    <h1>One more, if you like</h1>
    <section>
      <h2>A folder on this computer <span>(optional)</span></h2>
      <LocalWhy />
      <button class="primary" onclick={choose}>Choose a folder…</button>
    </section>
    <button class="link" onclick={skip}>Skip for now</button>
    {#if error}<p class="error" role="alert">{error}<CopyDetails message={error} /></p>{/if}
  </div>
</main>

<style>
  main { display: flex; justify-content: center; padding: 16vh 16px 96px; }
  .box { width: 100%; max-width: 440px; display: flex; flex-direction: column; align-items: center; gap: 20px; text-align: center; }
  h1 { margin: 0; font-size: var(--text-7xl); font-weight: 600; letter-spacing: -0.01em; }
  section { width: 100%; box-sizing: border-box; display: flex; flex-direction: column; align-items: flex-start; gap: 0;
    padding: 20px; border: 1px solid var(--line); border-radius: var(--radius-xl); text-align: left; }
  h2 { margin: 0 0 10px; font-size: var(--text-xl); font-weight: 600; }
  h2 span { font-weight: 400; color: var(--muted); }
  .primary { margin-top: 16px; }
  .error { margin: 0; font-size: var(--text-l); color: var(--danger); }
</style>
