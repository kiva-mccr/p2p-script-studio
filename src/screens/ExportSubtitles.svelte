<script lang="ts">
  import { opens } from '../lib/opening.svelte';
  // Export > Subtitles (CC-1, EX-5): the settings, and Save for the file `Subtitles.svelte` (the middle) makes from
  // the finished video or from the session's layout of the script in time.
  import { download } from '../lib/download';
  import { kept } from '../lib/exportkept.svelte';
  import type { ExportSession } from '../lib/exportsession.svelte';
  import type { Script } from '../lib/script';
  import { HOW } from '../lib/subtitles';
  import ExportFrame from './ExportFrame.svelte';
  import Subtitles from './Subtitles.svelte';

  let { session, script, dir, name }: { session: ExportSession; script: Script; dir: FileSystemDirectoryHandle; name: string } = $props();
  opens('export: Subtitles');
  // svelte-ignore state_referenced_locally (the session lasts as long as the export screen)
  session.needTakes();

  const how = kept('export-subtitles', HOW);
  let out = $state<{ text: string; count: number } | null>(null);
  const inTime = $derived(session.laid && session.length ? { blocks: session.laid.blocks, length: session.length } : null);
</script>

<ExportFrame action={`Save .${how.file}`} ready={!!out} onSave={() => out && download(`${name}.${how.file}`, out.text)}>
  {#snippet preview()}
    <Subtitles {script} {dir} {how} {inTime} bind:out />
  {/snippet}
  {#snippet settings()}
    <fieldset>
      <legend>Timed from</legend>
      <label><input type="radio" name="subsfrom" checked={how.from === 'video'} onchange={() => (how.from = 'video')} /> The finished video</label>
      <label><input type="radio" name="subsfrom" checked={how.from === 'timeline'} onchange={() => (how.from = 'timeline')} /> The script's timeline (no video yet)</label>
    </fieldset>
    <fieldset>
      <legend>Each subtitle</legend>
      <label class="number"><input type="number" min="1" max="2" bind:value={how.lines} /> lines at most</label>
      <label class="number"><input type="number" min="20" max="60" bind:value={how.perLine} /> letters a line</label>
      <label class="number"><input type="number" min="10" max="30" bind:value={how.cps} /> letters a second to read</label>
    </fieldset>
    {#if how.from === 'video'}<label><input type="checkbox" bind:checked={how.spell} /> Spell words as the script does where they sound the same</label>{/if}
    <fieldset class="plain">
      <legend>File</legend>
      <label><input type="radio" name="substype" checked={how.file === 'srt'} onchange={() => (how.file = 'srt')} /> .srt (YouTube, Resolve, Premiere)</label>
      <label><input type="radio" name="substype" checked={how.file === 'vtt'} onchange={() => (how.file = 'vtt')} /> .vtt (web players)</label>
    </fieldset>
    {#if how.from === 'video'}<p class="kept help">Heard on this computer: the video never leaves it. What was heard and your changes are kept in this browser.</p>{/if}
  {/snippet}
</ExportFrame>

<style>
  label.number input { width: 64px; min-height: 32px; padding: 0 6px; border: 1px solid var(--line-strong); border-radius: var(--radius-m); font: inherit; }
</style>
