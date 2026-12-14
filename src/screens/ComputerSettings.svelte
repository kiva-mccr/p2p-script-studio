<script lang="ts">
  // Settings › This computer (AP-76): the folder on this computer (LF-1, `LocalSettings.svelte`) and Speed sensors
  // (CR-7, `SensorSettings.svelte`), and which English the spell check reads (SP-1, `SpellSettings.svelte`). The timeline's videos kept in memory are Settings › Timeline since ST-1.
  import LocalSettings from './LocalSettings.svelte';
  import SensorSettings from './SensorSettings.svelte';
  import SpellSettings from './SpellSettings.svelte';

  // team: the team's folder, which the folder on this computer can't be (or be inside).
  let { team }: { team?: FileSystemDirectoryHandle } = $props();
</script>

<LocalSettings {team} />
<SpellSettings />
<SensorSettings />

