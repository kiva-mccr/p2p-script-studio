<script lang="ts">
  // Settings › General (AP-76): Screen (Hide help text, AP-43, board 64) and Read time (the speaking speed, AP-12).
  // voiceWpm: the script's takes' speed together, offered as the speed (0 with no takes).
  import { helpHidden, hideHelp } from '../lib/helptext';
  import { setSpeed, speaking } from '../lib/readtime.svelte';

  let { voiceWpm = 0 }: { voiceWpm?: number } = $props();
  let hidingHelp = $state(helpHidden());
</script>

<h4>Screen</h4>
<label class="check"><input type="checkbox" checked={hidingHelp} onchange={(e) => hideHelp((hidingHelp = e.currentTarget.checked))} />
  <span>Hide help text<small>The grey lines that explain how things work. For people who know the app.</small></span></label>
<h4>Read time</h4>
<label for="speed">Speaking speed</label>
<div class="speed">
  <button class="step" aria-label="Slower" onclick={() => setSpeed(speaking.wpm - 10)}>−</button>
  <input id="speed" type="number" min="60" max="400" step="5" value={speaking.wpm}
    onchange={(e) => { setSpeed(Number(e.currentTarget.value)); e.currentTarget.value = String(speaking.wpm); }} />
  <button class="step" aria-label="Faster" onclick={() => setSpeed(speaking.wpm + 10)}>+</button>
  <span>words a minute</span>
</div>
<p class="hint help">150 is a calm speaking speed. The teleprompter uses this speed too.</p>
{#if voiceWpm && voiceWpm !== speaking.wpm}
  <p class="hint takes">Your takes average {voiceWpm} words a minute.
    <button class="outline use" onclick={() => setSpeed(voiceWpm)}>Use {voiceWpm}</button></p>
{/if}

<style>
  label { display: block; margin-bottom: 6px; font-size: var(--text-l); font-weight: 500; }
  .check { display: flex; gap: 10px; align-items: flex-start; margin: 0 0 10px; font-weight: 400; line-height: 1.4; cursor: pointer; }
  .check input { width: 18px; height: 18px; margin: 1px 0 0; flex: none; accent-color: var(--accent); }
  .check small { display: block; font-size: var(--text-m); color: var(--muted); }
  .speed { display: flex; align-items: center; gap: 10px; font-size: var(--text-l); color: var(--ink-2); }
  .step { min-width: 44px; min-height: 44px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); background: var(--white); font-size: var(--text-2xl); }
  .step:hover { background: var(--tray); }
  #speed { width: 90px; min-height: 44px; box-sizing: border-box; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-l);
    font: inherit; font-size: var(--text-l); }
  .takes { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; color: var(--ink-2); }
  .use { min-height: 36px; padding: 0 12px; font-size: var(--text-m); }
</style>
