<script lang="ts">
  // Settings > Speed sensors (CR-7; the user: "Yes" to a switch with a Download, 2026-12-08): turns the sensors
  // built into the code on in this browser (lib/sense.ts) and saves what they recorded as a table.
  import { sensors } from '../lib/sense';

  let on = $state(sensors.isOn);
  let count = $state(sensors.readings().length);
  // The count follows the recording while the window is open.
  $effect(() => {
    if (!on) return;
    const timer = setInterval(() => (count = sensors.readings().length), 1000);
    return () => clearInterval(timer);
  });

  function turn(to: boolean) {
    if (to) sensors.on(true);
    else sensors.off();
    on = to;
    count = sensors.readings().length;
  }

  function download() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([sensors.csv()], { type: 'text/csv' }));
    link.download = `speed-sensors-${new Date().toISOString().slice(0, 16).replace(/[-:]/g, '')}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function clear() {
    sensors.clear();
    count = 0;
  }
</script>

<h3 class="next">Speed sensors</h3>
<label class="check"><input type="checkbox" checked={on} onchange={(e) => turn(e.currentTarget.checked)} />
  <span>Record how long things take<small class="help">For finding what is slow on this computer. Records what the app did and for how long, never the script's words or a file's name. Stays on in this browser until turned off.</small></span></label>
{#if count > 0}
  <p class="row"><span>{count.toLocaleString('en')} {count === 1 ? 'reading' : 'readings'}</span>
    <button class="outline" onclick={download}>Download</button>
    <button class="outline" onclick={clear}>Clear</button></p>
{/if}

<style>
  h3 { margin: 0 0 12px; font-size: 13px; font-weight: 600; color: var(--muted); }
  .next { margin-top: 24px; }
  .check { display: flex; gap: 10px; align-items: flex-start; margin: 0 0 10px; font-weight: 400; line-height: 1.4; cursor: pointer; }
  .check input { width: 18px; height: 18px; margin: 1px 0 0; flex: none; accent-color: var(--accent); }
  .check small { display: block; font-size: 13px; color: var(--muted); }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0; font-size: 13px; color: #3d3d3d; }
  .row button { min-height: 36px; padding: 0 12px; font-size: 13px; }
</style>
