<script lang="ts">
  import Window from './Window.svelte';
  import CopyIcon from './CopyIcon.svelte';
  import { glide } from '../lib/glide';
  import { opens } from '../lib/opening.svelte';
  import { download } from '../lib/download';
  import { CALC_BRIEF, CALC_STARTER } from '../lib/calcstarter';

  // Build a calculator (WK-1, the mock-up Kiva agreed 2026-12-13: a brief and a starter file): the rules of the
  // locked box as a brief to paste into an assistant or hand to a person, and a blank calculator that keeps them.
  let { onClose }: { onClose: () => void } = $props();
  opens('window: Build a calculator');

  let copied = $state<'' | 'Copied' | "Couldn't copy: select the brief and copy it">('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(CALC_BRIEF);
      copied = 'Copied';
    } catch {
      copied = "Couldn't copy: select the brief and copy it";
    }
  }
</script>

<Window labelledby="calc-help-title" width={640} {onClose}>
  {#snippet top()}
    <h2 id="calc-help-title">Build a calculator</h2>
  {/snippet}
  <div class="body">
    <p>A calculator or simulation is one .html file a page shows with <code>![[name.html]]</code>. Paste this brief into Claude or another assistant, or hand it to whoever is writing one.</p>
    <pre {@attach glide}>{CALC_BRIEF}</pre>
    <div class="acts">
      <button class="dark small" onclick={copy}><CopyIcon done={copied === 'Copied'} /> Copy the brief</button>
      <button class="outline small" onclick={() => download('calculator-starter.html', CALC_STARTER)}>Get the starter file</button>
      <span aria-live="polite">{copied}</span>
    </div>
    <p class="help">The starter file is a blank calculator with one slider, one canvas and a working Download picture button. It follows every rule above, so only the sums and the drawing are left to fill in. Put the finished file on a page with + Add a file.</p>
  </div>
</Window>

<style>
  .body { display: flex; flex-direction: column; gap: 12px; padding: 12px 24px 24px; font-size: var(--text-l); }
  p { margin: 0; }
  pre { margin: 0; padding: 12px 14px; max-height: 46vh; overflow: auto; white-space: pre-wrap; background: var(--surface-sunken); border: 1px solid var(--line);
    border-radius: var(--radius-m); font-size: var(--text-s); line-height: 1.55; }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: var(--text-m); color: var(--muted); }
  .acts button { display: inline-flex; align-items: center; gap: 6px; }
  .help { font-size: var(--text-m); color: var(--muted); }
</style>
