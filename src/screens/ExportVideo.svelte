<script lang="ts">
  import { opens } from '../lib/opening.svelte';
  // Export > Video (SB-3): the same plan as Resolve / Premiere (collages as one picture, no markers), made into an
  // .mp4 here. Rows with no take are silent for their read time, or left out (then the script is laid out again
  // without them). The video being made and the one made are the session's, so they outlive a look at another format.
  import { stillToFind } from '../lib/assets';
  import { captionOf } from '../lib/caption';
  import { clipSeconds } from '../lib/cliplength.svelte';
  import { download } from '../lib/download';
  import { EDIT, RATES, plan } from '../lib/editxml';
  import { kept } from '../lib/exportkept.svelte';
  import type { ExportSession } from '../lib/exportsession.svelte';
  import { problem } from '../lib/problems';
  import type { Row, Script } from '../lib/script';
  import { HOW } from '../lib/subtitles';
  import { layout, shapeOf } from '../lib/timeline';
  import { VIDEO, makeVideo, videoFps, videoFrame } from '../lib/video';
  import { videoText } from '../lib/videotext';
  import CopyDetails from './CopyDetails.svelte';
  import ExportFrame from './ExportFrame.svelte';
  import FrameChoices from './FrameChoices.svelte';
  import VideoPreview from './VideoPreview.svelte';

  // missing: the script's files not in the folder (the Editor's check), for what placeholders still need (#227).
  let { session, script, dir, name, missing }: { session: ExportSession; script: Script; dir: FileSystemDirectoryHandle; name: string; missing: Set<string> } = $props();
  opens('export: Video', () => !!planned);
  // svelte-ignore state_referenced_locally (the session lasts as long as the export screen)
  session.needTakes();

  let how = $state(kept('export-video', VIDEO));
  const subs = kept('export-subtitles', HOW); // the subtitles are cut as Export › Subtitles' settings say
  const shape = $derived(shapeOf(script.front));
  const length = $derived.by(() => {
    const { takes, length } = session;
    if (!takes || !length) return null;
    return how.skip ? (row: Row) => (takes[row.id] ? length(row) : { seconds: 0, take: false }) : length;
  });
  const laid = $derived(how.skip ? (length ? layout(script, length, clipSeconds) : null) : session.laid);
  const planned = $derived(laid ? plan(script, laid, { ...EDIT, stacked: false, markers: false, captions: false }, how.find ? (row) => stillToFind(row, missing) : undefined) : null);
  // Text on the picture (EX-30): Dialogue and On screen start as the timeline's View each time Export opens (the user's
  // pick, 2A), changed here for this export only.
  // svelte-ignore state_referenced_locally (a starting value: the ticks are this screen's own after that)
  let shows = $state(captionOf(script.front));
  const words = $derived(session.takes && laid && length && (shows.dialogue || shows.onScreen)
    ? videoText(script, laid.blocks, length, session.takes, subs, { ...shows, lit: how.lit }) : null);
  const SIZES = [{ id: '720', name: '720p' }, { id: '1080', name: '1080p' }];
  // Save stays greyed while a Custom box (#217) holds something that isn't a size or a rate.
  const ready = $derived(!!videoFrame(how, shape) && !!videoFps(how));
  const video = $derived(session.video);
  const FAILED = "The video couldn't be made. If the shared folder is still syncing, wait a moment and try again.";

  async function save() {
    if (!planned || video.progress !== null || !ready) return;
    const v = session.video; // the session's, so the making carries on if another format is shown meanwhile
    v.progress = 0;
    v.stop = false;
    v.missing = [];
    v.stills = [];
    v.failed = false;
    try {
      const out = await makeVideo(dir, planned, $state.snapshot(how), shape, words, (done) => (v.progress = done), () => v.stop);
      if (out) {
        if (v.made) URL.revokeObjectURL(v.made.url);
        v.made = { url: URL.createObjectURL(out.video), mp4: out.mp4 };
        v.missing = out.missing;
        v.stills = out.stills;
        download(`${name}.${out.mp4 ? 'mp4' : 'webm'}`, out.video);
      }
    } catch (e) {
      problem(FAILED, 'making the video', e);
      v.failed = true;
    } finally {
      v.progress = null;
    }
  }
</script>

<ExportFrame action={video.progress !== null ? 'Making the video…' : 'Save video'} ready={!!planned?.total && video.progress === null && ready} onSave={save}>
  {#snippet preview()}
    {#if planned}
      <VideoPreview plan={planned} {dir} {shape} {how} text={words} {name} made={video.made} progress={video.progress} onStop={() => (video.stop = true)} />
      {#if video.failed}<p class="message left-out" role="alert">{FAILED}<CopyDetails message={FAILED} /></p>{/if}
      {#if video.made && !video.made.mp4}<p class="message left-out">Saved as WebM: this browser can't make MP4 here. It plays in Chrome, Edge and VLC; YouTube takes it too.</p>{/if}
      {#if video.missing.length}<p class="message left-out" role="alert">Saved, but {video.missing.length === 1 ? 'one file' : `${video.missing.length} files`} couldn't be read and {video.missing.length === 1 ? 'shows' : 'show'} as a grey card with {video.missing.length === 1 ? 'its' : 'their'} name: {video.missing.join(', ')}.</p>{/if}
      {#if video.stills.length}<p class="message left-out" role="alert">Saved, but this browser can't play {video.stills.length === 1 ? 'one video' : `${video.stills.length} videos`}, so {video.stills.length === 1 ? 'it' : 'they'} won't move: {video.stills.join(', ')}. Phones often record in HEVC (H.265); saving a copy as H.264 MP4 makes it play.</p>{/if}
    {:else}
      <p class="message">Reading the takes…</p>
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
      <legend>Rows with no take</legend>
      <label><input type="radio" name="notake" checked={!how.skip} onchange={() => (how.skip = false)} /> Silent, for their read time</label>
      <label><input type="radio" name="notake" checked={how.skip} onchange={() => (how.skip = true)} /> Left out</label>
    </fieldset>
    <label><input type="checkbox" bind:checked={how.sound} /> Keep videos' own sound, under the voice</label>
    <label><input type="checkbox" bind:checked={how.find} /> Say what's still to find on placeholders</label>
  {/snippet}
</ExportFrame>

<style>
  .message.left-out { margin-top: 16px; }
  label.under { padding-left: 26px; }
</style>
