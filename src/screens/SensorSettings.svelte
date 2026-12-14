<script lang="ts">
  // Settings > Help and debugging > Speed sensors (CR-7, its own section since ST-2; the user: "Yes" to a switch with a Download, 2026-12-08): turns the sensors
  // built into the code on in this browser (lib/sense.ts) and saves what they recorded as a table.
  import { sensors } from '../lib/sense';
  import { pictures } from '../lib/pictures';

  let on = $state(sensors.isOn);
  let watching = $state(pictures.isOn);
  let count = $state(sensors.readings().length);
  // The count follows the recording while the window is open.
  $effect(() => {
    if (!on) return;
    const timer = setInterval(() => (count = sensors.readings().length), 1000);
    return () => clearInterval(timer);
  });

  function turn(to: boolean) {
    if (to) sensors.on();
    else sensors.off(), pictures.off();
    [on, watching] = [to, pictures.isOn];
    count = sensors.readings().length;
  }

  // The picture sensors (PB-17) put their readings in the same table, so they turn the speed sensors on with them.
  function watch(to: boolean) {
    if (to) pictures.on();
    else pictures.off();
    [on, watching] = [sensors.isOn, to];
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

<label class="check"><input type="checkbox" checked={on} onchange={(e) => turn(e.currentTarget.checked)} />
  <span>Record how long things take<small class="help">For finding what is slow on this computer. Records what the app did and for how long, never the script's words or a file's name. Turns off again when the page is reloaded.</small></span></label>
<label class="check"><input type="checkbox" checked={watching} onchange={(e) => watch(e.currentTarget.checked)} />
  <span>Watch the picture while it plays<small class="help">For finding a frozen picture, a black flash or a late cut in the timeline's preview. Reads a tiny copy of the preview each time it is drawn and keeps numbers only, never the picture. It costs a little, so leave it off when timing other things.</small></span></label>
{#if count > 0}
  <p class="row"><span>{count.toLocaleString('en')} {count === 1 ? 'reading' : 'readings'}</span>
    <button class="outline" onclick={download}>Download</button>
    <button class="outline" onclick={clear}>Clear</button></p>
{/if}

<style>
  .check { display: flex; gap: 10px; align-items: flex-start; margin: 0 0 10px; font-weight: 400; line-height: 1.4; cursor: pointer; }
  .check input { width: 18px; height: 18px; margin: 1px 0 0; flex: none; accent-color: var(--accent); }
  .check small { display: block; font-size: var(--text-m); color: var(--muted); }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0; font-size: var(--text-m); color: var(--ink-2); }
  .row button { min-height: 36px; padding: 0 12px; font-size: var(--text-m); }
</style>
