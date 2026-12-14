<script lang="ts">
  import Icon from './Icon.svelte';
  import IcMinus from '@lucide/svelte/icons/minus';
  import IcPlus from '@lucide/svelte/icons/plus';
  // Settings › Speaking speed (ST-1; General's Read time until then): the speed the read time is worked out at (AP-12).
  // voiceWpm: the script's takes' speed together, offered as the speed (0 with no takes).
  import { setSpeed, speaking } from '../lib/readtime.svelte';

  let { voiceWpm = 0 }: { voiceWpm?: number } = $props();
</script>

<label for="speed">Words a minute</label>
<div class="speed">
  <button class="step" aria-label="Slower" onclick={() => setSpeed(speaking.wpm - 10)}><Icon of={IcMinus} /></button>
  <input id="speed" type="number" min="60" max="400" step="5" value={speaking.wpm}
    onchange={(e) => { setSpeed(Number(e.currentTarget.value)); e.currentTarget.value = String(speaking.wpm); }} />
  <button class="step" aria-label="Faster" onclick={() => setSpeed(speaking.wpm + 10)}><Icon of={IcPlus} /></button>
</div>
<p class="hint help">150 is a calm speaking speed. The teleprompter uses this speed too.</p>
{#if voiceWpm && voiceWpm !== speaking.wpm}
  <p class="hint takes">Your takes average {voiceWpm} words a minute.
    <button class="outline use" onclick={() => setSpeed(voiceWpm)}>Use {voiceWpm}</button></p>
{/if}

<style>
  label { display: block; margin-bottom: 6px; font-size: var(--text-l); font-weight: 500; }
  .speed { display: flex; align-items: center; gap: 10px; font-size: var(--text-l); color: var(--ink-2); }
  .step { min-width: 44px; min-height: 44px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); background: var(--white); font-size: var(--text-2xl); }
  .step:hover { background: var(--tray); }
  #speed { width: 90px; min-height: 44px; box-sizing: border-box; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-l);
    font: inherit; font-size: var(--text-l); }
  .takes { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; color: var(--ink-2); }
  .use { min-height: 36px; padding: 0 12px; font-size: var(--text-m); }
</style>
