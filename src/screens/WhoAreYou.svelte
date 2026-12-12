<script lang="ts">
  // "Is that you?" (ME-1): the name this browser has is the earlier name of someone in the folder, so what it
  // writes would show as theirs. Either this is them on another computer (one press takes their new name), or it
  // is someone else with the same name, who types another. Nothing is written to the folder either way.
  import { opens } from '../lib/opening.svelte';
  import { who } from '../lib/who.svelte';
  import Notice from './Notice.svelte';
  import PersonDot from './PersonDot.svelte';
  import Window from './Window.svelte';

  let { name, now, onName, onClose }: { name: string; now: string; onName: (name: string) => void; onClose: () => void } = $props();
  opens('window: Is that you?');
  let other = $state(false);
  let typed = $state('');
  let problem = $state('');

  function use(e: SubmitEvent) {
    e.preventDefault();
    const clean = typed.trim().replace(/\s+/g, ' ');
    problem = clean.toLowerCase() === name.trim().toLowerCase() ? `${name} is the name ${now} had before. Type a different one.` : who.refused(clean);
    if (!problem) onName(clean);
  }
</script>

<Window labelledby="whoareyou-title" width={480} {onClose}>
  {#snippet top()}
    <h2 id="whoareyou-title">Is that you?</h2>
  {/snippet}
  <div class="body">
    <p><PersonDot name={now} /> <b data-hide>{name}</b> is now called <b data-hide>{now}</b> in this folder.</p>
    {#if !other}
      <div class="acts">
        <button class="dark" onclick={() => onName(now)}>I'm <span data-hide>{now}</span></button>
        <button class="outline" onclick={() => (other = true)}>I'm someone else</button>
      </div>
      <p class="hint help">This computer still has the earlier name. Taking the new one keeps your comments and saves yours.</p>
    {:else}
      <form novalidate onsubmit={use}>
        <label for="whoareyou-name">Your name</label>
        <div class="acts">
          <input id="whoareyou-name" type="text" maxlength="40" autocomplete="off" data-hide bind:value={typed} />
          <button class="dark">Use this name</button>
        </div>
      </form>
      {#if problem}<Notice --notice-margin="10px 0 0">{problem}</Notice>{/if}
      <p class="hint help">A name of your own keeps your work apart from theirs.</p>
    {/if}
  </div>
</Window>

<style>
  .body { padding: 16px 20px 20px; font-size: var(--text-l); line-height: 1.5; }
  p { margin: 0; }
  .acts { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
  button { min-height: 44px; padding: 0 16px; font-size: var(--text-l); }
  label { display: block; margin-top: 14px; font-weight: 500; }
  .acts input { flex: 1; min-width: 160px; min-height: 44px; box-sizing: border-box; padding: 0 12px; border: 1px solid var(--line-strong);
    border-radius: var(--radius-l); font: inherit; font-size: var(--text-l); }
  form .acts { margin-top: 6px; }
  .hint { margin-top: 12px; font-size: var(--text-m); color: var(--muted); }
</style>
