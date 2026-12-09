<script lang="ts">
  import { opens } from '../lib/opening.svelte';
  // Export > Voice-over (EX-11, #237): every row's take joined in one .mp3 or .wav. The takes and the file being made
  // are the session's (lib/exportsession.svelte.ts), so they are still there after a look at another format.
  import { sizeText } from '../lib/comments';
  import { download } from '../lib/download';
  import { numbered } from '../lib/exported';
  import type { ExportSession } from '../lib/exportsession.svelte';
  import { KBPS } from '../lib/mp3';
  import type { Script } from '../lib/script';
  import { RATE, VOICE_FAILED } from '../lib/voicejoin.svelte';
  import CopyDetails from './CopyDetails.svelte';
  import ExportFrame from './ExportFrame.svelte';
  import VoicePreview from './VoicePreview.svelte';

  let { session, script, name }: { session: ExportSession; script: Script; name: string } = $props();
  opens('export: Voice-over', () => !!voice.saved);
  const voice = $derived(session.voice);
  const how = $derived(session.voiceHow);
  const type = $derived(how.mp3 ? 'mp3' : 'wav');
  const rows = $derived(numbered(script).map((r) => r.row));
</script>

<ExportFrame action={voice.clips?.length && !voice.saved ? `Making the .${type}…` : `Save .${type}`} ready={!!voice.saved}
  onSave={() => voice.saved && download(`${name} voice-over.${type}`, voice.saved)}>
  {#snippet preview()}
    <p class="caption"><span data-hide>{name}</span> voice-over.{how.mp3 ? `mp3 · 48 kHz mono · ${KBPS} kbps` : 'wav · 48 kHz mono'}{voice.saved ? ` · ${sizeText(voice.saved.size)}` : ''}</p>
    {#if voice.failed}
      <p class="message" role="alert">{VOICE_FAILED}<CopyDetails message={VOICE_FAILED} /></p>
    {:else if !voice.clips}
      <p class="message">Putting the takes together…</p>
    {:else if !voice.clips.length}
      <p class="message" role="alert">No voice-over has been recorded yet. Record a take with the mic beside a row first.</p>
    {:else}
      <VoicePreview {rows} lined={voice.lined} gap={voice.gap} rate={RATE} sound={voice.sound} />
      <p class="caption">{voice.clips.length} of {rows.length} rows have a take{voice.missing ? `; the other ${voice.missing === 1 ? 'is' : `${voice.missing} are`} ${how.silence ? 'silent for their read time' : 'left out'}` : ''}. Click a row to hear it.</p>
    {/if}
  {/snippet}
  {#snippet settings()}
    <fieldset class="plain">
      <legend>File type</legend>
      <label><input type="radio" name="voicetype" checked={how.mp3} onchange={() => (how.mp3 = true)} /> .mp3 (about a tenth the size)</label>
      <label><input type="radio" name="voicetype" checked={!how.mp3} onchange={() => (how.mp3 = false)} /> .wav (full quality, bigger)</label>
    </fieldset>
    <label><input type="checkbox" bind:checked={how.gap} /> Half a second between takes</label>
    <label><input type="checkbox" bind:checked={how.silence} /> Silence for rows with no take</label>
  {/snippet}
</ExportFrame>

<style>
  .caption:not(:first-child) { margin-top: 8px; }
</style>
