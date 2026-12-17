<script lang="ts">
  import Notice from './Notice.svelte';
  import { opens } from '../lib/opening.svelte';
  // Export > Video (SB-3): the same plan as Resolve / Premiere (collages as one picture, no markers), made into an
  // .mp4 here. Rows with dialogue but no take are silent for as long as on the timeline, or left out (then the script
  // is laid out again without them; silent rows and rows given a length by hand stay, KP-38). The video being made and the one made are the session's, so they outlive a look at another format.
  import { captionOf } from '../lib/caption';
  import { RATES } from '../lib/editxml';
  import { kept } from '../lib/exportkept.svelte';
  import type { ExportSession } from '../lib/exportsession.svelte';
  import type { Script } from '../lib/script';
  import { VIDEO } from '../lib/video';
  import { VIDEO_FAILED as FAILED, VideoMake } from '../lib/videomake.svelte';
  import ExportFrame from './ExportFrame.svelte';
  import FrameChoices from './FrameChoices.svelte';
  import VideoPreview from './VideoPreview.svelte';

  // missing: the script's files not in the folder (the Editor's check), for what placeholders still need (#227).
  let { session, script, dir, name, missing }: { session: ExportSession; script: Script; dir: FileSystemDirectoryHandle; name: string; missing: Set<string> } = $props();
  opens('export: Video', () => !!planned);
  // svelte-ignore state_referenced_locally (the session lasts as long as the export screen)
  session.needTakes();

  let how = $state(kept('export-video', VIDEO));
  // Text on the picture (EX-30): Dialogue and On screen start as the timeline's View each time Export opens (the user's
  // pick, 2A), changed here for this export only.
  // svelte-ignore state_referenced_locally (a starting value: the ticks are this screen's own after that)
  let shows = $state(captionOf(script.front));
  // The plan, the text and Save (lib/videomake.svelte.ts), shared with Published video.
  const make = new VideoMake(() => ({ session, script, dir, name, missing, how, shows }));
  const planned = $derived(make.planned);
  const shape = $derived(make.shape);
  const words = $derived(make.words);
  const SIZES = [{ id: '720', name: '720p' }, { id: '1080', name: '1080p' }];
  const video = $derived(session.video);
</script>

<ExportFrame action={video.progress !== null ? 'Making the video…' : 'Save video'} ready={make.can} onSave={() => make.save()}>
  {#snippet preview()}
    {#if planned}
      <VideoPreview plan={planned} {dir} {shape} {how} text={words} {name} made={video.made} progress={video.progress} onStop={() => (video.stop = true)} />
      {#if video.failed}<Notice details={FAILED} --notice-margin="16px 0 0">{FAILED}</Notice>{/if}
      {#if video.made && !video.made.mp4}<Notice kind="note" --notice-margin="16px 0 0">Saved as WebM: this browser can't make MP4 here. It plays in Chrome, Edge and VLC; YouTube takes it too.</Notice>{/if}
      {#if video.missing.length}<Notice --notice-margin="16px 0 0">Saved, but {video.missing.length === 1 ? 'one file' : `${video.missing.length} files`} couldn't be read and {video.missing.length === 1 ? 'shows' : 'show'} as a grey card with {video.missing.length === 1 ? 'its' : 'their'} name: {video.missing.join(', ')}.</Notice>{/if}
      {#if video.stills.length}<Notice --notice-margin="16px 0 0">Saved, but this browser can't play {video.stills.length === 1 ? 'one video' : `${video.stills.length} videos`}, so {video.stills.length === 1 ? 'it' : 'they'} won't move: {video.stills.join(', ')}. Phones often record in HEVC (H.265); saving a copy as H.264 MP4 makes it play.</Notice>{/if}
    {:else}
      <Notice kind="note">Reading the takes…</Notice>
    {/if}
  {/snippet}
  {#snippet settings()}
    <FrameChoices bind:how sizes={SIZES} rates={RATES} group="video">
      {#snippet underSize()}
        {#if how.size !== 'custom'}<p class="kept help">{shape === 'upright' ? 'Upright' : 'Wide'}, as set under View on the timeline at the bottom of Write.</p>{/if}
      {/snippet}
    </FrameChoices>
    <fieldset class="plain">
      <legend>Text on the picture</legend>
      <label><input type="checkbox" bind:checked={shows.dialogue} /> Dialogue, as subtitles at the foot</label>
      {#if shows.dialogue}<label class="under"><input type="checkbox" bind:checked={how.lit} /> Light the word being said</label>{/if}
      <label><input type="checkbox" bind:checked={shows.onScreen} /> On screen, at the top</label>
      <p class="kept help">Starts as set under View on the timeline. The subtitles are cut as Subtitles (.srt) sets them; a word is lit only where its take was heard.</p>
    </fieldset>
    <fieldset class="plain">
      <legend>Rows with dialogue but no take</legend>
      <label><input type="radio" name="notake" checked={!how.skip} onchange={() => (how.skip = false)} /> Silent, as long as on the timeline</label>
      <label><input type="radio" name="notake" checked={how.skip} onchange={() => (how.skip = true)} /> Left out</label>
    </fieldset>
    <label><input type="checkbox" bind:checked={how.sound} /> Keep videos' own sound, under the voice</label>
    <label><input type="checkbox" bind:checked={how.find} /> Say what's still to find on placeholders</label>
  {/snippet}
</ExportFrame>

<style>
  label.under { padding-left: 26px; }
</style>
