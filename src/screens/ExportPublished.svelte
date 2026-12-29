<script lang="ts">
  import Icon from './Icon.svelte';
  import IcCheck from '@lucide/svelte/icons/check';
  import IcInfo from '@lucide/svelte/icons/info';
  import Notice from './Notice.svelte';
  import { opens } from '../lib/opening.svelte';
  // Export › Published video (YT-1, the mock-up https://claude.ai/artifact/3hk5U9Nvq1PeymSyvmzU7N): the video's title,
  // description, thumbnail and link, kept beside the script as video.md and saved as typed; the files to upload, made
  // as Video and Subtitles last were; and Publish, which moves the script's status to Published by hand. Nothing is
  // sent to a video site or read from one, and no site is named.
  import { captionOf } from '../lib/caption';
  import { download } from '../lib/download';
  import { kept } from '../lib/exportkept.svelte';
  import type { ExportSession } from '../lib/exportsession.svelte';
  import { saidInTime, timedWords } from '../lib/exported';
  import { chapterLines, creditLines, publishedOn, webLink, withLines } from '../lib/published';
  import type { Script } from '../lib/script';
  import { timelineFile } from '../lib/subtitles';
  import { clock } from '../lib/time';
  import { VIDEO, videoFrame } from '../lib/video';
  import { VIDEO_FAILED, VideoMake } from '../lib/videomake.svelte';
  import { VIDEO_UNREAD, VIDEO_UNSAVED, type VideoPage } from '../lib/videopage.svelte';
  import { videoPage, type Lost } from '../lib/videokept';
  import CopyDetails from './CopyDetails.svelte';
  import CopyIcon from './CopyIcon.svelte';
  import ExportFrame from './ExportFrame.svelte';
  import Spin from './Spin.svelte';
  import Thumbnail from './Thumbnail.svelte';
  import ThumbnailPick from './ThumbnailPick.svelte';

  // published: the script's status is Published. branch: the branch worked in ('' for script.md).
  // onPublish, onUnpublish: the Editor's, which save the status and write History's entry; true once saved.
  let { page, session, script, dir, name, missing, published, branch, elsewhere = '', onPublish, onUnpublish, onSubtitles }: {
    page: VideoPage; session: ExportSession; script: Script; dir: FileSystemDirectoryHandle; name: string; missing: Set<string>;
    elsewhere?: string; // another branch is the published one (YT-1c), named: Publish waits for Unpublish there
    published: boolean; branch: string; onPublish: (link: string) => Promise<boolean>; onUnpublish: () => Promise<boolean>;
    onSubtitles: () => void;
  } = $props();
  opens('export: Published video', () => page.state !== 'reading');
  // svelte-ignore state_referenced_locally (the session lasts as long as the export screen)
  session.needTakes();

  const video = $derived(page.video);
  const open = $derived(page.state !== 'reading' && page.state !== 'unread' && page.state !== 'away'); // the fields can be typed in
  // Closed by the drive's going or coming back, the page is opened again (KP-119).
  $effect(() => {
    videoPage.open = dir.name;
    return () => (videoPage.open = '');
  });
  const link = $derived(webLink(video.link));
  const fileName = (path: string) => path.split('/').pop() ?? path;

  // The files to upload are made with the settings last used in Export › Video and Export › Subtitles.
  const how = kept('export-video', VIDEO);
  // svelte-ignore state_referenced_locally (as Export › Video starts: the timeline's View)
  const shows = captionOf(script.front);
  const make = new VideoMake(() => ({ session, script, dir, name, missing, how, shows }));
  const frame = $derived(videoFrame(how, make.shape));
  const making = $derived(session.video.progress);
  const subs = $derived(make.subs);
  const subtitles = $derived(session.laid && session.length ? timelineFile(timedWords(saidInTime(script, session.laid.blocks, session.length)), subs) : null);
  const length = $derived(session.laid ? clock(session.laid.total) : '');

  let copied = $state('');
  async function copy(what: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      copied = what;
    } catch {
      copied = 'failed';
    }
    setTimeout(() => (copied = ''), 1500);
  }
  function add(lines: string) {
    page.video.description = withLines(video.description, lines);
    page.changed();
  }

  let picking = $state(false);
  $effect(() => {
    if (!open) picking = false; // locked under the open window: a picture picked now couldn't be saved
  });
  let busy = $state(false);
  let failed = $state('');
  const NOT_PUBLISHED = "It couldn't be published. If the shared folder is busy, wait a moment and try again.";
  const NOT_UNPUBLISHED = "It couldn't be unpublished. If the shared folder is busy, wait a moment and try again.";
  // Publish: what is typed is saved first, then the status and History's entry (the Editor), then the date here.
  async function publish(on: boolean) {
    if (busy || (on && !link)) return;
    busy = true;
    failed = '';
    try {
      await page.save();
      if (page.state === 'failed' || page.state === 'away') return;
      if (!(await (on ? onPublish(link) : onUnpublish()))) return void (failed = on ? NOT_PUBLISHED : NOT_UNPUBLISHED);
      await page.stand(on ? new Date().toISOString().replace(/\.\d+Z$/, 'Z') : '', on ? branch : '');
    } finally {
      busy = false;
    }
  }
