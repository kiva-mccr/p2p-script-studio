<script lang="ts">
  import Notice from './Notice.svelte';
  import { opens } from '../lib/opening.svelte';
  // Export > Resolve / Premiere (EX-19): the session's layout of the script in time as tracks, markers and captions.
  // The plan is redrawn as the settings change; the media are only made on Save .zip.
  import { download } from '../lib/download';
  import { EDIT, RATES, SIZES, editFps, editFrame, plan } from '../lib/editxml';
  import { editZip } from '../lib/editmedia';
  import { kept } from '../lib/exportkept.svelte';
  import type { ExportSession } from '../lib/exportsession.svelte';
  import { problem } from '../lib/problems';
  import { keep, recall } from '../lib/remember';
  import type { Script } from '../lib/script';
  import EditPreview from './EditPreview.svelte';
  import ExportFrame from './ExportFrame.svelte';
  import FrameChoices from './FrameChoices.svelte';
  import { clipSeconds } from '../lib/cliplength.svelte';

  let { session, script, dir, title, name }: { session: ExportSession; script: Script; dir: FileSystemDirectoryHandle; title: string; name: string } = $props();
  opens('export: Resolve / Premiere', () => !!edited);
  // svelte-ignore state_referenced_locally (the session lasts as long as the export screen)
  session.needTakes();

  let how = $state(kept('export-edit', EDIT));
  // Subtitles became ticked by default (EX-35, 2026-12-19): an older browser's kept "off" is ticked once, then kept.
  if (recall('export-edit-srt') !== 'on') {
    // svelte-ignore state_referenced_locally (set once, before the screen draws)
    how.captions = true;
    keep('export-edit-srt', 'on');
  }
  const edited = $derived(session.laid ? plan(script, session.laid, how, undefined, clipSeconds) : null);
  // Save stays greyed while a Custom box (#217) holds something that isn't a size or a rate.
  const ready = $derived(!!editFrame(how) && !!editFps(how));
  const making = $derived(session.edit.making);
  const leftOut = $derived(session.edit.leftOut);
  const FAILED = "The .zip couldn't be made. If the shared folder is still syncing, wait a moment and try again.";

  async function save() {
    if (!edited || making || !ready) return;
    session.edit.making = true;
    session.edit.leftOut = [];
    session.edit.failed = false;
    try {
      const made = await editZip(dir, edited, title, name, $state.snapshot(how));
      session.edit.leftOut = made.missing;
      download(`${name}.zip`, made.zip);
    } catch (e) {
      problem(FAILED, 'making the Resolve / Premiere zip', e);
      session.edit.failed = true;
    } finally {
      session.edit.making = false;
    }
  }
</script>

<ExportFrame action={making ? 'Making the .zip…' : 'Save .zip'} ready={!!edited?.total && !making && ready} onSave={save}>
  {#snippet preview()}
    {#if edited}
      <EditPreview plan={edited} {how} {name} />
      {#if session.edit.failed}<Notice details={FAILED} --notice-margin="16px 0 0">{FAILED}</Notice>{/if}
      {#if leftOut.length}<Notice --notice-margin="16px 0 0">Saved, but {leftOut.length === 1 ? 'one file' : `${leftOut.length} files`} couldn't be read and {leftOut.length === 1 ? 'is' : 'are'} left out (the editor sees {leftOut.length === 1 ? 'it' : 'them'} offline): {leftOut.join(', ')}.</Notice>{/if}
    {:else}
      <Notice kind="note">Reading the takes…</Notice>
    {/if}
  {/snippet}
  {#snippet settings()}
    <FrameChoices bind:how sizes={SIZES} rates={RATES} group="edit" whole />
    <fieldset class="plain">
      <legend>Collages</legend>
      <label><input type="radio" name="collage" checked={!how.stacked} onchange={() => (how.stacked = false)} /> One picture, side by side</label>
      <label><input type="radio" name="collage" checked={how.stacked} onchange={() => (how.stacked = true)} /> Each picture on its own track</label>
    </fieldset>
    <label><input type="checkbox" bind:checked={how.markers} /> A marker on each row, with its dialogue</label>
    <label><input type="checkbox" bind:checked={how.captions} /> Dialogue as captions (.srt)</label>
  {/snippet}
</ExportFrame>

<style>
</style>
