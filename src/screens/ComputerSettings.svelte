<script lang="ts">
  // Settings › This computer (AP-76): the folder on this computer (LF-1, `LocalSettings.svelte`), the cap on the
  // timeline's videos kept in memory (PF-22, lib/videokeep.svelte.ts) and Speed sensors (CR-7, `SensorSettings.svelte`).
  import { MEMORY_MAX, MEMORY_MB, setVideoMemory, videoMemory } from '../lib/videokeep.svelte';
  import LocalSettings from './LocalSettings.svelte';
  import SensorSettings from './SensorSettings.svelte';

  // team: the team's folder, which the folder on this computer can't be (or be inside).
  let { team }: { team?: FileSystemDirectoryHandle } = $props();
</script>

<LocalSettings {team} />
<h4>Timeline</h4>
<label for="video-memory">Videos kept in memory</label>
<div class="speed">
  <input id="video-memory" type="number" min="0" max={MEMORY_MAX} step="100" value={videoMemory.mb}
    onchange={(e) => { setVideoMemory(Number(e.currentTarget.value)); e.currentTarget.value = String(videoMemory.mb); }} />
  <span>MB</span>
</div>
<p class="hint help">While a script is open its videos are copied into memory, so the timeline plays without waiting on the shared folder. Past this, they play from the folder. {MEMORY_MB} to start; 0 turns it off.</p>
<SensorSettings />

<style>
  label { display: block; margin-bottom: 6px; font-size: 14px; font-weight: 500; }
  .speed { display: flex; align-items: center; gap: 10px; font-size: 14px; color: #3d3d3d; }
  #video-memory { width: 90px; min-height: 44px; box-sizing: border-box; padding: 0 12px; border: 1px solid #d0d0d0; border-radius: 8px;
    font: inherit; font-size: 14px; }
  .hint { margin: 8px 0 0; font-size: 13px; line-height: 1.5; color: var(--muted); }
</style>