</script>

<ExportFrame heading="Published video" remembered={false} wide action={busy ? 'Publishing…' : 'Publish'} ready={open && !!link && !busy} onSave={() => publish(true)}
  done={published ? done : elsewhere ? there : undefined}>
  {#snippet preview()}
    <div class="middle">
      <div class="notice" role="note">
        <Icon of={IcInfo} size={24} />
        <div>
          <strong>Nothing here is uploaded for you</strong>
          <span>The app never signs in to a video site or reads from one. You upload the files there yourself, copy the title and description across, then paste the video's link back here.</span>
        </div>
      </div>
      {#if page.state === 'unread'}
        <Notice>{VIDEO_UNREAD}<CopyDetails message={VIDEO_UNREAD} /> <button class="outline small" onclick={() => page.read()}>Try again</button></Notice>
      {:else}
        <div class="shown" aria-label="How it will read">
          <div class="thumb">
            {#if video.thumbnail}<Thumbnail {dir} path={video.thumbnail} />{:else}<span class="none">No thumbnail chosen yet</span>{/if}
            {#if length}<span class="length">{length}</span>{/if}
          </div>
          <div class="title" class:empty={!video.title} data-hide>{video.title || 'No title yet'}</div>
          {#if video.description}<div class="description" data-hide>{video.description}</div>{/if}
          <div class="foot">
            {#if link}<a href={link} target="_blank" rel="noopener" data-hide>{link}</a>{:else}<span>No link yet</span>{/if}
            {#if subtitles}<span>Subtitles: {subtitles.count === 1 ? '1 line' : `${subtitles.count} lines`}</span>{/if}
          </div>
        </div>
      {/if}
    </div>
  {/snippet}
  {#snippet settings()}
    <div class="saved" role="status">
      {#if page.state === 'failed'}<span class="bad">{VIDEO_UNSAVED}<CopyDetails message={VIDEO_UNSAVED} /></span>
      {:else if page.state === 'away'}<span>The drive can't be reached, so the video's page can't be changed until it is back.{#if page.waiting}{' '}Your last change is kept and is saved then.{/if}</span>
      {:else if page.state === 'saving'}<span class="saving"><Spin /> Saving…</span>
      {:else if page.state === 'saved'}<span class="ok"><Icon of={IcCheck} size={16} />Saved</span><span class="quiet">for everyone, as you type</span>
      {:else}<span class="saving"><Spin after={300} /> Reading…</span>{/if}
    </div>
    <div class="field">
      <div class="head"><label for="video-title">Title</label>{@render count(video.title, 'title')}</div>
      <input id="video-title" disabled={!open} bind:value={page.video.title} oninput={() => page.changed()} data-hide />
      {@render yours('title')}
    </div>
    <div class="field">
      <div class="head"><label for="video-description">Description</label>{@render count(video.description, 'description')}</div>
      <textarea id="video-description" rows="6" disabled={!open} bind:value={page.video.description} oninput={() => page.changed()} data-hide></textarea>
      {@render yours('description')}
      <div class="adds">
        <button class="add" disabled={!open || !session.laid?.lanes.length} title={session.laid && !session.laid.lanes.length ? 'This script has no sections' : undefined}
          onclick={() => add(chapterLines(session.laid?.lanes ?? []))}>Add chapters from the sections</button>
        <button class="add" disabled={!open || !creditLines(script.front)} title={creditLines(script.front) ? undefined : 'This script has no credits yet'}
          onclick={() => add(creditLines(script.front))}>Add the credits</button>
      </div>
      {#if copied === 'failed'}<Notice small>Couldn't copy. Try again.</Notice>{/if}
    </div>
    <div class="files">
      <span class="group">Files to upload</span>
      <div class="file">
        <span class="what">Video</span>
        <span class="how">{making !== null ? `Making it… ${Math.round(making * 100)}%` : ['.mp4', length, frame ? `${frame.width}×${frame.height}` : ''].filter(Boolean).join(' · ')}</span>
        <button class="outline small" disabled={!make.can} onclick={() => make.save()}>Save…</button>
      </div>
      {#if session.video.failed}<Notice details={VIDEO_FAILED}>{VIDEO_FAILED}</Notice>{/if}
      <div class="file">
        <span class="what">Subtitles</span>
        {#if subs.from === 'video'}
          <span class="how">.{subs.file} · from the finished video</span>
          <button class="outline small" onclick={onSubtitles}>Open Subtitles</button>
        {:else}
          <span class="how">.{subs.file} · from the timeline</span>
          <button class="outline small" disabled={!subtitles} onclick={() => subtitles && download(`${name}.${subs.file}`, subtitles.text)}>Save…</button>
        {/if}
      </div>
      <div class="file">
        <span class="what">Thumbnail</span>
        <span class="how">{#if video.thumbnail}<span data-hide>{fileName(video.thumbnail)}</span>{:else}None chosen{/if}</span>
        <button class="outline small" disabled={!open} onclick={() => (picking = true)}>Choose…</button>
      </div>
      {@render yours('thumbnail')}
      <p class="kept help">Made with the settings you last used in Video and in Subtitles.</p>
    </div>
    <div class="field">
      <label for="video-link">Link to the video <span class="star" aria-hidden="true">*</span> <span class="needed">needed to publish</span></label>
      <input id="video-link" type="url" inputmode="url" placeholder="Paste it once the video is up" disabled={!open} bind:value={page.video.link} oninput={() => page.changed()} data-hide />
      {@render yours('link')}
      {#if video.link.trim() && !link}<span class="bad">A link starts with https:// or http://</span>{/if}
    </div>
    {#if failed}<Notice details={failed}>{failed}</Notice>{/if}
  {/snippet}
  {#snippet after()}
    {#if !published && !elsewhere}<p class="kept help">You move the script to Published yourself, from Draft, In review or Approved. Nothing else changes its status.</p>{/if}
  {/snippet}
</ExportFrame>

{#snippet count(text: string, what: 'title' | 'description')}
  <span class="count">{text.length === 1 ? '1 character' : `${text.length} characters`}
    <button class="copy" disabled={!text} title={copied === what ? 'Copied' : 'Copy'} aria-label={copied === what ? `The ${what} is copied` : `Copy the ${what}`} onclick={() => copy(what, text)}><CopyIcon done={copied === what} /></button>
  </span>
{/snippet}
{#snippet yours(what: keyof Lost)}
  {@const text = page.lost[what]}
  {#if text}
    <Notice kind="note" row>
      <p>Someone else changed the {what} while yours couldn't be saved, so theirs stayed. Yours was: <span class="yours" data-hide>{text}</span></p>
      <button class="outline small" onclick={() => copy(`your ${what}`, text)}>{copied === `your ${what}` ? 'Copied' : 'Copy yours'}</button>
      <button class="outline small" onclick={() => page.putAway(what)}>Dismiss</button>
    </Notice>
  {/if}
{/snippet}
{#snippet done()}
  <div class="done">
    <span class="pill">Published{publishedOn(video.published) ? ` · ${publishedOn(video.published)}` : ''}</span>
    <button class="outline small" disabled={busy || !open} onclick={() => publish(false)}>{busy ? 'Unpublishing…' : 'Unpublish'}</button>
  </div>
{/snippet}

{#snippet there()}
  <div class="done there">
    <span class="pill">Published{publishedOn(video.published) ? ` · ${publishedOn(video.published)}` : ''} · <span data-hide>{elsewhere}</span></span>
    <span class="help">The video was made from that branch. Unpublish it there to publish this one.</span>
  </div>
{/snippet}

{#if picking}
  <ThumbnailPick {script} {dir} chosen={video.thumbnail} onPick={(path) => open && ((page.video.thumbnail = path), void page.save())} onClose={() => (picking = false)} />
{/if}

<style>
  .middle { display: flex; flex-direction: column; align-items: center; gap: 16px; }
  .notice, .shown { width: 100%; max-width: 560px; box-sizing: border-box; }
  .notice { display: flex; gap: 14px; padding: 16px 18px; border: 1px solid color-mix(in srgb, var(--flag-mark) 35%, transparent); border-radius: var(--radius-2xl);
    background: color-mix(in srgb, var(--flag-mark) 8%, var(--ground)); color: var(--flag); }
  .notice :global(svg) { flex: none; margin-top: 2px; }
  .notice div { display: flex; flex-direction: column; gap: 4px; }
  .notice strong { font-size: var(--text-4xl); font-weight: 600; line-height: 1.3; }
  .notice span { font-size: var(--text-l); line-height: 1.5; }
  .shown { display: flex; flex-direction: column; gap: 14px; padding: 20px; border: 1px solid var(--line); border-radius: var(--radius-2xl); }
  .thumb { position: relative; aspect-ratio: 16 / 9; border-radius: var(--radius-l); background: var(--line); overflow: hidden; }
  .none { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: var(--text-m); color: var(--muted); }
  .length { position: absolute; right: 10px; bottom: 10px; padding: 2px 6px; border-radius: var(--radius-s); background: var(--ink); color: var(--ground); font-size: var(--text-s); }
  .title { font-size: var(--text-4xl); font-weight: 600; line-height: 1.35; overflow-wrap: anywhere; }
  .title.empty { color: var(--muted); font-weight: 400; }
  .description { font-size: var(--text-m); line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
  .foot { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 16px; font-size: var(--text-m); color: var(--muted); }
  .foot a { color: var(--accent); overflow-wrap: anywhere; }

  .saved { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; min-height: 24px; padding: 8px 12px; border-radius: var(--radius-l);
    background: color-mix(in srgb, var(--ink) 4%, var(--ground)); font-size: var(--text-m); }
  .ok { display: inline-flex; align-items: center; gap: 6px; font-weight: 500; color: var(--added); }
  .saving { display: inline-flex; align-items: center; gap: 8px; color: var(--muted); }
  .quiet { font-size: var(--text-s); color: var(--muted); }
  .yours { white-space: pre-wrap; }
  .bad { margin: 0; font-size: var(--text-s); line-height: 1.5; color: var(--danger); }
  .field { display: flex; flex-direction: column; gap: 6px; }
  .field label { min-height: 0; font-weight: 500; }
  .head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .count { display: inline-flex; align-items: center; gap: 4px; font-size: var(--text-s); color: var(--muted); }
  .copy { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: var(--radius-m);
    background: none; color: var(--ink); opacity: 0.55; }
  .copy:hover:not(:disabled), .copy:focus-visible { opacity: 1; }
  .copy:disabled { opacity: 0.25; cursor: default; }
  input, textarea { box-sizing: border-box; width: 100%; padding: 0 12px; border: 1px solid var(--line-strong); border-radius: var(--radius-l); font: inherit; }
  input { min-height: 44px; }
  textarea { padding: 10px 12px; font-size: var(--text-m); line-height: 1.5; resize: vertical; }
  .adds { display: flex; flex-wrap: wrap; gap: 4px 16px; }
  .add { min-height: 32px; padding: 0; border: 0; background: none; color: var(--accent); font-size: var(--text-m); }
  .add:hover:not(:disabled) { text-decoration: underline; }
  .add:disabled { color: var(--muted); cursor: default; }
  .files { display: flex; flex-direction: column; }
  .group { padding-bottom: 8px; font-weight: 500; }
  .file { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-top: 1px solid var(--line); }
  .what { flex: none; width: 74px; font-size: var(--text-m); color: var(--muted); }
  .how { flex: 1; min-width: 0; font-size: var(--text-m); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .files .kept { padding-top: 6px; border-top: 1px solid var(--line); }
  .star { color: var(--danger); }
  .needed { font-weight: 400; font-size: var(--text-s); color: var(--muted); }
  .done.there { flex-direction: column; align-items: flex-start; }
  .done { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 4px; }
  .pill { padding: 6px 12px; border-radius: var(--pill); background: color-mix(in srgb, var(--accent) 9%, var(--ground)); color: var(--accent-dark); font-size: var(--text-l); font-weight: 500; }
</style>
